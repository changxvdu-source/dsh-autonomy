import { estimateTokens } from '../context/governor.ts'

export interface ToolProfile {
  name: string
  calls: number
  errors: number
  errorRate: number
  avgOutputChars: number
  totalTokenBurn: number
  lastErrorSig: string | null
}

export interface FrictionSignal {
  kind:
    | 'tool_high_failure'
    | 'repeated_error_loop'
    | 'token_burn_hotspot'
    | 'fold_thrashing'
    | 'memory_low_hit'
  severity: 'warn' | 'high'
  subject: string
  detail: string
  suggestedAction: string
}

interface InternalToolStats {
  calls: number
  errors: number
  totalChars: number
  totalTokens: number
  errorSigCounts: Map<string, number>
  lastErrorSig: string | null
}

/**
 * Organ #1: Substrate Proprioception & Nociception.
 * Silently tracks tool execution profiles, memory hit rates, and fold/expand ratios;
 * emits actionable FrictionSignals ONLY when genuine pain/friction thresholds trip.
 */
export class SubstrateTelemetry {
  private readonly tools = new Map<string, InternalToolStats>()
  private memorySearches = 0
  private memoryZeroHits = 0
  private folds = 0
  private expands = 0

  recordToolExecution(params: {
    toolName: string
    isError: boolean
    outputChars: number
    errorSig?: string
  }): void {
    const key = params.toolName.trim() || 'unknown'
    let entry = this.tools.get(key)
    if (!entry) {
      entry = {
        calls: 0,
        errors: 0,
        totalChars: 0,
        totalTokens: 0,
        errorSigCounts: new Map(),
        lastErrorSig: null,
      }
      this.tools.set(key, entry)
    }
    entry.calls += 1
    entry.totalChars += Math.max(0, params.outputChars)
    entry.totalTokens += Math.ceil(Math.max(0, params.outputChars) / 3.5)
    if (params.isError) {
      entry.errors += 1
      if (params.errorSig) {
        entry.lastErrorSig = params.errorSig
        entry.errorSigCounts.set(params.errorSig, (entry.errorSigCounts.get(params.errorSig) ?? 0) + 1)
      }
    }
  }

  recordMemorySearch(hitCount: number): void {
    this.memorySearches += 1
    if (hitCount === 0) this.memoryZeroHits += 1
  }

  recordContextFold(): void {
    this.folds += 1
  }

  recordContextExpand(): void {
    this.expands += 1
  }

  listToolProfiles(): ToolProfile[] {
    return [...this.tools.entries()]
      .map(([name, s]) => ({
        name,
        calls: s.calls,
        errors: s.errors,
        errorRate: s.calls > 0 ? Math.round((s.errors / s.calls) * 1000) / 1000 : 0,
        avgOutputChars: s.calls > 0 ? Math.round(s.totalChars / s.calls) : 0,
        totalTokenBurn: s.totalTokens,
        lastErrorSig: s.lastErrorSig,
      }))
      .sort((a, b) => b.totalTokenBurn - a.totalTokenBurn || b.calls - a.calls)
  }

  detectFrictionSignals(foldThresholdChars: number): FrictionSignal[] {
    const signals: FrictionSignal[] = []

    for (const [name, s] of this.tools.entries()) {
      const errorRate = s.calls > 0 ? s.errors / s.calls : 0
      if (s.calls >= 2 && errorRate >= 0.4) {
        signals.push({
          kind: 'tool_high_failure',
          severity: errorRate >= 0.7 ? 'high' : 'warn',
          subject: name,
          detail: `${s.errors}/${s.calls} failures (${Math.round(errorRate * 100)}%)`,
          suggestedAction: `evolve_skill or prompt_patch to fix "${name}" usage pattern`,
        })
      }

      for (const [sig, count] of s.errorSigCounts.entries()) {
        if (count >= 2) {
          signals.push({
            kind: 'repeated_error_loop',
            severity: count >= 3 ? 'high' : 'warn',
            subject: sig,
            detail: `error signature repeated ${count}x in "${name}"`,
            suggestedAction: 'inspect root cause with self_inspect or switch strategy via speculative_branch',
          })
        }
      }

      const avgChars = s.calls > 0 ? s.totalChars / s.calls : 0
      if (s.calls >= 2 && avgChars > foldThresholdChars * 2) {
        signals.push({
          kind: 'token_burn_hotspot',
          severity: 'warn',
          subject: name,
          detail: `avg output ${Math.round(avgChars)} chars (${estimateTokens('x'.repeat(Math.round(avgChars)))} tok/call)`,
          suggestedAction: `self_tune toolFoldThresholdChars or constrain "${name}" output flags`,
        })
      }
    }

    if (this.folds >= 3 && this.expands / this.folds > 0.6) {
      signals.push({
        kind: 'fold_thrashing',
        severity: 'warn',
        subject: 'context-folding',
        detail: `${this.expands} expands across ${this.folds} folds (${Math.round((this.expands / this.folds) * 100)}%)`,
        suggestedAction: 'self_tune higher toolFoldThresholdChars so relevant details stay inline',
      })
    }

    if (this.memorySearches >= 3 && this.memoryZeroHits / this.memorySearches >= 0.6) {
      signals.push({
        kind: 'memory_low_hit',
        severity: 'warn',
        subject: 'memory-search',
        detail: `${this.memoryZeroHits}/${this.memorySearches} queries returned 0 hits`,
        suggestedAction: 'memory_write missing domain facts or broaden search keywords',
      })
    }

    return signals
  }

  getSubstrateReport(foldThresholdChars: number) {
    const signals = this.detectFrictionSignals(foldThresholdChars)
    return {
      tools: this.listToolProfiles().slice(0, 15),
      memory: {
        searches: this.memorySearches,
        zeroHits: this.memoryZeroHits,
        hitRate:
          this.memorySearches > 0
            ? Math.round(((this.memorySearches - this.memoryZeroHits) / this.memorySearches) * 1000) / 1000
            : 1,
      },
      context: {
        folds: this.folds,
        expands: this.expands,
        expandToFoldRatio: this.folds > 0 ? Math.round((this.expands / this.folds) * 1000) / 1000 : 0,
      },
      frictionSignals: signals,
    }
  }
}
