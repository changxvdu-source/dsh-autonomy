import type { ContextGovernor, ContextSessionState } from '../context/governor.ts'
import type { SelfEvolver } from '../evolve/evolver.ts'
import type { LeaseManager } from '../evolve/leases.ts'
import type { AuditJournal } from '../kernel/audit-log.ts'
import type { TaintTracker } from '../kernel/taint.ts'
import type { AutonomyTelemetry, Ctx, GenerationSnapshot, LoaderLike } from '../kernel/types.ts'
import type { WatchdogKernel } from '../kernel/watchdog.ts'
import type { MemoryService } from '../memory/store.ts'
import type { FitnessTracker } from '../organs/fitness.ts'
import type { SubstrateTelemetry } from '../organs/telemetry.ts'

export function renderSelfAwarenessSnapshot(
  telemetry: AutonomyTelemetry,
  sessionId: string,
  pins: Record<string, string>,
  sessionContext?: ContextSessionState | null,
  projectedTainted?: boolean,
  extra?: {
    workingSet?: { activeFiles: string[]; lastError: string | null }
    reflectionHint?: string | null
  },
): string {
  const wd = telemetry.watchdog
  const taint = telemetry.taint.sessions.find(s => s.sessionId === sessionId)
  const taintLabel = taint
    ? `TAINTED(${taint.sources.length})`
    : projectedTainted
      ? 'TAINTED(projected)'
      : 'clean'
  const watchLabel = wd.observation
    ? `watching(${wd.observation.turnsRemaining} turns left)`
    : 'stable'

  const lines: string[] = [
    '<self-awareness>',
    `Generation: Gen ${wd.currentGen} (LKG: Gen ${wd.lkgGen}, state=${watchLabel}, killSwitch=${wd.killSwitch.active ? 'ENGAGED' : 'off'})`,
    `Session "${sessionId}": trust=${taintLabel} | pins=${Object.keys(pins).length}`,
    `Memory: active=${telemetry.memory.active}, quarantined=${telemetry.memory.quarantined}, superseded=${telemetry.memory.superseded}`,
    `Leases: active=${telemetry.leases.activeCount} | ContextLimit=${telemetry.context.maxTokens}`,
  ]

  if (sessionContext) {
    lines.push(
      `ContextZones: Z0=${sessionContext.zone0Tokens} Z1=${sessionContext.zone1Tokens} Z2=${sessionContext.zone2Tokens} Z3=${sessionContext.zone3Tokens} | watermark=${sessionContext.watermark}`,
    )
  }

  const ws = extra?.workingSet
  if (ws && (ws.activeFiles.length > 0 || ws.lastError)) {
    const files = ws.activeFiles.slice(0, 5).join(', ')
    const errPart = ws.lastError ? ` | lastErr=${ws.lastError.slice(0, 80)}` : ''
    lines.push(`WorkingSet: ${files || '(none)'}${errPart}`)
  }

  const pinEntries = Object.entries(pins)
  if (pinEntries.length > 0) {
    lines.push('PinnedGoals:')
    for (const [k, v] of pinEntries.slice(0, 8)) {
      lines.push(`- ${k}: ${v.slice(0, 140)}`)
    }
  }

  if (wd.lastRollback) {
    lines.push(
      `LastRollback: Gen ${wd.lastRollback.fromGen} -> Gen ${wd.lastRollback.toGen} (${wd.lastRollback.reason})`,
    )
  }

  if (telemetry.eval || telemetry.quarantine || telemetry.fitness) {
    const parts: string[] = []
    if (telemetry.eval) {
      parts.push(`EvalScore=${telemetry.eval.currentScore} (LKG=${telemetry.eval.lkgScore}, archive=${telemetry.eval.archiveSize})`)
    }
    if (telemetry.fitness) {
      parts.push(`Fitness=${telemetry.fitness.currentScore} (LKG=${telemetry.fitness.lkgScore}, n=${telemetry.fitness.sampleSize})`)
    }
    if (telemetry.quarantine) {
      parts.push(`Quarantine=${telemetry.quarantine.extractions} clean (${telemetry.quarantine.strippedDirectives} directives stripped)`)
    }
    if (parts.length > 0) lines.push(parts.join(' | '))
  }

  if (telemetry.frictionSignals && telemetry.frictionSignals.length > 0) {
    lines.push('FrictionSignals:')
    for (const sig of telemetry.frictionSignals.slice(0, 4)) {
      lines.push(`- [${sig.severity}:${sig.kind}] ${sig.subject}: ${sig.detail}`)
    }
  }

  if (extra?.reflectionHint) {
    lines.push(`ReflectionHint: ${extra.reflectionHint}`)
  }

  lines.push('</self-awareness>')
  return lines.join('\n')
}

