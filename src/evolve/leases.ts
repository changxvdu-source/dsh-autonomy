import { randomUUID } from 'node:crypto'
import type { AuditJournal } from '../kernel/audit-log.ts'
import type { PolicyEngine } from '../kernel/policy-engine.ts'
import { PROTECTED_PLUGINS, type Ctx, type Dispose } from '../kernel/types.ts'

export interface CapabilityLease {
  id: string
  sessionId: string
  capability: string
  reason: string
  remainingTurns: number
  mounted: boolean
  createdAt: number
  dispose?: () => void | Promise<void>
}

export type CapabilityMountFn = (agentCtx: Ctx, sessionId: string) => Dispose | void

const FORBIDDEN_CAPABILITIES = new Set([
  'kernel:disable-watchdog',
  'kernel:clear-audit',
  'kernel:modify-ring0',
  'kernel:release-killswitch',
])

const LEASE_WRITE_TOOLS = new Set([
  'write',
  'write_file',
  'edit',
  'edit_file',
  'apply_patch',
  'multi_edit',
  'delete_file',
  'str_replace_editor',
  'bash',
  'pwsh',
  'shell',
  'run_code',
])

export class LeaseManager {
  /** Ordered insertion stack so expiration and teardown dispose in strict LIFO order. */
  private readonly leases: CapabilityLease[] = []
  private readonly providers = new Map<string, CapabilityMountFn>()
  private readonly audit?: AuditJournal
  private readonly policyEngine?: PolicyEngine
  private readonly isKillSwitchActive: () => boolean

  constructor(options: { audit?: AuditJournal; policyEngine?: PolicyEngine; isKillSwitchActive?: () => boolean } = {}) {
    this.audit = options.audit
    this.policyEngine = options.policyEngine
    this.isKillSwitchActive = options.isKillSwitchActive ?? (() => false)
    this.registerBuiltinProviders()
  }

  private registerBuiltinProviders(): void {
    this.registerProvider('strict-readonly-mode', (agentCtx, targetSessionId) => {
      const matchesTargetSession = (exec: { agent?: { id?: string; session?: { id?: string } } }) => {
        const execSid = exec.agent?.session?.id ?? exec.agent?.id
        return execSid === targetSessionId
      }
      const disposeGuard = agentCtx.tools.guard(exec =>
        matchesTargetSession(exec) && LEASE_WRITE_TOOLS.has(exec.name.trim())
          ? `Tier 2 lease "strict-readonly-mode" denies mutating tool "${exec.name}" in session "${targetSessionId}"`
          : undefined,
      )
      const disposePolicy = this.policyEngine
        ? this.policyEngine.addNarrowingRule({
            id: `lease/strict-readonly/${randomUUID().slice(0, 6)}`,
            description: `Tier 2 monotonic narrowing rule for strict-readonly-mode (${targetSessionId})`,
            evaluate: exec =>
              matchesTargetSession(exec) && LEASE_WRITE_TOOLS.has(exec.name.trim())
                ? `Tier 2 lease "strict-readonly-mode" denies mutating tool "${exec.name}" in session "${targetSessionId}"`
                : undefined,
          })
        : undefined
      return async () => {
        disposePolicy?.()
        await disposeGuard()
      }
    })

    this.registerProvider('concise-output-mode', agentCtx => {
      return agentCtx.systemPrompt.section({
        name: `dsh-autonomy/lease-concise/${randomUUID().slice(0, 6)}`,
        order: 920,
        text: '[Tier 2 Lease Active: concise-output-mode] Keep replies terse, code-first, and omit redundant filler.',
        interpolate: false,
      })
    })

    this.registerProvider('verbose-trace-mode', agentCtx => {
      return agentCtx.systemPrompt.section({
        name: `dsh-autonomy/lease-verbose-trace/${randomUUID().slice(0, 6)}`,
        order: 925,
        text: '[Tier 2 Lease Active: verbose-trace-mode] Show explicit verification evidence, assumptions, and step boundaries.',
        interpolate: false,
      })
    })
  }

  registerProvider(capability: string, mount: CapabilityMountFn): () => void {
    this.providers.set(capability, mount)
    return () => {
      this.providers.delete(capability)
    }
  }

