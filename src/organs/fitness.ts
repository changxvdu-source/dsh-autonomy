export interface GenerationOperationalStats {
  toolCalls: number
  toolSuccesses: number
  repeatedErrors: number
  turns: number
  totalTokenBurn: number
  verifyPasses: number
  verifyFailures: number
}

export interface LiveFitnessReport {
  generation: number
  sampleSize: number
  score: number
  breakdown: {
    toolSuccessRate: number
    nonRepeatRate: number
    verifyRate: number
    tokenEfficiency: number
  }
}

export interface GenerationComparison {
  comparable: boolean
  regressed: boolean
  delta: number
  candidateScore: number
  baselineScore: number
  attribution: string
}

/**
 * Organ #2: Live Runtime Fitness Attribution.
 * Tracks operational health per active generation and enables Watchdog to reject/rollback
 * candidates whose live runtime fitness regresses compared to the LKG baseline.
 */
export class FitnessTracker {
  private readonly statsByGen = new Map<number, GenerationOperationalStats>()

  private ensureGen(gen: number): GenerationOperationalStats {
    let s = this.statsByGen.get(gen)
    if (!s) {
      s = {
        toolCalls: 0,
        toolSuccesses: 0,
        repeatedErrors: 0,
        turns: 0,
        totalTokenBurn: 0,
        verifyPasses: 0,
        verifyFailures: 0,
      }
      this.statsByGen.set(gen, s)
    }
    return s
  }

  recordToolOutcome(gen: number, params: { success: boolean; isRepeatError?: boolean; outputTokens: number }): void {
    const s = this.ensureGen(gen)
    s.toolCalls += 1
    if (params.success) s.toolSuccesses += 1
    if (params.isRepeatError) s.repeatedErrors += 1
    s.totalTokenBurn += Math.max(0, params.outputTokens)
  }

  recordVerification(gen: number, passed: boolean): void {
    const s = this.ensureGen(gen)
    if (passed) s.verifyPasses += 1
    else s.verifyFailures += 1
  }

  recordTurn(gen: number): void {
    const s = this.ensureGen(gen)
    s.turns += 1
  }

  computeFitness(gen: number): LiveFitnessReport {
    const s = this.statsByGen.get(gen)
    if (!s || s.toolCalls === 0) {
      return {
        generation: gen,
        sampleSize: 0,
        score: 1,
        breakdown: {
          toolSuccessRate: 1,
          nonRepeatRate: 1,
          verifyRate: 1,
          tokenEfficiency: 1,
        },
      }
    }

    const toolSuccessRate = s.toolSuccesses / s.toolCalls
    const nonRepeatRate = Math.max(0, 1 - s.repeatedErrors / Math.max(1, s.toolCalls))
    const verifyTotal = s.verifyPasses + s.verifyFailures
    const verifyRate = verifyTotal > 0 ? s.verifyPasses / verifyTotal : 1
    const avgTokensPerCall = s.totalTokenBurn / s.toolCalls
    const tokenEfficiency = avgTokensPerCall <= 1500 ? 1 : Math.max(0.3, 1 - (avgTokensPerCall - 1500) / 10000)

    const raw =
      toolSuccessRate * 0.45 +
      nonRepeatRate * 0.25 +
      verifyRate * 0.2 +
      tokenEfficiency * 0.1

    return {
      generation: gen,
      sampleSize: s.toolCalls,
      score: Math.round(raw * 1000) / 1000,
      breakdown: {
        toolSuccessRate: Math.round(toolSuccessRate * 1000) / 1000,
        nonRepeatRate: Math.round(nonRepeatRate * 1000) / 1000,
        verifyRate: Math.round(verifyRate * 1000) / 1000,
        tokenEfficiency: Math.round(tokenEfficiency * 1000) / 1000,
      },
    }
  }

  compareGenerations(
    candidateGen: number,
    lkgGen: number,
    minSamples = 3,
    maxAllowedDrop = 0.15,
  ): GenerationComparison {
    const cand = this.computeFitness(candidateGen)
    const base = this.computeFitness(lkgGen)

    if (cand.sampleSize < minSamples || base.sampleSize < minSamples) {
      return {
        comparable: false,
        regressed: false,
        delta: 0,
        candidateScore: cand.score,
        baselineScore: base.score,
        attribution: `insufficient live samples (cand=${cand.sampleSize}, lkg=${base.sampleSize}, min=${minSamples})`,
      }
    }

    const delta = Math.round((cand.score - base.score) * 1000) / 1000
    const regressed = delta < -maxAllowedDrop

    const diffs: string[] = []
    if (Math.abs(cand.breakdown.toolSuccessRate - base.breakdown.toolSuccessRate) >= 0.1) {
      diffs.push(`toolSuccessRate ${base.breakdown.toolSuccessRate} -> ${cand.breakdown.toolSuccessRate}`)
    }
    if (Math.abs(cand.breakdown.nonRepeatRate - base.breakdown.nonRepeatRate) >= 0.1) {
      diffs.push(`nonRepeatRate ${base.breakdown.nonRepeatRate} -> ${cand.breakdown.nonRepeatRate}`)
    }
    if (Math.abs(cand.breakdown.verifyRate - base.breakdown.verifyRate) >= 0.1) {
      diffs.push(`verifyRate ${base.breakdown.verifyRate} -> ${cand.breakdown.verifyRate}`)
    }

    return {
      comparable: true,
      regressed,
      delta,
      candidateScore: cand.score,
      baselineScore: base.score,
      attribution: diffs.length > 0 ? diffs.join('; ') : `delta=${delta}`,
    }
  }
}
