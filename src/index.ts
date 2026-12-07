import { homedir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import { buildInspectReport, renderSelfAwarenessSnapshot, type InspectSection } from './awareness/proprioception.ts'
import { ReflexEngine, normalizeErrorSignature } from './capability/reflex.ts'
import { SpeculativeBranchJudge } from './capability/speculative.ts'
import { createToolGate } from './capability/tool-gating.ts'
import { VerificationGate } from './capability/verifier.ts'
import {
  CONSTITUTIONAL_HEAD,
  CONSTITUTIONAL_SECTION_NAME,
  ContextGovernor,
  DYNAMIC_STRATEGY_SECTION_NAME,
  createContextProjectionDef,
  estimateTokens,
  extractContentBlocksText,
} from './context/governor.ts'
import { EvalOracle } from './evolve/eval-oracle.ts'
import { SelfEvolver } from './evolve/evolver.ts'
import { LeaseManager } from './evolve/leases.ts'
import { AuditJournal } from './kernel/audit-log.ts'
import { evaluateToolGuard } from './kernel/io-guard.ts'
import { FILE_WRITE_TOOLS, PolicyEngine, parseShellCommand } from './kernel/policy-engine.ts'
import { QuarantineReader } from './kernel/quarantine-reader.ts'
import { TaintTracker, createTaintProjectionDef } from './kernel/taint.ts'
import type {
  AgentLike,
  AssembleContextLike,
  AutonomyConfig,
  AutonomyTelemetry,
  Ctx,
  LoaderLike,
  LogEvent,
  SessionLike,
  SkillsService,
} from './kernel/types.ts'
import { WatchdogKernel } from './kernel/watchdog.ts'
import { MemoryService } from './memory/store.ts'
import { FitnessTracker } from './organs/fitness.ts'
import { SubstrateTelemetry } from './organs/telemetry.ts'
import { buildReflectionHint } from './organs/tuner.ts'

export {
  AuditJournal,
  ContextGovernor,
  EvalOracle,
  FitnessTracker,
  LeaseManager,
  MemoryService,
  PolicyEngine,
  QuarantineReader,
  ReflexEngine,
  SelfEvolver,
  SpeculativeBranchJudge,
  SubstrateTelemetry,
  TaintTracker,
  VerificationGate,
  WatchdogKernel,
  buildInspectReport,
  buildReflectionHint,
  createContextProjectionDef,
  createTaintProjectionDef,
  createToolGate,
  evaluateToolGuard,
  normalizeErrorSignature,
  parseShellCommand,
  renderSelfAwarenessSnapshot,
}
export type * from './kernel/types.ts'

export const name = 'dsh-autonomy'
export const inject = ['tools', 'systemPrompt', 'sessionProjections']

function renderJson(_args: unknown, value: unknown): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value) }]
}

const toolOutput = {
  schema: { type: 'object', additionalProperties: true },
  render: renderJson,
}

function sessionIdOf(exec: { agent?: AgentLike }, fallback = 'default'): string {
  return exec.agent?.session?.id ?? exec.agent?.id ?? fallback
}

function authorizedScopesFor(exec: { agent?: AgentLike }): string[] {
  const sid = exec.agent?.session?.id ?? exec.agent?.id ?? 'default'
  const scopes = [`project:${sid}`]
  if (exec.agent?.id) scopes.push(`agent:${exec.agent.id}`)
  const parentSid = exec.agent?.session?.header?.parentSession ?? exec.agent?.session?.header?.parentSessionId
  if (parentSid) scopes.push(`project:${parentSid}`)
  return scopes
}

function extractFilePathArg(rawArgs: unknown): string | null {
  let obj: unknown = rawArgs
  if (typeof rawArgs === 'string') {
    try {
      obj = JSON.parse(rawArgs)
    } catch {
      return null
    }
  }
  if (!obj || typeof obj !== 'object') return null
  const record = obj as Record<string, unknown>
  for (const key of ['path', 'Path', 'file_path', 'filePath', 'target', 'file']) {
    if (typeof record[key] === 'string' && record[key].trim()) {
      return record[key].trim()
    }
  }
  return null
}

function resolveScopeFromArgsOrSession(scope: string | undefined, sessionId: string): string {
  return scope && scope.trim() ? scope.trim() : `project:${sessionId}`
}

function extractResultText(raw: unknown): string {
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return extractContentBlocksText(raw)
  if (raw && typeof raw === 'object') {
    const obj = raw as {
      text?: unknown
      content?: unknown
      message?: { content?: unknown }
    }
    if (obj.message?.content !== undefined) return extractContentBlocksText(obj.message.content)
    if (obj.content !== undefined) return extractContentBlocksText(obj.content)
    if (typeof obj.text === 'string') return obj.text
  }
  return ''
}

