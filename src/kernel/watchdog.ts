import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeJsonAtomic } from './atomic-fs.ts'
import type { AuditJournal } from './audit-log.ts'
import type { AuditActor, GenerationSnapshot, WatchdogStatus } from './types.ts'

export interface ProbeResult {
  ok: boolean
  errors: string[]
  evalScore?: number
  evalSummary?: {
    passed: boolean
    score: number
    failedCases: string[]
  }
}

export interface WatchdogKernelOptions {
  stateDir?: string
  watchTurns?: number
  watchWindowMs?: number
  audit: AuditJournal
  initialSnapshot: () => Omit<GenerationSnapshot, 'generation' | 'createdAt' | 'actor' | 'summary'>
  restoreSnapshot: (snapshot: GenerationSnapshot) => void | Promise<void>
  evaluateLiveFitness?: (
    candidateGen: number,
    lkgGen: number,
  ) => { regressed: boolean; attribution: string; candidateScore: number } | undefined
}

interface PersistedGenerations {
  currentGen: number
  lkgGen: number
  snapshots: GenerationSnapshot[]
  lastRollback: WatchdogStatus['lastRollback']
}

/**
 * Ring 0 Watchdog + Generation MVCC & Auto-Rollback engine.
 * Serializes mutations, preserves LKG across snapshot pruning, and rolls back automatically on apply() throw or health anomaly.
 */
export class WatchdogKernel {
  private readonly snapshots = new Map<number, GenerationSnapshot>()
  private readonly watchTurns: number
  private readonly watchWindowMs: number
  private readonly audit: AuditJournal
  private readonly initialSnapshot: WatchdogKernelOptions['initialSnapshot']
  private readonly restoreSnapshot: WatchdogKernelOptions['restoreSnapshot']
  private readonly evaluateLiveFitness?: WatchdogKernelOptions['evaluateLiveFitness']
  private readonly generationsPath: string | null
  private readonly lkgPath: string | null

  private lockChain: Promise<void> = Promise.resolve()
  private currentGen = 1
  private lkgGen = 1
  private killSwitch: WatchdogStatus['killSwitch'] = {
    active: false,
    reason: null,
    engagedAt: null,
  }
  private observation: WatchdogStatus['observation'] = null
  private lastRollback: WatchdogStatus['lastRollback'] = null

  constructor(options: WatchdogKernelOptions) {
    this.watchTurns = Math.max(1, options.watchTurns ?? 3)
    this.watchWindowMs = Math.max(1000, options.watchWindowMs ?? 60_000)
    this.audit = options.audit
    this.initialSnapshot = options.initialSnapshot
    this.restoreSnapshot = options.restoreSnapshot
    this.evaluateLiveFitness = options.evaluateLiveFitness
    this.generationsPath = options.stateDir ? join(options.stateDir, 'generations.json') : null
    this.lkgPath = options.stateDir ? join(options.stateDir, 'lkg.json') : null

    if (this.generationsPath && existsSync(this.generationsPath)) {
      this.loadPersisted(this.generationsPath)
    } else {
      const base = this.initialSnapshot()
      this.snapshots.set(1, {
        generation: 1,
        createdAt: Date.now(),
        actor: 'system',
        summary: 'initial LKG baseline',
        promptPatches: { ...base.promptPatches },
        skills: { ...base.skills },
        overlays: { ...base.overlays },
        harnessParams: base.harnessParams ? { ...base.harnessParams } : undefined,
      })
      this.persist()
    }
  }

  private withLock<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.lockChain.then(fn, fn)
    this.lockChain = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  private loadPersisted(path: string): void {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as PersistedGenerations
    this.currentGen = raw.currentGen || 1
    this.lkgGen = raw.lkgGen || 1
    this.lastRollback = raw.lastRollback ?? null
    for (const snap of raw.snapshots ?? []) {
      this.snapshots.set(snap.generation, snap)
    }
    if (!this.snapshots.has(1) && this.lkgGen === 1) {
      const base = this.initialSnapshot()
      this.snapshots.set(1, {
        generation: 1,
        createdAt: Date.now(),
        actor: 'system',
        summary: 'initial LKG baseline',
        ...base,
      })
    }
  }

