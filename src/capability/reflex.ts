import { randomUUID } from 'node:crypto'
import type { AuditJournal } from '../kernel/audit-log.ts'
import type { TaintTracker } from '../kernel/taint.ts'
import type { MemoryRecord, MemoryService } from '../memory/store.ts'

export interface PendingFailure {
  signature: string
  toolName: string
  errorSample: string
  seq: number
}

/**
 * Normalize an error message + tool name into a stable reflex fingerprint
 * by stripping OS-specific paths, line/column numbers, UUIDs, and hex addresses.
 */
export function normalizeErrorSignature(toolName: string, errorText: string): string {
  const headline = (errorText.split(/\r?\n/).find(l => l.trim().length > 0) ?? errorText)
    .replace(/[A-Za-z]:\\[^\s'"`]+/g, '<PATH>')
    .replace(/\/(?:[\w.-]+\/)+[\w.-]+/g, '<PATH>')
    .replace(/:\d+(?::\d+)?/g, ':<LINE>')
    .replace(/\b[0-9a-f]{8,}\b/gi, '<HEX>')
    .replace(/\b\d+\b/g, '<NUM>')
    .replace(/\s+/g, '_')
    .toLowerCase()
    .slice(0, 72)
  return `${toolName.trim().toLowerCase()}:${headline || 'error'}`
}

/**
 * Capability Multiplier #2: Error-to-Fix Reflex Loop.
 * 1. On failure (`tools/post-execute`): matches existing procedural reflexes in MemoryService and returns a `UserMessage`
 *    ready to inject via `additionalContexts`.
 * 2. On subsequent clean-session success: auto-distills the verified error->fix pair into MemoryService.
 */
export class ReflexEngine {
  private readonly memory: MemoryService
  private readonly taint: TaintTracker
  private readonly audit?: AuditJournal
  private readonly pendingFailures = new Map<string, Map<string, PendingFailure>>()
  private readonly lastDistilled = new Map<string, { signature: string; at: number }>()

  private distilledCount = 0
  private reflexHits = 0

  constructor(options: { memory: MemoryService; taint: TaintTracker; audit?: AuditJournal }) {
    this.memory = options.memory
    this.taint = options.taint
    this.audit = options.audit
  }

  observeFailure(
    sessionId: string,
    toolName: string,
    errorText: string,
    seq: number,
    authorizedScopes?: readonly string[],
  ): { signature: string; matchedReflex: MemoryRecord | null } {
    const signature = normalizeErrorSignature(toolName, errorText)
    const map = this.pendingFailures.get(sessionId) ?? new Map<string, PendingFailure>()
    map.set(toolName, {
      signature,
      toolName,
      errorSample: errorText.slice(0, 240),
      seq,
    })
    this.pendingFailures.set(sessionId, map)

    const scopes = authorizedScopes && authorizedScopes.length > 0 ? [...authorizedScopes] : [`project:${sessionId}`]
    const searchRes = this.memory.search({
      query: signature,
      scope: scopes,
      types: ['procedural'],
      limit: 3,
      maxTokens: 500,
    })
    const matched = searchRes.hits.find(h => h.tags.includes(signature) || h.key.includes(signature)) ?? null
    if (matched) {
      this.reflexHits += 1
    }
    return { signature, matchedReflex: matched }
  }

  buildReflexContextMessage(signature: string, reflex: MemoryRecord) {
    return {
      id: randomUUID(),
      role: 'user' as const,
      content: [
        {
          type: 'text' as const,
          text: `<error-reflex signature="${signature}" source="${reflex.id}">\nVerified past fix for this recurring failure:\n${reflex.content}\n</error-reflex>`,
        },
      ],
      source: { kind: 'dsh-autonomy/error-reflex' },
    }
  }

  observeSuccess(
    sessionId: string,
    toolName: string,
    fixSummary: string,
    scope: string,
    seq: number,
  ): { distilled: boolean; signature?: string; memoryId?: string; skippedReason?: string } {
    const map = this.pendingFailures.get(sessionId)
    const pending = map?.get(toolName)
    if (!pending) return { distilled: false }

    map!.delete(toolName)
    if (this.taint.isTainted(sessionId)) {
      return { distilled: false, signature: pending.signature, skippedReason: 'session-tainted' }
    }

    const cleanSummary = fixSummary.trim().slice(0, 320)
    if (!cleanSummary) return { distilled: false }

    const res = this.memory.write(
      {
        key: `reflex:${pending.signature}`,
        type: 'procedural',
        scope,
        content: `Error "${pending.errorSample.replace(/\s+/g, ' ').trim()}" resolved via: ${cleanSummary}`,
        tags: ['reflex', toolName, pending.signature],
        trustLevel: 'tool_verified',
        sessionId,
        sourceSeqs: [pending.seq, seq],
      },
      {
        tainted: false,
        actor: 'system',
        authorizedScopes: [scope],
      },
    )

    if (!res.quarantined) {
      this.distilledCount += 1
      this.lastDistilled.set(sessionId, { signature: pending.signature, at: Date.now() })
      this.audit?.append('system', 'memory', `auto-distilled error reflex "${pending.signature}"`, {
        sessionId,
        memoryId: res.record.id,
      })
      return { distilled: true, signature: pending.signature, memoryId: res.record.id }
    }

    return { distilled: false, signature: pending.signature, skippedReason: res.reason }
  }

  getLastDistilled(sessionId: string): { signature: string; at: number } | undefined {
    return this.lastDistilled.get(sessionId)
  }

  disposeSession(sessionId: string): void {
    this.pendingFailures.delete(sessionId)
    this.lastDistilled.delete(sessionId)
  }

  getStats(): { distilledCount: number; reflexHits: number } {
    return {
      distilledCount: this.distilledCount,
      reflexHits: this.reflexHits,
    }
  }
}