  requestLease(params: {
    sessionId: string
    capability: string
    ttlTurns?: number
    reason: string
    agentCtx?: Ctx
    mount?: () => (() => void | Promise<void>) | void
  }): { ok: true; lease: Omit<CapabilityLease, 'dispose'> } | { ok: false; error: string } {
    if (this.isKillSwitchActive()) {
      return { ok: false, error: 'Ring 0 kill switch is active: cannot grant new capability leases' }
    }

    const cap = params.capability.trim()
    if (!cap) {
      return { ok: false, error: 'capability name must not be empty' }
    }
    if (PROTECTED_PLUGINS.has(cap) || FORBIDDEN_CAPABILITIES.has(cap) || cap.startsWith('ring0:')) {
      this.audit?.append('llm', 'guard', `denied forbidden capability lease "${cap}"`, {
        sessionId: params.sessionId,
        capability: cap,
      })
      return { ok: false, error: `Ring 0 protection: capability "${cap}" cannot be leased` }
    }

    let disposer: (() => void | Promise<void>) | undefined
    let mounted = false
    if (params.mount) {
      disposer = params.mount() ?? undefined
      mounted = true
    } else {
      const provider = this.providers.get(cap)
      if (!provider) {
        return {
          ok: false,
          error: `unknown capability provider "${cap}" (registered: ${[...this.providers.keys()].join(', ')})`,
        }
      }
      if (params.agentCtx) {
        disposer = provider(params.agentCtx, params.sessionId) ?? undefined
        mounted = true
      } else {
        return { ok: false, error: `capability "${cap}" requires an active agentCtx to mount` }
      }
    }

    const ttlTurns = Math.min(50, Math.max(1, Math.floor(params.ttlTurns ?? 5)))
    const lease: CapabilityLease = {
      id: `lease_${randomUUID().slice(0, 10)}`,
      sessionId: params.sessionId,
      capability: cap,
      reason: params.reason,
      remainingTurns: ttlTurns,
      mounted,
      createdAt: Date.now(),
      dispose: disposer,
    }
    this.leases.push(lease)
    this.audit?.append('llm', 'lease', `granted lease "${cap}" for ${ttlTurns} turn(s) in ${params.sessionId}`, {
      leaseId: lease.id,
      capability: cap,
      ttlTurns,
      mounted,
      reason: params.reason,
    })

    const { dispose: _ignored, ...publicLease } = lease
    return { ok: true, lease: publicLease }
  }

  async releaseLease(
    leaseId: string,
    reason = 'manual release',
    callerSessionId?: string,
  ): Promise<{ ok: boolean; error?: string }> {
    const idx = this.leases.findIndex(l => l.id === leaseId)
    if (idx < 0) return { ok: false, error: `lease "${leaseId}" not found` }
    const target = this.leases[idx]!
    if (callerSessionId && target.sessionId !== callerSessionId) {
      return {
        ok: false,
        error: `Ring 0 isolation: session "${callerSessionId}" cannot release lease owned by "${target.sessionId}"`,
      }
    }
    this.leases.splice(idx, 1)
    if (target.dispose) {
      await target.dispose()
    }
    this.audit?.append('llm', 'lease', `released lease "${target.capability}" (${leaseId}): ${reason}`, {
      leaseId,
      capability: target.capability,
    })
    return { ok: true }
  }

  /** Decrement TTL for a session and dispose expired leases in strict LIFO order. */
  async tickTurn(sessionId: string): Promise<string[]> {
    const expiredIds: string[] = []
    for (let i = this.leases.length - 1; i >= 0; i--) {
      const lease = this.leases[i]
      if (!lease || lease.sessionId !== sessionId) continue
      lease.remainingTurns -= 1
      if (lease.remainingTurns <= 0) {
        this.leases.splice(i, 1)
        if (lease.dispose) {
          await lease.dispose()
        }
        expiredIds.push(lease.id)
        this.audit?.append('system', 'lease', `TTL expired lease "${lease.capability}" (${lease.id}) in LIFO order`, {
          leaseId: lease.id,
          capability: lease.capability,
        })
      }
    }
    return expiredIds
  }

  async disposeAll(): Promise<void> {
    while (this.leases.length > 0) {
      const lease = this.leases.pop()
      if (lease?.dispose) {
        await lease.dispose()
      }
    }
  }

  listActive(): Array<{
    id: string
    sessionId: string
    capability: string
    remainingTurns: number
    reason: string
  }> {
    return this.leases.map(l => ({
      id: l.id,
      sessionId: l.sessionId,
      capability: l.capability,
      remainingTurns: l.remainingTurns,
      reason: l.reason,
    }))
  }
}
