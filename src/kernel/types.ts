import type { z } from 'zod'

/** Minimal protected plugin / service identifiers that Ring 0 refuses to mutate or lease. */
export const PROTECTED_PLUGINS = new Set<string>([
  'dsh-autonomy',
  '@local/dsh-autonomy',
  'cordis',
  'session',
  'sessions',
  'tools',
  'system-prompt',
  'systemPrompt',
  'user-approval',
  'agent-loop',
])

export type Dispose = () => void | Promise<void>

export interface SurfaceLike {
  nodes?: readonly number[]
  contentGeneration?: number
}

export interface SessionLike {
  id: string
  seq?: number
  header?: {
    parentSession?: string
    parentSessionId?: string
    delegationDepth?: number
  }
  surface?: SurfaceLike
  append?(
    type: string,
    data: unknown,
    options?: {
      surfaceOp?: 'append' | { op: 'replace'; startSeq: number; endSeq: number }
      sourceEventSeqs?: number[]
    },
  ): unknown
}

export interface AgentLike {
  id?: string
  session?: SessionLike
  ctx?: Ctx
  steer?(message: unknown): void
}

export interface AssembleContextLike {
  scope?: object | string
  agent?: AgentLike
  signal?: AbortSignal
}

export interface ToolExec {
  name: string
  arguments: unknown
  callId?: string
  agent?: AgentLike
}

export interface ToolsService {
  register(
    definition: {
      name: string
      description: string
      parameters: unknown
      output: {
        schema: unknown
        render: (args: unknown, value: unknown) => { type: 'text'; text: string }[]
      }
      isConcurrencySafe?: (args: unknown) => boolean
      execute: (args: unknown, exec: ToolExec & { signal?: AbortSignal }) => Promise<unknown>
    },
    options?: { when?: (ctx: unknown) => boolean | Promise<boolean> },
  ): () => void
  guard(guard: (exec: Readonly<ToolExec>) => string | undefined): () => void
}

export interface SystemPromptService {
  section(section: {
    name: string
    order: number
    text: string | ((context: AssembleContextLike) => string)
    interpolate?: boolean
  }): () => void
  context(context: {
    name: string
    order: number
    text: string | ((context: AssembleContextLike) => string)
    interpolate?: boolean
    required?: boolean
  }): () => void
}

export interface SkillsService {
  register(skill: {
    name: string
    description: string
    content: string
    source: 'runtime'
    resourceBase?: { kind: 'directory'; path: string }
  }): () => void
}

export interface LoaderLike {
  entries?: (() => Iterable<{ id?: string; options?: { name?: string }; name?: string }>) | Array<{ id?: string; name?: string }>
  create?(options: { id: string; name: string; config?: Record<string, unknown>; inject?: string[] }): unknown
  remove?(id: string): unknown
}

export interface LogEvent {
  seq: number
  time?: number
  type: string
  data: unknown
  surfaceOp?: 'append' | { op: 'replace'; startSeq: number; endSeq: number }
  sourceEventSeqs?: number[]
}

export interface ProjectionHandle<S> {
  stateOf(session: unknown): S
  dispose(): Promise<void>
}

export interface ProjectionRegistry {
  register<S>(definition: {
    key: string
    stateSchema: z.ZodType<S>
    init: () => S
    apply: (state: S, event: LogEvent) => S
    stateVersion: number
  }): Promise<ProjectionHandle<S>>
}

export interface Ctx {
  tools: ToolsService
  systemPrompt: SystemPromptService
  sessionProjections: ProjectionRegistry
  get?(name: string): unknown
  provide?(name: string, value: unknown): () => void
  on?(event: string, listener: (...args: unknown[]) => unknown): () => void
  effect(execute: () => Dispose | (() => Promise<void>)): unknown
  logger?: { info(...args: unknown[]): void; warn(...args: unknown[]): void; error?(...args: unknown[]): void }
}

export type AuditActor = 'llm' | 'watchdog' | 'human' | 'system'
export type AuditCategory = 'evolve' | 'rollback' | 'lease' | 'memory' | 'context' | 'guard' | 'taint' | 'killswitch'