  private persist(): void {
    if (!this.generationsPath || !this.lkgPath) return
    const allSorted = [...this.snapshots.values()].sort((a, b) => a.generation - b.generation)
    let bounded = allSorted
    if (allSorted.length > 50) {
      const tail = allSorted.slice(-48)
      const keep = new Map<number, GenerationSnapshot>()
      const lkgSnap = this.snapshots.get(this.lkgGen)
      const curSnap = this.snapshots.get(this.currentGen)
      if (lkgSnap) keep.set(lkgSnap.generation, lkgSnap)
      if (curSnap) keep.set(curSnap.generation, curSnap)
      for (const s of tail) keep.set(s.generation, s)
      bounded = [...keep.values()].sort((a, b) => a.generation - b.generation)
    }
    const payload: PersistedGenerations = {
      currentGen: this.currentGen,
      lkgGen: this.lkgGen,
      snapshots: bounded,
      lastRollback: this.lastRollback,
    }
    writeJsonAtomic(this.generationsPath, payload)
    const lkgSnap = this.snapshots.get(this.lkgGen) ?? bounded[0]
    if (lkgSnap) {
      writeJsonAtomic(this.lkgPath, lkgSnap)
    }
  }

  isKillSwitchActive(): boolean {
    return this.killSwitch.active
  }

  getCurrentSnapshot(): GenerationSnapshot | undefined {
    const snap = this.snapshots.get(this.currentGen)
    return snap ? { ...snap } : undefined
  }

  getStatus(): WatchdogStatus {
    return {
      currentGen: this.currentGen,
      lkgGen: this.lkgGen,
      killSwitch: { ...this.killSwitch },
      observation: this.observation ? { ...this.observation } : null,
      lastRollback: this.lastRollback ? { ...this.lastRollback } : null,
    }
  }

  getLkgScore(): number {
    return this.snapshots.get(this.lkgGen)?.evalScore ?? 0
  }

  getCurrentScore(): number {
    return this.snapshots.get(this.currentGen)?.evalScore ?? 1
  }

  listGenerations(): GenerationSnapshot[] {
    return [...this.snapshots.values()].sort((a, b) => b.generation - a.generation)
  }

  /** DGM-style scored evolution archive sorted by empirical score descending, then generation descending. */
  listArchive(): Array<{
    generation: number
    summary: string
    evalScore: number
    isLkg: boolean
    isCurrent: boolean
    createdAt: number
  }> {
    return [...this.snapshots.values()]
      .map(s => ({
        generation: s.generation,
        summary: s.summary,
        evalScore: s.evalScore ?? 1,
        isLkg: s.generation === this.lkgGen,
        isCurrent: s.generation === this.currentGen,
        createdAt: s.createdAt,
      }))
      .sort((a, b) => b.evalScore - a.evalScore || b.generation - a.generation)
  }

  async beginCandidate(params: {
    summary: string
    actor?: AuditActor
    probe: () => ProbeResult | Promise<ProbeResult>
    apply: () => void | Promise<void>
    snapshotAfter: () => Omit<GenerationSnapshot, 'generation' | 'createdAt' | 'actor' | 'summary'>
  }): Promise<{ ok: true; generation: number; watchingTurns: number } | { ok: false; diagnostics: string[] }> {
    return this.withLock(async () => {
      const actor = params.actor ?? 'llm'
      if (this.killSwitch.active) {
        const msg = `kill switch is active (${this.killSwitch.reason ?? 'no reason'})`
        this.audit.append('watchdog', 'guard', `rejected evolution candidate: ${msg}`, { summary: params.summary })
        return { ok: false, diagnostics: [msg] }
      }

      const probeResult = await params.probe()
      if (!probeResult.ok) {
        this.audit.append(actor, 'guard', `probe rejected candidate "${params.summary}"`, {
          errors: probeResult.errors,
        })
        return { ok: false, diagnostics: probeResult.errors }
      }

      const priorData = this.initialSnapshot()
      const previousSnap: GenerationSnapshot = this.snapshots.get(this.currentGen) ?? {
        generation: this.currentGen,
        createdAt: Date.now(),
        actor: 'system',
        summary: 'pre-candidate baseline',
        ...priorData,
      }

      try {
        await params.apply()
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        await this.restoreSnapshot(previousSnap)
        this.audit.append('watchdog', 'rollback', `candidate "${params.summary}" threw during apply; reverted cleanly`, {
          error: msg,
        })
        return { ok: false, diagnostics: [`apply failed and reverted: ${msg}`] }
      }

      const nextGen = Math.max(...this.snapshots.keys(), this.currentGen) + 1
      const snapData = params.snapshotAfter()
      if (this.snapshots.get(this.currentGen)) {
        // Carry forward optional runtime fitness & harnessParams cleanly
      }
      const snapshot: GenerationSnapshot = {
        generation: nextGen,
        createdAt: Date.now(),
        actor,
        summary: params.summary,
        promptPatches: { ...snapData.promptPatches },
        skills: { ...snapData.skills },
        overlays: { ...snapData.overlays },
        harnessParams: snapData.harnessParams ? { ...snapData.harnessParams } : undefined,
        evalScore: probeResult.evalScore,
        evalSummary: probeResult.evalSummary,
      }
      this.snapshots.set(nextGen, snapshot)
      this.currentGen = nextGen
      this.observation = {
        active: true,
        targetGen: nextGen,
        turnsRemaining: this.watchTurns,
        expiresAt: Date.now() + this.watchWindowMs,
      }
      this.persist()
      this.audit.append(actor, 'evolve', `auto-activated Gen ${nextGen}: ${params.summary}`, {
        generation: nextGen,
        lkgGen: this.lkgGen,
        watchTurns: this.watchTurns,
      })

      return { ok: true, generation: nextGen, watchingTurns: this.watchTurns }
    })
  }