export interface InspectDeps {
  ctx: Ctx
  telemetry: () => AutonomyTelemetry
  audit: AuditJournal
  watchdog: WatchdogKernel
  taint: TaintTracker
  leases: LeaseManager
  memory: MemoryService
  context: ContextGovernor
  evolver: SelfEvolver
  substrate?: SubstrateTelemetry
  fitness?: FitnessTracker
}

export type InspectSection =
  | 'overview'
  | 'audit'
  | 'generations'
  | 'leases'
  | 'context'
  | 'memory'
  | 'topology'
  | 'substrate'
  | 'fitness'

export function buildInspectReport(
  section: InspectSection,
  sessionId: string,
  deps: InspectDeps,
): Record<string, unknown> {
  switch (section) {
    case 'overview':
      return {
        section,
        telemetry: deps.telemetry(),
        taint: deps.taint.getState(sessionId),
        pins: deps.context.getPins(sessionId),
        workingSet: deps.context.getWorkingSet(sessionId),
        promptPatches: Object.keys(deps.context.getPromptPatches()),
      }
    case 'audit':
      return {
        section,
        chain: deps.audit.verifyChain(),
        recent: deps.audit.list(25),
      }
    case 'generations':
      return {
        section,
        status: deps.watchdog.getStatus(),
        archive: deps.watchdog.listArchive(),
        generations: deps.watchdog.listGenerations().map((g: GenerationSnapshot) => ({
          generation: g.generation,
          createdAt: g.createdAt,
          actor: g.actor,
          summary: g.summary,
          evalScore: g.evalScore ?? null,
          liveFitness: g.liveFitness ?? null,
          harnessParams: g.harnessParams ?? null,
          skillCount: Object.keys(g.skills).length,
          overlayCount: Object.keys(g.overlays).length,
          promptPatchCount: Object.keys(g.promptPatches).length,
        })),
      }
    case 'leases':
      return {
        section,
        leases: deps.leases.listActive(),
      }
    case 'context':
      return {
        section,
        metrics: deps.context.getMetrics(),
        tuning: deps.context.getTuning(),
        pins: deps.context.getPins(sessionId),
        workingSet: deps.context.getWorkingSet(sessionId),
        promptPatches: deps.context.getPromptPatches(),
      }
    case 'memory':
      return {
        section,
        stats: deps.memory.getStats(),
      }
    case 'substrate':
      return {
        section,
        harnessParams: deps.evolver.getHarnessParams(),
        substrate: deps.substrate ? deps.substrate.getSubstrateReport(deps.context.toolFoldThresholdChars) : null,
      }
    case 'fitness': {
      const status = deps.watchdog.getStatus()
      return {
        section,
        current: deps.fitness ? deps.fitness.computeFitness(status.currentGen) : null,
        lkg: deps.fitness ? deps.fitness.computeFitness(status.lkgGen) : null,
        comparison: deps.fitness ? deps.fitness.compareGenerations(status.currentGen, status.lkgGen) : null,
      }
    }
    case 'topology': {
      const loader = deps.ctx.get?.('loader') as LoaderLike | undefined
      const overlays = deps.evolver.listOverlays()
      const skills = deps.evolver.listSkills()
      const rawEntries =
        typeof loader?.entries === 'function'
          ? [...loader.entries()]
          : Array.isArray(loader?.entries)
            ? loader.entries
            : null
      return {
        section,
        overlays,
        skills: skills.map(s => ({ name: s.name, description: s.description, updatedAt: s.updatedAt })),
        loaderEntries: rawEntries
          ? rawEntries.slice(0, 60).map(e => ({
              id: e?.id ?? null,
              name: (e as { options?: { name?: string }; name?: string })?.options?.name ?? e?.name ?? null,
            }))
          : null,
      }
    }
  }
}