export interface AuditEntry {
  seq: number
  ts: number
  actor: AuditActor
  category: AuditCategory
  summary: string
  payload: unknown
  prevHash: string
  hash: string
}

export interface TaintRecord {
  source: string
  seq: number
  at: number
}

export interface TaintState {
  sessionId: string
  status: 'clean' | 'tainted'
  sources: TaintRecord[]
}

export interface OverlayEntry {
  id: string
  pluginName: string
  config: Record<string, unknown>
  inject: string[]
  /** @deprecated Alias normalized into `inject`. */
  dependsOn?: string[]
  updatedAt: number
}

export interface SkillRecord {
  name: string
  description: string
  content: string
  updatedAt: number
}

export interface HarnessParams {
  toolFoldThresholdChars: number
  watermarkSoft: number
  watermarkMedium: number
  memoryCoreBudget: number
  maxSearchTokens: number
  maxVerifyRetries: number
}

export interface GenerationSnapshot {
  generation: number
  createdAt: number
  actor: AuditActor
  summary: string
  promptPatches: Record<string, string>
  skills: Record<string, SkillRecord>
  overlays: Record<string, OverlayEntry>
  harnessParams?: HarnessParams
  evalScore?: number
  liveFitness?: number
  evalSummary?: {
    passed: boolean
    score: number
    failedCases: string[]
  }
}

export interface WatchdogStatus {
  currentGen: number
  lkgGen: number
  killSwitch: {
    active: boolean
    reason: string | null
    engagedAt: number | null
  }
  observation: {
    active: boolean
    targetGen: number
    turnsRemaining: number
    expiresAt: number
  } | null
  lastRollback: {
    fromGen: number
    toGen: number
    reason: string
    at: number
  } | null
}

export interface AutonomyTelemetry {
  schema: 1
  watchdog: WatchdogStatus
  audit: {
    length: number
    headHash: string
    chainValid: boolean
  }
  taint: {
    taintedSessions: number
    sessions: TaintState[]
  }
  leases: {
    activeCount: number
    items: Array<{
      id: string
      sessionId: string
      capability: string
      remainingTurns: number
      reason: string
    }>
  }
  memory: {
    active: number
    quarantined: number
    superseded: number
    revoked: number
  }
  context: {
    maxTokens: number
    pinnedTotal: number
    compactionTotal: number
    kvChurnCount: number
  }
  eval?: {
    currentScore: number
    lkgScore: number
    archiveSize: number
  }
  policy?: {
    immutableRules: number
    narrowingRules: number
  }
  quarantine?: {
    extractions: number
    strippedDirectives: number
  }
  fitness?: {
    currentScore: number
    lkgScore: number
    sampleSize: number
  }
  frictionSignals?: Array<{
    kind: string
    severity: string
    subject: string
    detail: string
  }>
  harnessParams?: HarnessParams
  reflex?: {
    distilledCount: number
    reflexHits: number
  }
  verifier?: {
    verifiers: number
    passes: number
    failures: number
    steers: number
  }
}

export interface AutonomyConfig {
  stateDir?: string
  persist?: boolean
  maxContextTokens?: number
  watchTurns?: number
  watchWindowMs?: number
  toolFoldThresholdChars?: number
  alwaysExposeMetaTools?: boolean
  verifiers?: Array<{
    id: string
    matchFiles?: (files: readonly string[]) => boolean
    run: (ctx: {
      sessionId: string
      mutatedFiles: readonly string[]
      signal?: AbortSignal
    }) => { ok: boolean; summary: string; details?: string } | Promise<{ ok: boolean; summary: string; details?: string }>
  }>
  onOverlayChanged?: (entries: OverlayEntry[]) => void | Promise<void>
  isolatedExtractor?: (
    sanitizedText: string,
    fields: readonly { name: string; type: 'string' | 'number' | 'boolean' | 'string_array'; maxLength?: number; pattern?: string }[],
  ) => Promise<Record<string, unknown>> | Record<string, unknown>
}
