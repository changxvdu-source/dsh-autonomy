import type { AgentLike, WatchdogStatus } from '../kernel/types.ts'

export interface ToolGateDependencies {
  alwaysExposeMetaTools?: boolean
  getWatchdogStatus: () => WatchdogStatus
  getWatermark: (sessionId: string) => 'normal' | 'soft' | 'medium' | 'hard'
  hasPins: (sessionId: string) => boolean
  getActiveFrictionCount: () => number
}

const ALWAYS_VISIBLE_TOOLS = new Set([
  'self_inspect',
  'memory_search',
  'memory_write',
  'memory_forget',
  'context_pin',
  'context_expand',
  'prompt_patch',
  'evolve_skill',
  'capability_lease',
  'quarantine_extract',
])

/**
 * Capability Multiplier #4: Stage-Aware Dynamic Tool Gating (`ctx.tools.register(def, { when })`).
 * Hides low-frequency meta tools during calm execution to minimize tool schema entropy,
 * revealing them immediately when watermarks rise, friction pain triggers, or candidate generations activate.
 */
export function createToolGate(deps: ToolGateDependencies) {
  const resolveSid = (ctx: unknown): string => {
    const agent = (ctx as { agent?: AgentLike } | undefined)?.agent
    return agent?.session?.id ?? agent?.id ?? 'default'
  }

  const whenFor = (toolName: string): ((activationCtx: unknown) => boolean) | undefined => {
    if (ALWAYS_VISIBLE_TOOLS.has(toolName)) return undefined

    if (toolName === 'context_compact') {
      return activationCtx => {
        if (deps.alwaysExposeMetaTools) return true
        const sid = resolveSid(activationCtx)
        const wm = deps.getWatermark(sid)
        return wm === 'soft' || wm === 'medium' || wm === 'hard' || deps.hasPins(sid)
      }
    }

    if (toolName === 'evolve_rollback') {
      return () => {
        if (deps.alwaysExposeMetaTools) return true
        const wd = deps.getWatchdogStatus()
        return wd.currentGen > wd.lkgGen || wd.observation?.active === true || wd.lastRollback !== null
      }
    }

    if (toolName === 'self_tune' || toolName === 'evolve_cordis_overlay' || toolName === 'speculative_branch') {
      return () => {
        if (deps.alwaysExposeMetaTools) return true
        const wd = deps.getWatchdogStatus()
        return (
          deps.getActiveFrictionCount() > 0 ||
          wd.currentGen > 1 ||
          wd.observation?.active === true ||
          wd.lastRollback !== null
        )
      }
    }

    return undefined
  }

  return {
    whenFor,
  }
}
