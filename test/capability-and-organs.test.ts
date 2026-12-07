import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { ReflexEngine, normalizeErrorSignature } from '../src/capability/reflex.ts'
import { SpeculativeBranchJudge } from '../src/capability/speculative.ts'
import { createToolGate } from '../src/capability/tool-gating.ts'
import { VerificationGate } from '../src/capability/verifier.ts'
import { ContextGovernor } from '../src/context/governor.ts'
import { SelfEvolver } from '../src/evolve/evolver.ts'
import { EvalOracle } from '../src/evolve/eval-oracle.ts'
import { AuditJournal } from '../src/kernel/audit-log.ts'
import { PolicyEngine } from '../src/kernel/policy-engine.ts'
import { TaintTracker } from '../src/kernel/taint.ts'
import { WatchdogKernel } from '../src/kernel/watchdog.ts'
import { MemoryService } from '../src/memory/store.ts'
import { FitnessTracker } from '../src/organs/fitness.ts'
import { SubstrateTelemetry } from '../src/organs/telemetry.ts'

describe('5 Capability Multipliers & 4 Core Self-Optimization Organs', () => {
  it('#1 VerificationGate steers turn completion on failing checks and caps retries cleanly', async () => {
    let testsShouldPass = false
    const steeredMessages: unknown[] = []
    const gate = new VerificationGate([
      {
        id: 'ts-check',
        matchFiles: files => files.some(f => f.endsWith('.ts')),
        run: () =>
          testsShouldPass
            ? { ok: true, summary: 'all checks passed' }
            : { ok: false, summary: 'type error in app.ts', details: 'TS2322' },
      },
    ])

    const agent = {
      id: 'a1',
      steer(msg: unknown) {
        steeredMessages.push(msg)
      },
    }

    // Read-only turn (no mutated files) allows without running verifier
    expect(await gate.onTurnStopping('s1', agent, 2)).toEqual({ action: 'allow' })

    // Non-.ts mutation does not trigger .ts-only verifier
    gate.recordFileMutation('s1', 'README.md')
    expect(await gate.onTurnStopping('s1', agent, 2)).toEqual({ action: 'allow' })

    // Mutate .ts file -> failing verifier steers back via DSH UserMessage up to maxRetries=2
    gate.recordFileMutation('s1', 'src/app.ts')
    const r1 = await gate.onTurnStopping('s1', agent, 2)
    expect(r1.action).toBe('steered')
    expect(steeredMessages.length).toBe(1)

    const r2 = await gate.onTurnStopping('s1', agent, 2)
    expect(r2.action).toBe('steered')
    expect(steeredMessages.length).toBe(2)

    // Attempt 3 hits cap -> exhausted (prevents infinite steering loop)
    const r3 = await gate.onTurnStopping('s1', agent, 2)
    expect(r3.action).toBe('exhausted')

    // Once fixed -> passes & clears dirty files
    testsShouldPass = true
    const r4 = await gate.onTurnStopping('s1', agent, 2)
    expect(r4).toEqual({ action: 'passed', checked: 1 })
    expect(gate.getMutatedFiles('s1')).toEqual([])
  })

  it('#2 ReflexEngine auto-distills error->fix pairs (clean only) and injects remedies on future matching errors', () => {
    const audit = new AuditJournal()
    const memory = new MemoryService({ audit })
    const taint = new TaintTracker({ audit })
    const reflex = new ReflexEngine({ memory, taint, audit })

    // 1. Tool fails with OS path-specific error
    const errText = 'Unexpected token && at F:\\repo\\src\\run.ps1:14:2'
    const first = reflex.observeFailure('s1', 'pwsh', errText, 5, ['project:s1'])
    expect(first.matchedReflex).toBeNull()
    expect(first.signature).toBe(normalizeErrorSignature('pwsh', errText))

    // 2. Clean session succeeds -> auto-distills procedural reflex
    const dist = reflex.observeSuccess('s1', 'pwsh', 'Use semicolon ; instead of && in PowerShell 5.1', 'project:s1', 7)
    expect(dist.distilled).toBe(true)

    // 3. Future failure with DIFFERENT line/path normalizes to same signature and surfaces remedy!
    const nextFail = reflex.observeFailure(
      's1',
      'pwsh',
      'Unexpected token && at C:\\other\\script.ps1:99:1',
      20,
      ['project:s1'],
    )
    expect(nextFail.matchedReflex).not.toBeNull()
    const ctxMsg = reflex.buildReflexContextMessage(nextFail.signature, nextFail.matchedReflex!)
    expect(ctxMsg.source.kind).toBe('dsh-autonomy/error-reflex')
    expect(ctxMsg.content[0]?.text).toContain('Use semicolon ; instead of &&')

    // 4. Tainted session cannot distill new reflexes into active memory
    taint.markTainted('s-dirty', 'web_fetch', 1)
    reflex.observeFailure('s-dirty', 'bash', 'command not found: foo', 2, ['project:s-dirty'])
    const blocked = reflex.observeSuccess('s-dirty', 'bash', 'install foo', 'project:s-dirty', 3)
    expect(blocked.distilled).toBe(false)
    expect(blocked.skippedReason).toBe('session-tainted')
  })

  it('#3 Durable spill files survive ContextGovernor restart and disposeSession clears caches', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-autonomy-spill-'))
    try {
      const gov1 = new ContextGovernor({ stateDir: dir, toolFoldThresholdChars: 120 })
      const raw = 'PREFIX_'.repeat(15) + 'SURVIVED_RESTART_SLICE' + 'SUFFIX_'.repeat(15)
      const folded = gov1.foldToolResultByCallId('s1', 'call-spill-1', 'bash', raw, 30, 30)
      expect(folded.folded).toBe(true)
      gov1.linkSeqToCallId('s1', 99, 'call-spill-1')

      // Simulate restart with fresh ContextGovernor instance (empty in-memory maps!)
      const gov2 = new ContextGovernor({ stateDir: dir, toolFoldThresholdChars: 120 })
      const byCall = gov2.expandEvent('s1', { callId: 'call-spill-1', offset: 105, limitChars: 22 })
      expect(byCall.found).toBe(true)
      expect(byCall.slice).toBe('SURVIVED_RESTART_SLICE')

      const bySeq = gov2.expandEvent('s1', { seq: 99, offset: 105, limitChars: 22 })
      expect(bySeq.found).toBe(true)
      expect(bySeq.slice).toBe('SURVIVED_RESTART_SLICE')

      // disposeSession clears pins & working set
      gov2.stagePin('s1', 'k', 'v')
      gov2.flushTurnBoundary('s1')
      gov2.recordActiveFile('s1', 'src/index.ts')
      gov2.disposeSession('s1')
      expect(gov2.getPins('s1')).toEqual({})
      expect(gov2.getWorkingSet('s1').activeFiles).toEqual([])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('#4 Stage-aware tool gate hides meta tools in calm state and exposes them on triggers', () => {
    let watermark: 'normal' | 'soft' | 'medium' | 'hard' = 'normal'
    let hasPins = false
    let friction = 0
    let obsActive = false

    const gate = createToolGate({
      getWatchdogStatus: () => ({
        currentGen: obsActive ? 2 : 1,
        lkgGen: 1,
        killSwitch: { active: false, reason: null, engagedAt: null },
        observation: obsActive ? { active: true, targetGen: 2, turnsRemaining: 2, expiresAt: Date.now() + 1000 } : null,
        lastRollback: null,
      }),
      getWatermark: () => watermark,
      hasPins: () => hasPins,
      getActiveFrictionCount: () => friction,
    })

    const fakeCtx = { agent: { session: { id: 's1' } } }
    expect(gate.whenFor('self_inspect')).toBeUndefined() // always visible
    expect(gate.whenFor('context_compact')?.(fakeCtx)).toBe(false)
    expect(gate.whenFor('self_tune')?.(fakeCtx)).toBe(false)
    expect(gate.whenFor('evolve_rollback')?.(fakeCtx)).toBe(false)

    watermark = 'soft'
    expect(gate.whenFor('context_compact')?.(fakeCtx)).toBe(true)

    friction = 1
    expect(gate.whenFor('self_tune')?.(fakeCtx)).toBe(true)
    expect(gate.whenFor('speculative_branch')?.(fakeCtx)).toBe(true)

    obsActive = true
    expect(gate.whenFor('evolve_rollback')?.(fakeCtx)).toBe(true)
  })

  it('#5 SpeculativeBranchJudge ranks verified, concise, zero-error branch highest', () => {
    const judge = new SpeculativeBranchJudge()
    const evalRes = judge.selectBest([
      {
        id: 'branch-a',
        hypothesis: 'quick hack',
        testsPassed: false,
        typecheckPassed: true,
        diffLines: 10,
        stepsUsed: 2,
        runtimeErrors: 1,
        summary: 'broke unit tests',
      },
      {
        id: 'branch-b',
        hypothesis: 'over-engineered',
        testsPassed: true,
        typecheckPassed: true,
        diffLines: 400,
        stepsUsed: 12,
        runtimeErrors: 0,
        summary: 'huge diff',
      },
      {
        id: 'branch-c',
        hypothesis: 'surgical fix',
        testsPassed: true,
        typecheckPassed: true,
        diffLines: 18,
        stepsUsed: 3,
        runtimeErrors: 0,
        summary: 'clean minimal fix',
      },
    ])

    expect(evalRes.winnerId).toBe('branch-c')
    expect(evalRes.discardedIds).toEqual(['branch-b', 'branch-a'])
  })

  it('Organs #1-#3: SubstrateTelemetry stays silent until pain, FitnessTracker triggers Watchdog rollback, and self_tune obeys bounds + rollback', async () => {
    const audit = new AuditJournal()
    const taint = new TaintTracker({ audit })
    const context = new ContextGovernor({ toolFoldThresholdChars: 4096, audit })
    const policyEngine = new PolicyEngine({ isKillSwitchActive: () => false })
    const evalOracle = new EvalOracle()
    const substrate = new SubstrateTelemetry()
    const fitness = new FitnessTracker()

    // Organ #1: Healthy substrate -> zero FrictionSignals
    substrate.recordToolExecution({ toolName: 'read_file', isError: false, outputChars: 500 })
    expect(substrate.detectFrictionSignals(4096)).toEqual([])

    // Trigger repeated error + fold thrashing pain
    substrate.recordToolExecution({ toolName: 'bash', isError: true, outputChars: 300, errorSig: 'bash:enoent' })
    substrate.recordToolExecution({ toolName: 'bash', isError: true, outputChars: 300, errorSig: 'bash:enoent' })
    for (let i = 0; i < 3; i++) {
      substrate.recordContextFold()
      substrate.recordContextExpand()
    }
    const signals = substrate.detectFrictionSignals(4096)
    expect(signals.some(s => s.kind === 'tool_high_failure' && s.subject === 'bash')).toBe(true)
    expect(signals.some(s => s.kind === 'repeated_error_loop')).toBe(true)
    expect(signals.some(s => s.kind === 'fold_thrashing')).toBe(true)

    // Wire Organ #2 & Organ #3 into Evolver + Watchdog
    const evolver = new SelfEvolver({
      getSkills: () => undefined,
      getLoader: () => undefined,
      taint,
      context,
      audit,
      evalOracle,
      policyEngine,
    })
    const watchdog = new WatchdogKernel({
      watchTurns: 2,
      audit,
      initialSnapshot: () => evolver.captureSnapshotData(),
      restoreSnapshot: snap => evolver.restoreSnapshotData(snap),
      evaluateLiveFitness: (candGen, lkgGen) => {
        const cmp = fitness.compareGenerations(candGen, lkgGen, 3, 0.15)
        return { regressed: cmp.regressed, attribution: cmp.attribution, candidateScore: cmp.candidateScore }
      },
    })
    evolver.attachWatchdog(watchdog)

    // Baseline Gen 1 establishes 100% tool success over 4 calls
    for (let i = 0; i < 4; i++) {
      fitness.recordToolOutcome(1, { success: true, outputTokens: 200 })
    }

    // Reject out-of-bounds parameter self-tuning (Ring 0 safe interval)
    const badTune = await evolver.evolveHarnessParams({
      sessionId: 's1',
      patch: { toolFoldThresholdChars: 10 },
      reason: 'way too low',
    })
    expect(badTune.ok).toBe(false)
    expect(context.toolFoldThresholdChars).toBe(4096)

    // Valid self_tune raises threshold -> auto-activates Gen 2!
    const goodTune = await evolver.evolveHarnessParams({
      sessionId: 's1',
      patch: { toolFoldThresholdChars: 8192 },
      reason: 'stop fold thrashing',
    })
    expect(goodTune.ok).toBe(true)
    expect(context.toolFoldThresholdChars).toBe(8192)

    // Gen 2 suffers severe tool failures during observation window -> Watchdog auto-rolls back Gen 2 -> Gen 1 AND restores 4096!
    for (let i = 0; i < 4; i++) {
      fitness.recordToolOutcome(2, { success: false, isRepeatError: true, outputTokens: 200 })
    }
    await watchdog.reportHealth('turn_ok')
    const verdict = await watchdog.reportHealth('turn_ok')
    expect(verdict.rolledBackTo).toBe(1)
    expect(verdict.reason).toContain('live fitness regression')
    expect(context.toolFoldThresholdChars).toBe(4096)
  })
})