  async reportHealth(
    event: 'turn_ok' | 'runtime_error' | 'loop_detected' | 'token_spike',
    detail = '',
  ): Promise<{ promotedGen?: number; rolledBackTo?: number; reason?: string }> {
    return this.withLock(async () => {
      if (!this.observation || !this.observation.active) {
        return {}
      }

      if (event === 'turn_ok') {
        this.observation.turnsRemaining -= 1
        if (this.observation.turnsRemaining <= 0 || Date.now() >= this.observation.expiresAt) {
          const fitnessCheck = this.evaluateLiveFitness?.(this.currentGen, this.lkgGen)
          if (fitnessCheck?.regressed) {
            const targetGen = this.lkgGen
            const reason = `live fitness regression (${fitnessCheck.attribution})`
            await this.rollbackInternal(targetGen, 'watchdog', reason)
            return { rolledBackTo: targetGen, reason }
          }
          const curSnap = this.snapshots.get(this.currentGen)
          if (curSnap && fitnessCheck) {
            curSnap.liveFitness = fitnessCheck.candidateScore
          }
          const promotedGen = this.currentGen
          this.lkgGen = promotedGen
          this.observation = null
          this.persist()
          this.audit.append('watchdog', 'evolve', `promoted Gen ${promotedGen} to LKG`, {
            promotedGen,
            liveFitness: fitnessCheck?.candidateScore ?? null,
          })
          return { promotedGen }
        }
        return {}
      }

      const reason = `${event}${detail ? `: ${detail}` : ''}`
      const targetGen = this.lkgGen
      await this.rollbackInternal(targetGen, 'watchdog', reason)
      return { rolledBackTo: targetGen, reason }
    })
  }

  private async rollbackInternal(targetGen: number, actor: AuditActor, reason: string): Promise<GenerationSnapshot> {
    const target = this.snapshots.get(targetGen)
    if (!target) {
      throw new Error(`generation ${targetGen} not found in snapshot store`)
    }
    const fromGen = this.currentGen
    await this.restoreSnapshot(target)
    this.currentGen = target.generation
    this.observation = null
    this.lastRollback = {
      fromGen,
      toGen: target.generation,
      reason,
      at: Date.now(),
    }
    this.persist()
    this.audit.append(actor, 'rollback', `rolled back Gen ${fromGen} -> Gen ${target.generation} (${reason})`, {
      fromGen,
      toGen: target.generation,
      reason,
    })
    return target
  }

  rollbackTo(targetGen: number, actor: AuditActor, reason: string): Promise<GenerationSnapshot> {
    return this.withLock(() => this.rollbackInternal(targetGen, actor, reason))
  }

  engageKillSwitch(reason: string, actor: AuditActor = 'human'): WatchdogStatus {
    this.killSwitch = {
      active: true,
      reason,
      engagedAt: Date.now(),
    }
    this.audit.append(actor, 'killswitch', `kill switch engaged: ${reason}`, { reason })
    return this.getStatus()
  }

  releaseKillSwitch(actor: AuditActor): WatchdogStatus {
    if (actor !== 'human') {
      throw new Error(`Ring 0 invariant: only human can release kill switch (got "${actor}")`)
    }
    this.killSwitch = {
      active: false,
      reason: null,
      engagedAt: null,
    }
    this.audit.append('human', 'killswitch', 'human released kill switch', {})
    return this.getStatus()
  }
}
