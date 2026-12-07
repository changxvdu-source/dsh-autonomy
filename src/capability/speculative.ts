import type { AuditJournal } from '../kernel/audit-log.ts'

export interface BranchCandidate {
  id: string
  hypothesis: string
  testsPassed: boolean
  typecheckPassed: boolean
  diffLines: number
  stepsUsed: number
  runtimeErrors: number
  summary: string
}

export interface RankedBranch {
  id: string
  hypothesis: string
  score: number
  eligible: boolean
  reason: string
}

export interface BranchEvaluation {
  winnerId: string | null
  ranked: RankedBranch[]
  discardedIds: string[]
}

/**
 * Capability Multiplier #5: Speculative Branching Best-of-N Judge.
 * Empirically scores competing implementation branches on tests, typecheck, runtime errors,
 * and parsimony (smaller diffs & fewer steps), picking the safest winning branch.
 */
export class SpeculativeBranchJudge {
  private readonly audit?: AuditJournal
  private evaluations = 0

  constructor(options: { audit?: AuditJournal } = {}) {
    this.audit = options.audit
  }

  scoreBranch(c: BranchCandidate): { score: number; eligible: boolean; reason: string } {
    const eligible = c.testsPassed && c.typecheckPassed && c.runtimeErrors === 0
    const base =
      (c.testsPassed ? 0.55 : 0) +
      (c.typecheckPassed ? 0.25 : 0) +
      (c.runtimeErrors === 0 ? 0.2 : 0)
    const diffPenalty = Math.min(0.06, Math.max(0, c.diffLines) * 0.0002)
    const stepPenalty = Math.min(0.06, Math.max(0, c.stepsUsed) * 0.005)
    const errorPenalty = Math.min(0.2, Math.max(0, c.runtimeErrors) * 0.1)

    const raw = Math.max(0, Math.min(1, base - diffPenalty - stepPenalty - errorPenalty))
    const score = Math.round(raw * 1000) / 1000

    const reasons: string[] = []
    reasons.push(c.testsPassed ? 'tests=pass' : 'tests=FAIL')
    reasons.push(c.typecheckPassed ? 'typecheck=pass' : 'typecheck=FAIL')
    if (c.runtimeErrors > 0) reasons.push(`runtimeErrors=${c.runtimeErrors}`)
    reasons.push(`diff=${c.diffLines}`, `steps=${c.stepsUsed}`)
    return { score, eligible, reason: reasons.join(', ') }
  }

  selectBest(candidates: readonly BranchCandidate[]): BranchEvaluation {
    if (candidates.length === 0) {
      return { winnerId: null, ranked: [], discardedIds: [] }
    }

    const ranked: RankedBranch[] = candidates
      .map(c => {
        const s = this.scoreBranch(c)
        return {
          id: c.id,
          hypothesis: c.hypothesis,
          score: s.score,
          eligible: s.eligible,
          reason: s.reason,
        }
      })
      .sort((a, b) => {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1
        return b.score - a.score
      })

    const top = ranked[0]
    const winnerId = top && (top.eligible || top.score >= 0.5) ? top.id : null
    const discardedIds = ranked.filter(r => r.id !== winnerId).map(r => r.id)

    this.evaluations += 1
    this.audit?.append('llm', 'evolve', `speculative branch judge selected "${winnerId ?? 'none'}" from ${candidates.length}`, {
      winnerId,
      ranked: ranked.map(r => ({ id: r.id, score: r.score, eligible: r.eligible })),
    })

    return { winnerId, ranked, discardedIds }
  }

  getStats(): { evaluations: number } {
    return { evaluations: this.evaluations }
  }
}
