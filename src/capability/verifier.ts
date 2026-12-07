import { randomUUID } from 'node:crypto'
import type { AgentLike } from '../kernel/types.ts'

export interface VerifierContext {
  sessionId: string
  mutatedFiles: readonly string[]
  signal?: AbortSignal
}

export interface VerifierOutcome {
  ok: boolean
  summary: string
  details?: string
}

export interface VerifierSpec {
  id: string
  matchFiles?: (files: readonly string[]) => boolean
  run: (ctx: VerifierContext) => VerifierOutcome | Promise<VerifierOutcome>
}

interface SessionVerificationState {
  mutatedFiles: Set<string>
  retryCount: number
}

export type TurnStoppingOutcome =
  | { action: 'allow' }
  | { action: 'passed'; checked: number }
  | { action: 'steered'; attempt: number; failures: Array<{ id: string; summary: string; details?: string }> }
  | { action: 'exhausted'; failures: Array<{ id: string; summary: string; details?: string }> }

/**
 * Capability Multiplier #1: Verifier-Driven Steering Gate.
 * Tracks file mutations per session and runs registered deterministic verifiers at `agent/turn-stopping`.
 * On failure, injects a concise corrective prompt via `agent.steer(UserMessage)` (bounded by `maxRetries`).
 */
export class VerificationGate {
  private readonly verifiers = new Map<string, VerifierSpec>()
  private readonly sessions = new Map<string, SessionVerificationState>()
  private passes = 0
  private failures = 0
  private steers = 0

  constructor(initialVerifiers: VerifierSpec[] = []) {
    for (const v of initialVerifiers) {
      this.register(v)
    }
  }

  register(spec: VerifierSpec): () => void {
    this.verifiers.set(spec.id, spec)
    return () => {
      this.verifiers.delete(spec.id)
    }
  }

  private ensureSession(sessionId: string): SessionVerificationState {
    let s = this.sessions.get(sessionId)
    if (!s) {
      s = { mutatedFiles: new Set(), retryCount: 0 }
      this.sessions.set(sessionId, s)
    }
    return s
  }

  recordFileMutation(sessionId: string, filePath: string): void {
    if (!filePath || !filePath.trim()) return
    const s = this.ensureSession(sessionId)
    s.mutatedFiles.add(filePath.trim())
  }

  getMutatedFiles(sessionId: string): string[] {
    const s = this.sessions.get(sessionId)
    return s ? [...s.mutatedFiles] : []
  }

  async onTurnStopping(
    sessionId: string,
    agent: AgentLike | undefined,
    maxRetries = 3,
    signal?: AbortSignal,
  ): Promise<TurnStoppingOutcome> {
    const s = this.sessions.get(sessionId)
    if (!s || s.mutatedFiles.size === 0 || this.verifiers.size === 0) {
      return { action: 'allow' }
    }

    const files = [...s.mutatedFiles]
    const matched = [...this.verifiers.values()].filter(v => !v.matchFiles || v.matchFiles(files))
    if (matched.length === 0) {
      return { action: 'allow' }
    }

    const failures: Array<{ id: string; summary: string; details?: string }> = []
    for (const spec of matched) {
      try {
        const res = await spec.run({ sessionId, mutatedFiles: files, signal })
        if (!res.ok) {
          failures.push({ id: spec.id, summary: res.summary, details: res.details })
        }
      } catch (err) {
        failures.push({
          id: spec.id,
          summary: err instanceof Error ? err.message : String(err),
        })
      }
    }

    if (failures.length === 0) {
      s.mutatedFiles.clear()
      s.retryCount = 0
      this.passes += 1
      return { action: 'passed', checked: matched.length }
    }

    this.failures += 1
    if (s.retryCount >= Math.max(1, maxRetries)) {
      s.retryCount = 0
      return { action: 'exhausted', failures }
    }

    s.retryCount += 1
    this.steers += 1

    const lines = [
      `<verification-gate-failed attempt="${s.retryCount}/${maxRetries}" mutatedFiles="${files.slice(0, 6).join(', ')}">`,
      'Deterministic verification failed before turn completion. Inspect the failures below and fix them before responding:',
      ...failures.map(f => `- [${f.id}] ${f.summary}${f.details ? `\n  ${f.details.slice(0, 500)}` : ''}`),
      '</verification-gate-failed>',
    ]

    agent?.steer?.({
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text: lines.join('\n') }],
      source: { kind: 'dsh-autonomy/verifier-gate' },
    })

    return { action: 'steered', attempt: s.retryCount, failures }
  }

  disposeSession(sessionId: string): void {
    this.sessions.delete(sessionId)
  }

  getStats(): { verifiers: number; passes: number; failures: number; steers: number } {
    return {
      verifiers: this.verifiers.size,
      passes: this.passes,
      failures: this.failures,
      steers: this.steers,
    }
  }
}