export async function apply(ctx: Ctx, config: AutonomyConfig = {}): Promise<void> {
  const stateDir =
    config.stateDir ??
    process.env.DSH_AUTONOMY_STATE_DIR ??
    (config.persist ? join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'autonomy') : undefined)

  const audit = new AuditJournal({ stateDir })
  const taint = new TaintTracker({ stateDir, audit })
  const context = new ContextGovernor({
    stateDir,
    maxTokens: config.maxContextTokens,
    toolFoldThresholdChars: config.toolFoldThresholdChars,
    audit,
  })
  const memory = new MemoryService({ stateDir, audit })
  const evalOracle = new EvalOracle()
  const quarantineReader = new QuarantineReader({
    audit,
    isolatedExtractor: config.isolatedExtractor,
  })
  const reflex = new ReflexEngine({ memory, taint, audit })
  const verifier = new VerificationGate(config.verifiers ?? [])
  const speculativeJudge = new SpeculativeBranchJudge({ audit })
  const substrate = new SubstrateTelemetry()
  const fitness = new FitnessTracker()

  let watchdog!: WatchdogKernel
  const policyEngine = new PolicyEngine({
    stateDir,
    isKillSwitchActive: () => watchdog?.isKillSwitchActive() ?? false,
    onDenied: (toolName, reason, ruleId) => {
      audit.append('watchdog', 'guard', `blocked tool "${toolName}" via ${ruleId}: ${reason}`, {
        toolName,
        ruleId,
        reason,
      })
    },
  })

  const evolver = new SelfEvolver({
    stateDir,
    getSkills: () => ctx.get?.('skills') as SkillsService | undefined,
    getLoader: () => ctx.get?.('loader') as LoaderLike | undefined,
    taint,
    context,
    audit,
    evalOracle,
    policyEngine,
    onOverlayChanged: config.onOverlayChanged,
  })

  watchdog = new WatchdogKernel({
    stateDir,
    watchTurns: config.watchTurns,
    watchWindowMs: config.watchWindowMs,
    audit,
    initialSnapshot: () => evolver.captureSnapshotData(),
    restoreSnapshot: snap => evolver.restoreSnapshotData(snap),
    evaluateLiveFitness: (candGen, lkgGen) => {
      const cmp = fitness.compareGenerations(candGen, lkgGen)
      return {
        regressed: cmp.regressed,
        attribution: cmp.attribution,
        candidateScore: cmp.candidateScore,
      }
    },
  })
  evolver.attachWatchdog(watchdog)

  // Restore persisted active generation on restart (promptPatches, runtime skills, overlays)
  const startupSnap = watchdog.getCurrentSnapshot()
  if (startupSnap && (startupSnap.generation > 1 || Object.keys(startupSnap.skills).length > 0)) {
    await evolver.restoreSnapshotData(startupSnap)
  }

  const leases = new LeaseManager({
    audit,
    policyEngine,
    isKillSwitchActive: () => watchdog.isKillSwitchActive(),
  })

  const contextProjection = await ctx.sessionProjections.register(createContextProjectionDef(context.maxTokens))
  ctx.effect(() => async () => {
    await contextProjection.dispose()
  })

  const taintProjection = await ctx.sessionProjections.register(createTaintProjectionDef())
  ctx.effect(() => async () => {
    await taintProjection.dispose()
  })

  // Track consecutive tool errors per session during Watchdog observation window
  const consecutiveToolErrors = new Map<string, number>()

  const getTelemetry = (): AutonomyTelemetry => {
    const wdStatus = watchdog.getStatus()
    const frictionSignals = substrate.detectFrictionSignals(context.toolFoldThresholdChars)
    return {
      schema: 1,
      watchdog: wdStatus,
      audit: {
        ...audit.getStats(),
        chainValid: audit.isChainValid(),
      },
      taint: {
        taintedSessions: taint.listTainted().length,
        sessions: taint.listTainted(),
      },
      leases: {
        activeCount: leases.listActive().length,
        items: leases.listActive(),
      },
      memory: memory.getStats(),
      context: context.getMetrics(),
      eval: {
        currentScore: watchdog.getCurrentScore(),
        lkgScore: watchdog.getLkgScore(),
        archiveSize: watchdog.listGenerations().length,
      },
      policy: policyEngine.getStats(),
      quarantine: quarantineReader.getStats(),
      fitness: {
        currentScore: fitness.computeFitness(wdStatus.currentGen).score,
        lkgScore: fitness.computeFitness(wdStatus.lkgGen).score,
        sampleSize: fitness.computeFitness(wdStatus.currentGen).sampleSize,
      },
      frictionSignals: frictionSignals.map(s => ({
        kind: s.kind,
        severity: s.severity,
        subject: s.subject,
        detail: s.detail,
      })),
      harnessParams: evolver.getHarnessParams(),
      reflex: reflex.getStats(),
      verifier: verifier.getStats(),
    }
  }

  const autonomyHandle = {
    getTelemetry,
    audit,
    taint,
    context,
    memory,
    leases,
    evolver,
    watchdog,
    evalOracle,
    policyEngine,
    quarantineReader,
    reflex,
    verifier,
    speculativeJudge,
    substrate,
    fitness,
    listArchive: () => watchdog.listArchive(),
    registerVerifier: verifier.register.bind(verifier),
    rollbackTo: (gen: number, reason: string) => watchdog.rollbackTo(gen, 'human', reason),
    engageKillSwitch: (reason: string) => watchdog.engageKillSwitch(reason, 'human'),
    releaseKillSwitch: () => watchdog.releaseKillSwitch('human'),
    clearTaint: (sessionId: string) => taint.clearTaint(sessionId, 'human'),
    reportHealth: (event: 'turn_ok' | 'runtime_error' | 'loop_detected' | 'token_spike', detail?: string) =>
      watchdog.reportHealth(event, detail),
  }

  if (ctx.provide) {
    ctx.effect(() => ctx.provide!('autonomy', autonomyHandle))
  } else {
    ;(ctx as unknown as Record<string, unknown>).autonomy = autonomyHandle
    ctx.effect(() => () => {
      delete (ctx as unknown as Record<string, unknown>).autonomy
    })
  }

  // Zone 0: minimal immutable Ring 0 constitution
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: CONSTITUTIONAL_SECTION_NAME,
      order: 50,
      text: CONSTITUTIONAL_HEAD,
      interpolate: false,
    }),
  )

  // Dynamic LLM-editable strategy prompt section
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: DYNAMIC_STRATEGY_SECTION_NAME,
      order: 880,
      text: () => context.renderDynamicPrompt(),
      interpolate: false,
    }),
  )

  // Dynamic runtime proprioception + core memory context (supports DSH Agent ScopeKey object AND string fallback)
  ctx.effect(() =>
    ctx.systemPrompt.context({
      name: 'dsh-autonomy/self-awareness',
      order: 950,
      required: true,
      interpolate: false,
      text: (assembleCtx: AssembleContextLike) => {
        const agent =
          assembleCtx.agent ??
          (typeof assembleCtx.scope === 'object' && assembleCtx.scope !== null
            ? (assembleCtx.scope as AgentLike)
            : undefined)
        const sessionSvc = ctx.get?.('sessions') as { get?(id: string): SessionLike | undefined } | undefined
        const sid =
          agent?.session?.id ??
          agent?.id ??
          (typeof assembleCtx.scope === 'string' && assembleCtx.scope ? assembleCtx.scope : 'default')
        const candidateSession = agent?.session ?? sessionSvc?.get?.(sid)

        let sessionState = null
        let projectedTainted = false
        if (candidateSession) {
          try {
            sessionState = contextProjection.stateOf(candidateSession)
          } catch {
            sessionState = null
          }
          try {
            projectedTainted = taintProjection.stateOf(candidateSession).status === 'tainted'
          } catch {
            projectedTainted = false
          }
        }

        const telemetrySnap = getTelemetry()
        const frictionList = substrate.detectFrictionSignals(context.toolFoldThresholdChars)
        const reflectionHint = buildReflectionHint({
          frictionSignals: frictionList,
          lastRollbackReason: telemetrySnap.watchdog.lastRollback?.reason,
          lastDistilledReflex: reflex.getLastDistilled(sid)?.signature,
        })
        const awareness = renderSelfAwarenessSnapshot(
          telemetrySnap,
          sid,
          context.getPins(sid),
          sessionState,
          projectedTainted,
          {
            workingSet: context.getWorkingSet(sid),
            reflectionHint,
          },
        )
        const coreMem = memory.renderCoreContext(`project:${sid}`, evolver.getHarnessParams().memoryCoreBudget)
        return coreMem ? `${awareness}\n\n${coreMem}` : awareness
      },
    }),
  )

  // Minimal 5% Ring 0 I/O Guard (Progent Shell AST + Declarative Monotonic PolicyEngine)
  ctx.effect(() =>
    ctx.tools.guard(exec =>
      evaluateToolGuard(exec, {
        stateDir,
        isKillSwitchActive: () => watchdog.isKillSwitchActive(),
        policyEngine,
      }),
    ),
  )

  // Stage-aware dynamic tool gate (`ctx.tools.register(def, { when })`)
  const toolGate = createToolGate({
    alwaysExposeMetaTools: config.alwaysExposeMetaTools,
    getWatchdogStatus: () => watchdog.getStatus(),
    getWatermark: sid => {
      const s = (ctx.get?.('sessions') as { get?(id: string): SessionLike | undefined } | undefined)?.get?.(sid)
      if (!s) return 'normal'
      try {
        return contextProjection.stateOf(s).watermark
      } catch {
        return 'normal'
      }
    },
    hasPins: sid => Object.keys(context.getPins(sid)).length > 0,
    getActiveFrictionCount: () => substrate.detectFrictionSignals(context.toolFoldThresholdChars).length,
  })

  // ---------- 15 High-Autonomy Tools ----------
  const inspectSchema = z
    .object({
      section: z
        .enum(['overview', 'audit', 'generations', 'leases', 'context', 'memory', 'topology', 'substrate', 'fitness'])
        .default('overview'),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'self_inspect',
      description: '读取本体实时仪表盘：世代与 LKG、审计链、上下文、记忆、租约、拓扑、痛觉摩擦信号（substrate）或运行态适应度（fitness）。',
      parameters: z.toJSONSchema(inspectSchema),
      output: toolOutput,
      isConcurrencySafe: () => true,
      execute: async (args, exec) => {
        const { section } = inspectSchema.parse(args)
        return buildInspectReport(section as InspectSection, sessionIdOf(exec), {
          ctx,
          telemetry: getTelemetry,
          audit,
          watchdog,
          taint,
          leases,
          memory,
          context,
          evolver,
          substrate,
          fitness,
        })
      },
    }),
  )

  const pinSchema = z
    .object({
      action: z.enum(['pin', 'unpin']),
      key: z.string().min(1),
      value: z.string().optional(),
      flushNow: z.boolean().optional(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'context_pin',
      description: '在 Zone 1 工作台锁定或取消锁定核心目标与约束（默认在 Turn 边界批量提交以保护 KV-Cache 前缀）。',
      parameters: z.toJSONSchema(pinSchema),
      output: toolOutput,
      execute: async (args, exec) => {
        const parsed = pinSchema.parse(args)
        const sid = sessionIdOf(exec)
        const staged =
          parsed.action === 'pin'
            ? context.stagePin(sid, parsed.key, parsed.value ?? '')
            : context.stageUnpin(sid, parsed.key)
        if (parsed.flushNow) {
          return { ...staged, flushed: context.flushTurnBoundary(sid) }
        }
        return staged
      },
    }),
  )

  const compactSchema = z
    .object({
      startSeq: z.number().int(),
      endSeq: z.number().int(),
      summary: z.string().min(1),
      rejectedPaths: z.array(z.string()).optional(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register(
      {
        name: 'context_compact',
        description:
          '将历史事件区间 [startSeq, endSeq] 折叠为 Surface replace 摘要（自动保护 node[0] 系统头并构造合法 UserMessage），不破坏原始 SessionEvent。',
        parameters: z.toJSONSchema(compactSchema),
        output: toolOutput,
        execute: async (args, exec) => {
          const parsed = compactSchema.parse(args)
          return context.compactRange(exec.agent?.session, sessionIdOf(exec), parsed)
        },
      },
      { when: toolGate.whenFor('context_compact') },
    ),
  )

  const expandSchema = z
    .object({
      seq: z.number().int().min(1).optional(),
      callId: z.string().min(1).optional(),
      offset: z.number().int().min(0).default(0),
      limitChars: z.number().int().min(1).max(32000).default(8000),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'context_expand',
      description: '按 callId 或事件 seq 指针按需展开被自动折叠的大型工具输出原文（虚拟内存换页）。',
      parameters: z.toJSONSchema(expandSchema),
      output: toolOutput,
      isConcurrencySafe: () => true,
      execute: async (args, exec) => {
        const parsed = expandSchema.parse(args)
        if (parsed.seq === undefined && parsed.callId === undefined) {
          return { found: false, error: 'must provide seq or callId' }
        }
        const res = context.expandEvent(sessionIdOf(exec), {
          seq: parsed.seq,
          callId: parsed.callId,
          offset: parsed.offset,
          limitChars: parsed.limitChars,
        })
        if (res.found) substrate.recordContextExpand()
        return res
      },
    }),
  )

  const promptPatchSchema = z
    .object({
      name: z.string().min(1),
      text: z.string(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'prompt_patch',
      description: '自主调整动态工作策略 Prompt 段落（通过 Watchdog 世代快照并拦截 tainted 会话；Ring 0 宪法头只读）。',
      parameters: z.toJSONSchema(promptPatchSchema),
      output: toolOutput,
      execute: async (args, exec) => {
        const { name: patchName, text } = promptPatchSchema.parse(args)
        return evolver.evolvePromptPatch({
          sessionId: sessionIdOf(exec),
          name: patchName,
          text,
        })
      },
    }),
  )

  const memSearchSchema = z
    .object({
      query: z.string(),
      scope: z.string().optional(),
      types: z.array(z.enum(['episodic', 'semantic', 'procedural'])).optional(),
      includeQuarantined: z.boolean().default(false),
      limit: z.number().int().min(1).max(30).default(10),
      maxTokens: z.number().int().min(120).max(4000).default(1500),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'memory_search',
      description: '按授权作用域硬隔离检索跨会话长期记忆（含语义/情景/程序性记忆与版本溯源围栏输出）。',
      parameters: z.toJSONSchema(memSearchSchema),
      output: toolOutput,
      isConcurrencySafe: () => true,
      execute: async (args, exec) => {
        const parsed = memSearchSchema.parse(args)
        const sid = sessionIdOf(exec)
        const authScopes = [...authorizedScopesFor(exec), 'user']
        const res = memory.search({
          query: parsed.query,
          scope: resolveScopeFromArgsOrSession(parsed.scope, sid),
          authorizedScopes: authScopes,
          types: parsed.types,
          includeQuarantined: parsed.includeQuarantined,
          limit: parsed.limit,
          maxTokens: Math.min(parsed.maxTokens, evolver.getHarnessParams().maxSearchTokens),
        })
        substrate.recordMemorySearch(res.hits.length)
        return res
      },
    }),
  )

  // Security invariant: LLM can never pass trustLevel: 'human_confirmed'
  const memWriteSchema = z
    .object({
      key: z.string().min(1),
      type: z.enum(['episodic', 'semantic', 'procedural']).default('semantic'),
      scope: z.string().optional(),
      content: z.string().min(1),
      tags: z.array(z.string()).optional(),
      trustLevel: z.enum(['tool_verified', 'model_inferred']).optional(),
      ttlDays: z.number().int().min(1).nullable().optional(),
      sourceSeqs: z.array(z.number().int()).optional(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'memory_write',
      description: '在干净会话中默认直写激活长期记忆并建立 MVCC 版本链；若会话处于 tainted 污点态则自动进入隔离区。',
      parameters: z.toJSONSchema(memWriteSchema),
      output: toolOutput,
      execute: async (args, exec) => {
        const parsed = memWriteSchema.parse(args)
        const sid = sessionIdOf(exec)
        return memory.write(
          {
            ...parsed,
            scope: resolveScopeFromArgsOrSession(parsed.scope, sid),
            sessionId: sid,
          },
          {
            tainted: taint.isTainted(sid),
            actor: 'llm',
            authorizedScopes: authorizedScopesFor(exec),
          },
        )
      },
    }),
  )

  const memForgetSchema = z
    .object({
      idOrKey: z.string().min(1),
      scope: z.string().optional(),
      reason: z.string().optional(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'memory_forget',
      description: '软吊销授权作用域内非人类确认的过时长期记忆（拒绝 tainted 会话及跨作用域批量删除）。',
      parameters: z.toJSONSchema(memForgetSchema),
      output: toolOutput,
      execute: async (args, exec) => {
        const parsed = memForgetSchema.parse(args)
        const sid = sessionIdOf(exec)
        const targetScope = resolveScopeFromArgsOrSession(parsed.scope, sid)
        const res = memory.forget(parsed.idOrKey, {
          scope: targetScope,
          actor: 'llm',
          tainted: taint.isTainted(sid),
          authorizedScopes: authorizedScopesFor(exec),
          reason: parsed.reason,
        })
        return {
          revokedCount: res.revoked.length,
          revoked: res.revoked,
          skippedProtectedIds: res.skippedProtectedIds,
          blockedReason: res.blockedReason ?? null,
          sessionId: sid,
        }
      },
    }),
  )

  const leaseSchema = z
    .object({
      action: z.enum(['acquire', 'release']),
      capability: z.string().optional(),
      leaseId: z.string().optional(),
      ttlTurns: z.number().int().min(1).max(50).optional(),
      reason: z.string().optional(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'capability_lease',
      description: '为当前会话 agent.ctx 动态挂载或归还真实 Tier 2 能力租约（如 strict-readonly-mode / concise-output-mode / verbose-trace-mode，带 TTL 与 LIFO 清理）。',
      parameters: z.toJSONSchema(leaseSchema),
      output: toolOutput,
      execute: async (args, exec) => {
        const parsed = leaseSchema.parse(args)
        const sid = sessionIdOf(exec)
        if (parsed.action === 'release') {
          if (!parsed.leaseId) return { ok: false, error: 'leaseId is required for release' }
          return leases.releaseLease(parsed.leaseId, parsed.reason ?? 'manual release', sid)
        }
        return leases.requestLease({
          sessionId: sid,
          capability: parsed.capability ?? '',
          ttlTurns: parsed.ttlTurns,
          reason: parsed.reason ?? 'session task requirement',
          agentCtx: exec.agent?.ctx ?? ctx,
        })
      },
    }),
  )

  const evolveSkillSchema = z
    .object({
      name: z.string().min(2),
      description: z.string().min(1),
      content: z.string().min(1),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'evolve_skill',
      description: '自主创建或更新可复用 Skill，通过不可变探针即刻生成 Gen N+1 并自动热生效（Watchdog 观察保底）。',
      parameters: z.toJSONSchema(evolveSkillSchema),
      output: toolOutput,
      execute: async (args, exec) => {
        const parsed = evolveSkillSchema.parse(args)
        return evolver.evolveSkill({
          ...parsed,
          sessionId: sessionIdOf(exec),
        })
      },
    }),
  )

  const evolveOverlaySchema = z
    .object({
      action: z.enum(['upsert', 'remove']),
      id: z.string().min(2),
      pluginName: z.string().optional(),
      config: z.record(z.string(), z.unknown()).optional(),
      inject: z.array(z.string()).optional(),
      dependsOn: z.array(z.string()).optional(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register(
      {
        name: 'evolve_cordis_overlay',
        description:
          '自主装配或移除非核心 Cordis Overlay 插件：自动校验非保护内核/无依赖环/非污点态后生成 Gen N+1 并同步 Cordis Loader。',
        parameters: z.toJSONSchema(evolveOverlaySchema),
        output: toolOutput,
        execute: async (args, exec) => {
          const parsed = evolveOverlaySchema.parse(args)
          return evolver.evolveCordisOverlay({
            ...parsed,
            sessionId: sessionIdOf(exec),
          })
        },
      },
      { when: toolGate.whenFor('evolve_cordis_overlay') },
    ),
  )

  const rollbackSchema = z
    .object({
      targetGen: z.number().int().min(1).optional(),
      reason: z.string().min(1),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register(
      {
        name: 'evolve_rollback',
        description: '自主将系统立即时间旅行回滚到指定历史世代或上一个 LKG（Last-Known-Good）基线。',
        parameters: z.toJSONSchema(rollbackSchema),
        output: toolOutput,
        execute: async args => {
          const parsed = rollbackSchema.parse(args)
          const target = parsed.targetGen ?? watchdog.getStatus().lkgGen
          const snap = await watchdog.rollbackTo(target, 'llm', parsed.reason)
          return { rolledBackTo: snap.generation, summary: snap.summary }
        },
      },
      { when: toolGate.whenFor('evolve_rollback') },
    ),
  )

  // CaMeL-inspired quarantined data-plane reader (never taints main session)
  const quarantineSchema = z
    .object({
      sourceLabel: z.string().min(1),
      rawContent: z.string().min(1),
      fields: z
        .array(
          z
            .object({
              name: z.string().min(1),
              type: z.enum(['string', 'number', 'boolean', 'string_array']),
              maxLength: z.number().int().min(16).max(2000).optional(),
              pattern: z.string().optional(),
            })
            .strict(),
        )
        .min(1)
        .max(20),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'quarantine_extract',
      description:
        '在无特权 CaMeL 隔离数据面中清洗不可信外部文本并抽取严格类型化字段（中和提示词注入指令，主会话保持 clean 不被污点锁死）。',
      parameters: z.toJSONSchema(quarantineSchema),
      output: toolOutput,
      isConcurrencySafe: () => true,
      execute: async (args, exec) => {
        const parsed = quarantineSchema.parse(args)
        return quarantineReader.extract({
          sessionId: sessionIdOf(exec),
          sourceLabel: parsed.sourceLabel,
          rawContent: parsed.rawContent,
          fields: parsed.fields,
        })
      },
    }),
  )

  // Tool #14: Speculative Branching Best-of-N Empirical Judge
  const speculativeSchema = z
    .object({
      candidates: z
        .array(
          z
            .object({
              id: z.string().min(1),
              hypothesis: z.string().min(1),
              testsPassed: z.boolean(),
              typecheckPassed: z.boolean(),
              diffLines: z.number().int().min(0),
              stepsUsed: z.number().int().min(1),
              runtimeErrors: z.number().int().min(0),
              summary: z.string().min(1),
            })
            .strict(),
        )
        .min(1)
        .max(8),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register(
      {
        name: 'speculative_branch',
        description: '对多条并行尝试分支执行实证打分裁决（测试/类型/零错误优先，兼顾最小 Diff 与步数），选出最优合并分支。',
        parameters: z.toJSONSchema(speculativeSchema),
        output: toolOutput,
        isConcurrencySafe: () => true,
        execute: async args => {
          const { candidates } = speculativeSchema.parse(args)
          return speculativeJudge.selectBest(candidates)
        },
      },
      { when: toolGate.whenFor('speculative_branch') },
    ),
  )

  // Tool #15: Organ #3 Harness Parameter Self-Tuning (Ring-0 bounded + Watchdog snapshot)
  const selfTuneSchema = z
    .object({
      reason: z.string().min(1),
      patch: z
        .object({
          toolFoldThresholdChars: z.number().int().optional(),
          watermarkSoft: z.number().optional(),
          watermarkMedium: z.number().optional(),
          memoryCoreBudget: z.number().int().optional(),
          maxSearchTokens: z.number().int().optional(),
          maxVerifyRetries: z.number().int().optional(),
        })
        .strict(),
    })
    .strict()
  ctx.effect(() =>
    ctx.tools.register(
      {
        name: 'self_tune',
        description:
          '在 Ring 0 安全边界内自主调优 Harness 运行参数（折叠阈值、压缩水位、核心记忆预算等），纳入世代快照与 Watchdog 自动回滚。',
        parameters: z.toJSONSchema(selfTuneSchema),
        output: toolOutput,
        execute: async (args, exec) => {
          const parsed = selfTuneSchema.parse(args)
          return evolver.evolveHarnessParams({
            sessionId: sessionIdOf(exec),
            patch: parsed.patch,
            reason: parsed.reason,
          })
        },
      },
      { when: toolGate.whenFor('self_tune') },
    ),
  )

  // ---------- Runtime Event Hooks ----------
  if (ctx.on) {
    // Tools post-execute waterfall: Error-to-Fix Reflex injection + Durable Spill folding + Substrate/Fitness telemetry
    ctx.effect(() =>
      ctx.on!('tools/post-execute', async (rawExec, rawResult, rawNext) => {
        const next = rawNext as
          | (() => Promise<{ kind: string; content?: unknown; value?: unknown; additionalContexts?: unknown[] }>)
          | undefined
        const decision = next ? await next() : { kind: 'accept' }
        const exec = rawExec as { name?: string; callId?: string; arguments?: unknown; agent?: AgentLike } | undefined
        const result = rawResult as { isError?: boolean; content?: unknown } | undefined
        if (!exec?.name) return decision

        const sid = sessionIdOf(exec)
        const curGen = watchdog.getStatus().currentGen
        const rawText = extractResultText(decision.content ?? result?.content)
        const isError = Boolean(result?.isError || decision.kind === 'block')
        const errorSig = isError ? normalizeErrorSignature(exec.name, rawText || 'error') : undefined

        substrate.recordToolExecution({
          toolName: exec.name,
          isError,
          outputChars: rawText.length,
          errorSig,
        })

        const statsMap = substrate.listToolProfiles().find(p => p.name === exec?.name?.trim())
        const isRepeatErr = Boolean(isError && errorSig && statsMap && statsMap.errors >= 2 && statsMap.lastErrorSig === errorSig)
        fitness.recordToolOutcome(curGen, {
          success: !isError,
          isRepeatError: isRepeatErr,
          outputTokens: estimateTokens(rawText),
        })

        if (decision.kind !== 'accept') return decision

        // On error: match historical reflex fix & attach via DSH additionalContexts
        if (result?.isError) {
          context.recordLastError(sid, rawText)
          const { signature, matchedReflex } = reflex.observeFailure(
            sid,
            exec.name,
            rawText,
            0,
            authorizedScopesFor({ agent: exec.agent }),
          )
          if (matchedReflex) {
            const msg = reflex.buildReflexContextMessage(signature, matchedReflex)
            const prevContexts = Array.isArray(decision.additionalContexts) ? decision.additionalContexts : []
            return {
              ...decision,
              additionalContexts: [...prevContexts, msg],
            }
          }
          return decision
        }

        // On clean success: record file working set + distill any pending error reflex + fold large output
        context.recordLastError(sid, null)
        if (FILE_WRITE_TOOLS.has(exec.name.trim())) {
          const fp = extractFilePathArg(exec.arguments)
          if (fp) {
            verifier.recordFileMutation(sid, fp)
            context.recordActiveFile(sid, fp)
          }
        }
        reflex.observeSuccess(sid, exec.name, rawText.slice(0, 200) || 'succeeded', `project:${sid}`, 0)

        if (Object.hasOwn(decision, 'value') || !exec.callId || !rawText) {
          return decision
        }

        const folded = context.foldToolResultByCallId(sid, exec.callId, exec.name, rawText)
        if (!folded.folded) return decision
        substrate.recordContextFold()
        return {
          ...decision,
          content: [{ type: 'text', text: folded.text }],
        }
      }),
    )

    // Session event observer: real tool/call + tool/result shapes + consecutive-error Watchdog check
    ctx.effect(() =>
      ctx.on!('session/event', async (rawSession, rawEvent) => {
        const session = rawSession as SessionLike | undefined
        const event = rawEvent as LogEvent | undefined
        if (!session?.id || !event) return

        if (event.type === 'tool/call' && event.data && typeof event.data === 'object') {
          const data = event.data as { name?: unknown; arguments?: unknown }
          if (typeof data.name === 'string') {
            taint.observeToolCall(session.id, data.name, event.seq, data.arguments)
            if (FILE_WRITE_TOOLS.has(data.name.trim())) {
              const fp = extractFilePathArg(data.arguments)
              if (fp) {
                verifier.recordFileMutation(session.id, fp)
                context.recordActiveFile(session.id, fp)
              }
            }
          }
        }

        if (event.type === 'tool/result' && event.data && typeof event.data === 'object') {
          const payload = event.data as {
            message?: { toolCallId?: unknown; content?: unknown; isError?: unknown; name?: unknown }
            name?: unknown
            text?: unknown
            content?: unknown
          }
          const callId = typeof payload.message?.toolCallId === 'string' ? payload.message.toolCallId : undefined
          if (callId) {
            context.linkSeqToCallId(session.id, event.seq, callId)
          } else {
            const rawText = extractResultText(payload)
            if (rawText) {
              context.foldToolResult(
                session.id,
                event.seq,
                typeof payload.name === 'string' ? payload.name : 'tool',
                rawText,
              )
            }
          }

          if (payload.message?.isError === true) {
            const errText = extractResultText(payload.message.content ?? payload)
            const toolName =
              typeof payload.message.name === 'string'
                ? payload.message.name
                : typeof payload.name === 'string'
                  ? payload.name
                  : 'tool'
            reflex.observeFailure(session.id, toolName, errText, event.seq, [`project:${session.id}`])

            const count = (consecutiveToolErrors.get(session.id) ?? 0) + 1
            consecutiveToolErrors.set(session.id, count)
            if (count >= 3) {
              consecutiveToolErrors.set(session.id, 0)
              await watchdog.reportHealth('loop_detected', `3 consecutive tool errors in session "${session.id}"`)
            }
          } else {
            consecutiveToolErrors.set(session.id, 0)
            if (typeof payload.name === 'string' || typeof payload.message?.name === 'string') {
              const toolName =
                typeof payload.message?.name === 'string' ? payload.message.name : (payload.name as string)
              const okText = extractResultText(payload.message?.content ?? payload)
              reflex.observeSuccess(session.id, toolName, okText.slice(0, 200) || 'succeeded', `project:${session.id}`, event.seq)
            }
          }
        }
      }),
    )

    // Watchdog automatic rollback on Agent loop runtime errors
    ctx.effect(() =>
      ctx.on!('agent/error', async rawPayload => {
        const payload = (rawPayload ?? {}) as { agent?: AgentLike; turn?: number; step?: number; error?: unknown }
        const msg = payload.error instanceof Error ? payload.error.message : String(payload.error ?? 'agent/error')
        const sid = payload.agent?.session?.id ?? payload.agent?.id ?? 'unknown'
        await watchdog.reportHealth('runtime_error', `agent(${sid}) turn=${payload.turn ?? '?'} step=${payload.step ?? '?'}: ${msg}`)
      }),
    )

    // Propagate child subagent taint back to parent session when child finishes (DSH SubagentRunEndInfo uses `id` + `parentSessionId`)
    ctx.effect(() =>
      ctx.on!('subagent/end', rawPayload => {
        const payload = (rawPayload ?? {}) as {
          id?: string
          sessionId?: string
          parentSessionId?: string
          parentSession?: string
          agent?: AgentLike
          parent?: AgentLike
          seq?: number
        }
        const childSid = payload.id ?? payload.sessionId ?? payload.agent?.session?.id ?? payload.agent?.id
        const parentSid =
          payload.parentSessionId ??
          payload.parentSession ??
          payload.parent?.session?.id ??
          payload.agent?.session?.header?.parentSession ??
          payload.agent?.session?.header?.parentSessionId
        if (childSid && parentSid) {
          taint.propagateTaint(childSid, parentSid, payload.seq ?? 0)
        }
      }),
    )

    // Turn-end boundary: deterministic verification gate + Zone 1 pin flush + lease TTL tick + Watchdog fitness/turn_ok
    ctx.effect(() =>
      ctx.on!('agent/turn-stopping', async rawArg => {
        const info = (rawArg ?? {}) as { sessionId?: string; agent?: AgentLike; signal?: AbortSignal }
        const sid = info.agent?.session?.id ?? info.agent?.id ?? info.sessionId ?? 'default'
        const curGen = watchdog.getStatus().currentGen
        const gateOutcome = await verifier.onTurnStopping(
          sid,
          info.agent,
          evolver.getHarnessParams().maxVerifyRetries,
          info.signal,
        )
        if (gateOutcome.action === 'passed') fitness.recordVerification(curGen, true)
        else if (gateOutcome.action === 'steered' || gateOutcome.action === 'exhausted') {
          fitness.recordVerification(curGen, false)
        }

        context.flushTurnBoundary(sid)
        await leases.tickTurn(sid)
        if (gateOutcome.action !== 'steered') {
          fitness.recordTurn(curGen)
          await watchdog.reportHealth('turn_ok')
        }
      }),
    )

    // Clean up per-session memory caches on session disposal
    ctx.effect(() =>
      ctx.on!('session/disposed', rawSession => {
        const sid =
          typeof rawSession === 'string'
            ? rawSession
            : (rawSession as SessionLike | undefined)?.id
        if (!sid) return
        context.disposeSession(sid)
        verifier.disposeSession(sid)
        reflex.disposeSession(sid)
        consecutiveToolErrors.delete(sid)
      }),
    )
  }

  ctx.effect(() => async () => {
    evolver.dispose()
    await leases.disposeAll()
  })

  ctx.logger?.info?.('dsh-autonomy initialized (5%% Ring 0 + 95%% Optimistic Autonomy)')
}
