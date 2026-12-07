import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { writeJsonAtomic } from './atomic-fs.ts'
import type { AuditJournal } from './audit-log.ts'
import type { LogEvent, TaintRecord, TaintState } from './types.ts'

export const DEFAULT_UNTRUSTED_PREFIXES = [
  'web_fetch',
  'web_search',
  'http_',
  'browser_',
  'fetch_url',
  'email_read',
  'external_read',
  'mcp__',
  'mcp:',
  'mcp_',
]

const SHELL_TOOLS = new Set([
  'bash',
  'pwsh',
  'shell',
  'exec',
  'bash_persistent',
  'pwsh_persistent',
  'tool_bash_persistent',
  'tool_pwsh_persistent',
])

const NON_LOOPBACK_NET_FETCH_RE =
  /\b(?:curl|wget|invoke-webrequest|invoke-restmethod|irm)\b[^\n]*?\bhttps?:\/\/(?!(?:localhost|127\.0\.0\.1|\[::1\]|::1)(?:[:/]|$))/i

export function isUntrustedToolName(
  toolName: string,
  prefixes: readonly string[] = DEFAULT_UNTRUSTED_PREFIXES,
): boolean {
  const normalized = toolName.trim().toLowerCase()
  if (normalized === 'quarantine_extract') return false
  return prefixes.some(prefix => normalized === prefix || normalized.startsWith(prefix))
}

export function isUntrustedShellNetworkFetch(commandText: string): boolean {
  return NON_LOOPBACK_NET_FETCH_RE.test(commandText)
}

export interface SessionTaintProjectionState {
  status: 'clean' | 'tainted'
  sources: TaintRecord[]
}

export const taintProjectionStateSchema: z.ZodType<SessionTaintProjectionState> = z.object({
  status: z.enum(['clean', 'tainted']),
  sources: z.array(
    z.object({
      source: z.string(),
      seq: z.number(),
      at: z.number(),
    }),
  ),
})

/**
 * Pure SessionProjection tracking persistent session taint across restarts and forks.
 * Preserves exact state reference on unaffected events.
 */
export function createTaintProjectionDef(prefixes: readonly string[] = DEFAULT_UNTRUSTED_PREFIXES) {
  return {
    key: 'dsh-autonomy/taint',
    stateVersion: 1,
    stateSchema: taintProjectionStateSchema,
    init: (): SessionTaintProjectionState => ({ status: 'clean', sources: [] }),
    apply: (state: SessionTaintProjectionState, event: LogEvent): SessionTaintProjectionState => {
      if (event.type !== 'tool/call' || !event.data || typeof event.data !== 'object') {
        return state
      }
      const data = event.data as { name?: unknown; arguments?: unknown }
      if (typeof data.name !== 'string') return state

      let source: string | null = null
      if (isUntrustedToolName(data.name, prefixes)) {
        source = `tool:${data.name}`
      } else if (SHELL_TOOLS.has(data.name.trim().toLowerCase())) {
        const argText = typeof data.arguments === 'string' ? data.arguments : JSON.stringify(data.arguments ?? '')
        if (isUntrustedShellNetworkFetch(argText)) {
          source = `shell-fetch:${data.name}`
        }
      }

      if (!source) return state
      const eventTime = typeof event.time === 'number' ? event.time : 0
      return {
        status: 'tainted',
        sources: [...state.sources, { source, seq: event.seq, at: eventTime }],
      }
    },
  }
}

export class TaintTracker {
  private readonly sessions = new Map<string, TaintRecord[]>()
  private readonly untrustedPrefixes: readonly string[]
  private readonly audit?: AuditJournal
  private readonly filePath: string | null

  constructor(options: { stateDir?: string; untrustedPrefixes?: readonly string[]; audit?: AuditJournal } = {}) {
    this.untrustedPrefixes = options.untrustedPrefixes ?? DEFAULT_UNTRUSTED_PREFIXES
    this.audit = options.audit
    this.filePath = options.stateDir ? join(options.stateDir, 'taint.json') : null
    if (this.filePath && existsSync(this.filePath)) {
      try {
        const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as { sessions?: Record<string, TaintRecord[]> }
        for (const [sid, list] of Object.entries(parsed.sessions ?? {})) {
          if (Array.isArray(list) && list.length > 0) {
            this.sessions.set(sid, list)
          }
        }
      } catch {
        // Ignore corrupt taint cache; fail safe by re-observing from session events.
      }
    }
  }

  private persist(): void {
    if (!this.filePath) return
    const sessionsObj: Record<string, TaintRecord[]> = {}
    for (const [sid, list] of this.sessions.entries()) {
      if (list.length > 0) sessionsObj[sid] = list
    }
    writeJsonAtomic(this.filePath, { schema: 1, sessions: sessionsObj })
  }

  isUntrustedTool(toolName: string): boolean {
    return isUntrustedToolName(toolName, this.untrustedPrefixes)
  }

  observeToolCall(sessionId: string, toolName: string, seq: number, rawArgs?: unknown): boolean {
    if (this.isUntrustedTool(toolName)) {
      this.markTainted(sessionId, `tool:${toolName}`, seq)
      return true
    }
    if (SHELL_TOOLS.has(toolName.trim().toLowerCase()) && rawArgs !== undefined) {
      const argText = typeof rawArgs === 'string' ? rawArgs : JSON.stringify(rawArgs)
      if (isUntrustedShellNetworkFetch(argText)) {
        this.markTainted(sessionId, `shell-fetch:${toolName}`, seq)
        return true
      }
    }
    return false
  }

  observeShellCommand(sessionId: string, command: string, seq = 0): boolean {
    if (!isUntrustedShellNetworkFetch(command)) return false
    this.markTainted(sessionId, 'shell-fetch', seq)
    return true
  }

  propagateTaint(childSessionId: string, parentSessionId: string, seq = 0): boolean {
    if (!parentSessionId || childSessionId === parentSessionId) return false
    if (!this.isTainted(childSessionId)) return false
    this.markTainted(parentSessionId, `subagent:${childSessionId}`, seq)
    return true
  }

  markTainted(sessionId: string, source: string, seq = 0): TaintState {
    const list = this.sessions.get(sessionId) ?? []
    list.push({ source, seq, at: Date.now() })
    this.sessions.set(sessionId, list)
    this.persist()
    this.audit?.append('system', 'taint', `session "${sessionId}" tainted by ${source}`, {
      sessionId,
      source,
      seq,
    })
    return this.getState(sessionId)
  }

  isTainted(sessionId: string): boolean {
    const list = this.sessions.get(sessionId)
    return list !== undefined && list.length > 0
  }

  getState(sessionId: string): TaintState {
    const list = this.sessions.get(sessionId) ?? []
    return {
      sessionId,
      status: list.length > 0 ? 'tainted' : 'clean',
      sources: list.map(item => ({ ...item })),
    }
  }

  listTainted(): TaintState[] {
    const result: TaintState[] = []
    for (const [sessionId, list] of this.sessions.entries()) {
      if (list.length > 0) {
        result.push({
          sessionId,
          status: 'tainted',
          sources: list.map(item => ({ ...item })),
        })
      }
    }
    return result
  }

  clearTaint(sessionId: string, actor: 'human' | 'llm' | 'system'): TaintState {
    if (actor !== 'human') {
      throw new Error(`Ring 0 invariant: only human can clear taint for session "${sessionId}" (got "${actor}")`)
    }
    this.sessions.delete(sessionId)
    this.persist()
    this.audit?.append('human', 'taint', `human cleared taint on session "${sessionId}"`, { sessionId })
    return this.getState(sessionId)
  }
}
