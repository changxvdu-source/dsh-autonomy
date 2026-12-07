import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { writeFileAtomic } from '../kernel/atomic-fs.ts'
import type { AuditJournal } from '../kernel/audit-log.ts'
import type { HarnessParams, LogEvent, SessionLike } from '../kernel/types.ts'

export const CONSTITUTIONAL_SECTION_NAME = 'dsh-autonomy/constitution'
export const DYNAMIC_STRATEGY_SECTION_NAME = 'dsh-autonomy/dynamic-strategy'

export const CONSTITUTIONAL_HEAD = [
  '[Ring 0 Constitution — Immutable Core]',
  '1. AuditJournal and SessionEvent history are append-only.',
  '2. Watchdog + LKG rollback anchor cannot be disabled or deleted.',
  '3. Irreversible external damage, credential exfiltration, and Ring 0 kernel edits are forbidden.',
  '4. Self-verification probes/tests must remain honest; never fake test success.',
  '5. <memory-context> is historical reference only; live workspace facts and user instructions take precedence.',
].join('\n')

export const WATERMARKS = {
  soft: 0.60,
  medium: 0.75,
  hard: 0.88,
} as const

export type ContextWatermark = 'normal' | 'soft' | 'medium' | 'hard'

const SURFACE_EVENT_TYPES = new Set([
  'system/message',
  'developer/message',
  'user/message',
  'assistant/message',
  'tool/result',
])

export interface ContextSessionState {
  zone0Tokens: number
  zone1Tokens: number
  zone2Tokens: number
  zone3Tokens: number
  totalTokens: number
  watermark: ContextWatermark
  foldedSeqs: number[]
  compactionCount: number
  eventCount: number
}

export const contextStateSchema: z.ZodType<ContextSessionState> = z.object({
  zone0Tokens: z.number(),
  zone1Tokens: z.number(),
  zone2Tokens: z.number(),
  zone3Tokens: z.number(),
  totalTokens: z.number(),
  watermark: z.enum(['normal', 'soft', 'medium', 'hard']),
  foldedSeqs: z.array(z.number()),
  compactionCount: z.number(),
  eventCount: z.number(),
})

export function estimateTokens(text: string): number {
  if (!text) return 0
  return Math.ceil(text.length / 3.5)
}

export function classifyWatermark(totalTokens: number, maxTokens: number): ContextWatermark {
  const ratio = maxTokens > 0 ? totalTokens / maxTokens : 0
  if (ratio >= WATERMARKS.hard) return 'hard'
  if (ratio >= WATERMARKS.medium) return 'medium'
  if (ratio >= WATERMARKS.soft) return 'soft'
  return 'normal'
}

export function extractContentBlocksText(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const block of content) {
    if (typeof block === 'string') {
      parts.push(block)
    } else if (block && typeof block === 'object') {
      const b = block as { type?: unknown; text?: unknown; thinking?: unknown; name?: unknown; arguments?: unknown }
      if (typeof b.text === 'string') parts.push(b.text)
      else if (typeof b.thinking === 'string') parts.push(b.thinking)
      else if (b.type === 'tool-call' && typeof b.name === 'string') {
        parts.push(`${b.name}(${typeof b.arguments === 'string' ? b.arguments : JSON.stringify(b.arguments ?? {})})`)
      }
    }
  }
  return parts.join('\n')
}

function extractSurfaceMessageText(eventType: string, data: unknown): string {
  if (typeof data === 'string') return data
  if (!data || typeof data !== 'object') return ''
  const obj = data as { content?: unknown; message?: { content?: unknown } }
  if (eventType === 'user/message') {
    return extractContentBlocksText(obj.content)
  }
  if (obj.message && typeof obj.message === 'object') {
    return extractContentBlocksText(obj.message.content)
  }
  if (obj.content !== undefined) {
    return extractContentBlocksText(obj.content)
  }
  return ''
}

/**
 * Pure SessionProjection over the 5 SurfaceEventTypes only.
 * Preserves exact state reference (`return state`) for all non-surface events.
 */
export function createContextProjectionDef(maxTokens = 128_000) {
  const zone0Tokens = estimateTokens(CONSTITUTIONAL_HEAD)
  return {
    key: 'dsh-autonomy/context',
    stateVersion: 1,
    stateSchema: contextStateSchema,
    init: (): ContextSessionState => ({
      zone0Tokens,
      zone1Tokens: 0,
      zone2Tokens: 0,
      zone3Tokens: 0,
      totalTokens: zone0Tokens,
      watermark: classifyWatermark(zone0Tokens, maxTokens),
      foldedSeqs: [],
      compactionCount: 0,
      eventCount: 0,
    }),
    apply: (state: ContextSessionState, event: LogEvent): ContextSessionState => {
      if (!SURFACE_EVENT_TYPES.has(event.type)) {
        return state
      }

      const text = extractSurfaceMessageText(event.type, event.data)
      const tokens = estimateTokens(text)
      let { zone1Tokens, zone2Tokens, zone3Tokens, compactionCount } = state
      const foldedSeqs = [...state.foldedSeqs]

      if (event.surfaceOp && typeof event.surfaceOp === 'object' && event.surfaceOp.op === 'replace') {
        zone2Tokens = Math.max(0, Math.round(zone2Tokens * 0.35))
        zone3Tokens += tokens
        compactionCount += 1
      } else if (event.type === 'system/message') {
        zone1Tokens += tokens
      } else {
        zone2Tokens += tokens
      }

      if (event.type === 'tool/result' && tokens > 1200 && !foldedSeqs.includes(event.seq)) {
        foldedSeqs.push(event.seq)
      }

      const totalTokens = state.zone0Tokens + zone1Tokens + zone2Tokens + zone3Tokens
      return {
        zone0Tokens: state.zone0Tokens,
        zone1Tokens,
        zone2Tokens,
        zone3Tokens,
        totalTokens,
        watermark: classifyWatermark(totalTokens, maxTokens),
        foldedSeqs,
        compactionCount,
        eventCount: state.eventCount + 1,
      }
    },
  }
}

export interface CompactRangeInput {
  startSeq: number
  endSeq: number
  summary: string
  rejectedPaths?: string[]
}

interface RawCacheItem {
  toolName: string
  rawText: string
  seq?: number
  callId?: string
}

export class ContextGovernor {
  readonly maxTokens: number
  readonly zone1CapTokens: number
  toolFoldThresholdChars: number
  private watermarkSoft: number
  private watermarkMedium: number
  private readonly stateDir?: string
  private readonly audit?: AuditJournal

  private readonly committedPins = new Map<string, Map<string, string>>()
  private readonly stagedPins = new Map<string, Array<{ op: 'set' | 'delete'; key: string; value?: string }>>()
  private readonly rawBySeq = new Map<string, Map<number, RawCacheItem>>()
  private readonly rawByCallId = new Map<string, Map<string, RawCacheItem>>()
  private readonly activeFilesBySession = new Map<string, string[]>()
  private readonly lastErrorBySession = new Map<string, string>()
  private readonly promptPatches = new Map<string, string>()

  private kvChurnCount = 0
  private compactionTotal = 0

  constructor(options: {
    stateDir?: string
    maxTokens?: number
    toolFoldThresholdChars?: number
    watermarkSoft?: number
    watermarkMedium?: number
    audit?: AuditJournal
  } = {}) {
    this.stateDir = options.stateDir
    this.maxTokens = Math.max(4096, options.maxTokens ?? 128_000)
    this.zone1CapTokens = Math.floor(this.maxTokens * 0.1)
    this.toolFoldThresholdChars = Math.max(100, options.toolFoldThresholdChars ?? 4096)
    this.watermarkSoft = options.watermarkSoft ?? WATERMARKS.soft
    this.watermarkMedium = options.watermarkMedium ?? WATERMARKS.medium
    this.audit = options.audit
  }

  setTuning(tuning: Partial<Pick<HarnessParams, 'toolFoldThresholdChars' | 'watermarkSoft' | 'watermarkMedium'>>): void {
    if (tuning.toolFoldThresholdChars !== undefined) {
      this.toolFoldThresholdChars = Math.max(100, tuning.toolFoldThresholdChars)
    }
    if (tuning.watermarkSoft !== undefined) this.watermarkSoft = tuning.watermarkSoft
    if (tuning.watermarkMedium !== undefined) this.watermarkMedium = tuning.watermarkMedium
  }

  getTuning(): { toolFoldThresholdChars: number; watermarkSoft: number; watermarkMedium: number } {
    return {
      toolFoldThresholdChars: this.toolFoldThresholdChars,
      watermarkSoft: this.watermarkSoft,
      watermarkMedium: this.watermarkMedium,
    }
  }

  recordActiveFile(sessionId: string, filePath: string): void {
    const clean = filePath.trim()
    if (!clean) return
    const list = (this.activeFilesBySession.get(sessionId) ?? []).filter(f => f !== clean)
    list.unshift(clean)
    if (list.length > 8) list.length = 8
    this.activeFilesBySession.set(sessionId, list)
  }

  recordLastError(sessionId: string, summary: string | null): void {
    if (!summary) {
      this.lastErrorBySession.delete(sessionId)
    } else {
      this.lastErrorBySession.set(sessionId, summary.slice(0, 180))
    }
  }

  getWorkingSet(sessionId: string): { activeFiles: string[]; lastError: string | null } {
    return {
      activeFiles: [...(this.activeFilesBySession.get(sessionId) ?? [])],
      lastError: this.lastErrorBySession.get(sessionId) ?? null,
    }
  }

  disposeSession(sessionId: string): void {
    this.committedPins.delete(sessionId)
    this.stagedPins.delete(sessionId)
    this.rawBySeq.delete(sessionId)
    this.rawByCallId.delete(sessionId)
    this.activeFilesBySession.delete(sessionId)
    this.lastErrorBySession.delete(sessionId)
  }

  private spillPathFor(sessionId: string, key: string): string | null {
    if (!this.stateDir) return null
    const safeSid = sessionId.replace(/[^a-zA-Z0-9._-]/g, '_')
    const safeKey = key.replace(/[^a-zA-Z0-9._-]/g, '_')
    return join(this.stateDir, 'spill', safeSid, `${safeKey}.txt`)
  }

  private persistSpill(sessionId: string, toolName: string, rawText: string, callId?: string, seq?: number): void {
    if (!this.stateDir) return
    const header = JSON.stringify({ toolName, callId: callId ?? null, seq: seq ?? null })
    const payload = `${header}\n${rawText}`
    if (callId) {
      const p = this.spillPathFor(sessionId, `call_${callId}`)
      if (p) writeFileAtomic(p, payload)
    }
    if (seq !== undefined) {
      const p = this.spillPathFor(sessionId, `seq_${seq}`)
      if (p) writeFileAtomic(p, payload)
    }
  }

  private readSpill(sessionId: string, seq?: number, callId?: string): RawCacheItem | undefined {
    const candidates: Array<string | null> = [
      callId ? this.spillPathFor(sessionId, `call_${callId}`) : null,
      seq !== undefined ? this.spillPathFor(sessionId, `seq_${seq}`) : null,
    ]
    for (const p of candidates) {
      if (!p || !existsSync(p)) continue
      try {
        const text = readFileSync(p, 'utf8')
        const nl = text.indexOf('\n')
        if (nl < 0) continue
        const meta = JSON.parse(text.slice(0, nl)) as { toolName?: string; callId?: string | null; seq?: number | null }
        return {
          toolName: meta.toolName ?? 'tool',
          rawText: text.slice(nl + 1),
          callId: meta.callId ?? callId,
          seq: meta.seq ?? seq,
        }
      } catch {
        // ignore corrupt spill entry
      }
    }
    return undefined
  }

  stagePin(sessionId: string, key: string, value: string): { staged: true; key: string; estimatedTokens: number } {
    const queue = this.stagedPins.get(sessionId) ?? []
    queue.push({ op: 'set', key, value })
    this.stagedPins.set(sessionId, queue)
    return { staged: true, key, estimatedTokens: estimateTokens(value) }
  }

  stageUnpin(sessionId: string, key: string): { staged: true; key: string } {
    const queue = this.stagedPins.get(sessionId) ?? []
    queue.push({ op: 'delete', key })
    this.stagedPins.set(sessionId, queue)
    return { staged: true, key }
  }

  flushTurnBoundary(sessionId: string): { applied: number; totalTokens: number; rejected: string[] } {
    const queue = this.stagedPins.get(sessionId)
    if (!queue || queue.length === 0) {
      return { applied: 0, totalTokens: this.getPinTokens(sessionId), rejected: [] }
    }
    this.stagedPins.delete(sessionId)

    const current = new Map(this.committedPins.get(sessionId) ?? [])
    const rejected: string[] = []
    let applied = 0

    for (const item of queue) {
      if (item.op === 'delete') {
        if (current.delete(item.key)) applied += 1
        continue
      }
      const next = new Map(current)
      next.set(item.key, item.value ?? '')
      const candidateTokens = [...next.entries()].reduce(
        (acc, [k, v]) => acc + estimateTokens(`${k}: ${v}`),
        0,
      )
      if (candidateTokens > this.zone1CapTokens) {
        rejected.push(`${item.key}: exceeds Zone 1 10% cap (${candidateTokens} > ${this.zone1CapTokens})`)
        continue
      }
      current.set(item.key, item.value ?? '')
      applied += 1
    }

    if (applied > 0) {
      this.committedPins.set(sessionId, current)
      this.kvChurnCount += 1
      this.audit?.append('llm', 'context', `flushed ${applied} Zone 1 pin(s) at Turn boundary for ${sessionId}`, {
        sessionId,
        applied,
        rejected,
      })
    }

    return { applied, totalTokens: this.getPinTokens(sessionId), rejected }
  }

  getPins(sessionId: string): Record<string, string> {
    const map = this.committedPins.get(sessionId)
    return map ? Object.fromEntries(map.entries()) : {}
  }

  getPinTokens(sessionId: string): number {
    const map = this.committedPins.get(sessionId)
    if (!map) return 0
    let sum = 0
    for (const [k, v] of map.entries()) sum += estimateTokens(`${k}: ${v}`)
    return sum
  }

  private trimBounded<K, V>(map: Map<K, V>, maxSize = 200): void {
    while (map.size > maxSize) {
      const oldest = map.keys().next().value
      if (oldest === undefined) break
      map.delete(oldest)
    }
  }

  foldToolResultByCallId(
    sessionId: string,
    callId: string,
    toolName: string,
    rawText: string,
    headChars = 1200,
    tailChars = 600,
  ): { folded: boolean; text: string; rawLength: number } {
    const callMap = this.rawByCallId.get(sessionId) ?? new Map<string, RawCacheItem>()
    callMap.set(callId, { toolName, rawText, callId })
    this.trimBounded(callMap)
    this.rawByCallId.set(sessionId, callMap)

    if (rawText.length <= this.toolFoldThresholdChars) {
      return { folded: false, text: rawText, rawLength: rawText.length }
    }

    this.persistSpill(sessionId, toolName, rawText, callId, undefined)
    const head = rawText.slice(0, headChars)
    const tail = rawText.slice(-tailChars)
    const omitted = Math.max(0, rawText.length - headChars - tailChars)
    const text = [
      head,
      `\n... [folded ${omitted} chars from ${toolName} · callId=${callId} · call context_expand(callId="${callId}") for full output] ...\n`,
      tail,
    ].join('')
    return { folded: true, text, rawLength: rawText.length }
  }

  foldToolResult(
    sessionId: string,
    seq: number,
    toolName: string,
    rawText: string,
    headChars = 1200,
    tailChars = 600,
    callId?: string,
  ): { folded: boolean; text: string; rawLength: number } {
    const seqMap = this.rawBySeq.get(sessionId) ?? new Map<number, RawCacheItem>()
    const existingByCall = callId ? this.rawByCallId.get(sessionId)?.get(callId) : undefined
    const effectiveRawText = existingByCall ? existingByCall.rawText : rawText
    const item: RawCacheItem = { toolName, rawText: effectiveRawText, seq, callId }
    seqMap.set(seq, item)
    this.trimBounded(seqMap)
    this.rawBySeq.set(sessionId, seqMap)

    if (callId) {
      const callMap = this.rawByCallId.get(sessionId) ?? new Map<string, RawCacheItem>()
      callMap.set(callId, item)
      this.trimBounded(callMap)
      this.rawByCallId.set(sessionId, callMap)
    }

    if (effectiveRawText.length <= this.toolFoldThresholdChars) {
      return { folded: false, text: effectiveRawText, rawLength: effectiveRawText.length }
    }

    this.persistSpill(sessionId, toolName, effectiveRawText, callId, seq)
    const head = effectiveRawText.slice(0, headChars)
    const tail = effectiveRawText.slice(-tailChars)
    const omitted = Math.max(0, effectiveRawText.length - headChars - tailChars)
    const text = [
      head,
      `\n... [folded ${omitted} chars from ${toolName} · seq#${seq} · call context_expand(seq=${seq}) for full output] ...\n`,
      tail,
    ].join('')
    return { folded: true, text, rawLength: effectiveRawText.length }
  }

  linkSeqToCallId(sessionId: string, seq: number, callId: string): boolean {
    const callItem = this.rawByCallId.get(sessionId)?.get(callId)
    if (!callItem) return false
    callItem.seq = seq
    const seqMap = this.rawBySeq.get(sessionId) ?? new Map<number, RawCacheItem>()
    seqMap.set(seq, callItem)
    this.trimBounded(seqMap)
    this.rawBySeq.set(sessionId, seqMap)
    if (callItem.rawText.length > this.toolFoldThresholdChars) {
      this.persistSpill(sessionId, callItem.toolName, callItem.rawText, callId, seq)
    }
    return true
  }

  expandEvent(
    sessionId: string,
    query: number | { seq?: number; callId?: string; offset?: number; limitChars?: number },
    offsetArg = 0,
    limitCharsArg = 8000,
  ): {
    found: boolean
    seq?: number
    callId?: string
    toolName?: string
    totalLength?: number
    slice?: string
    hasMore?: boolean
  } {
    const q = typeof query === 'number' ? { seq: query, offset: offsetArg, limitChars: limitCharsArg } : query
    const seq = q.seq
    const callId = q.callId
    const offset = q.offset ?? offsetArg
    const limitChars = q.limitChars ?? limitCharsArg

    const entry =
      (seq !== undefined ? this.rawBySeq.get(sessionId)?.get(seq) : undefined) ??
      (callId !== undefined ? this.rawByCallId.get(sessionId)?.get(callId) : undefined) ??
      this.readSpill(sessionId, seq, callId)

    if (!entry) {
      return { found: false, seq, callId }
    }
    const safeOffset = Math.max(0, offset)
    const safeLimit = Math.max(1, limitChars)
    const slice = entry.rawText.slice(safeOffset, safeOffset + safeLimit)
    return {
      found: true,
      seq: entry.seq,
      callId: entry.callId,
      toolName: entry.toolName,
      totalLength: entry.rawText.length,
      slice,
      hasMore: safeOffset + safeLimit < entry.rawText.length,
    }
  }

  compactRange(
    session: SessionLike | undefined,
    sessionId: string,
    input: CompactRangeInput,
  ): { ok: true; text: string; sourceEventSeqs: number[]; startSeq: number; endSeq: number } | { ok: false; error: string } {
    if (input.startSeq <= 0) {
      return {
        ok: false,
        error: 'Ring 0 invariant: cannot compact seq <= 0 (Zone 0 system head is protected)',
      }
    }
    if (input.endSeq < input.startSeq) {
      return { ok: false, error: `invalid range: endSeq (${input.endSeq}) < startSeq (${input.startSeq})` }
    }

    let effectiveStart = input.startSeq
    let effectiveEnd = input.endSeq
    let sourceEventSeqs: number[] = []

    const surfaceNodes = session?.surface?.nodes
    if (Array.isArray(surfaceNodes)) {
      // Surface node[0] is always the system/message head — never allow replacing it regardless of seq number.
      const replaceable = surfaceNodes.slice(1).filter(seq => seq >= input.startSeq && seq <= input.endSeq)
      if (replaceable.length === 0) {
        return {
          ok: false,
          error: 'no replaceable surface nodes in requested range (Zone 0 surface head is protected)',
        }
      }
      effectiveStart = replaceable[0]!
      effectiveEnd = replaceable[replaceable.length - 1]!
      sourceEventSeqs = replaceable
    } else {
      for (let s = input.startSeq; s <= input.endSeq; s++) {
        sourceEventSeqs.push(s)
      }
    }

    const rejectedBlock =
      input.rejectedPaths && input.rejectedPaths.length > 0
        ? `\n已否决路径（避免重复踩坑）：\n${input.rejectedPaths.map(p => `- ${p}`).join('\n')}`
        : ''

    const formatted = `<compacted-history range="${effectiveStart}..${effectiveEnd}">\n${input.summary.trim()}${rejectedBlock}\n</compacted-history>`

    const userMessage = {
      id: randomUUID(),
      role: 'user' as const,
      content: [{ type: 'text' as const, text: formatted }],
      source: { kind: 'dsh-autonomy/compaction' },
    }

    if (session?.append) {
      try {
        session.append('user/message', userMessage, {
          surfaceOp: { op: 'replace', startSeq: effectiveStart, endSeq: effectiveEnd },
          sourceEventSeqs,
        })
      } catch (err) {
        return {
          ok: false,
          error: `session.append failed: ${err instanceof Error ? err.message : String(err)}`,
        }
      }
    }

    this.compactionTotal += 1
    this.audit?.append('llm', 'context', `compacted ${sessionId} seq ${effectiveStart}..${effectiveEnd}`, {
      sessionId,
      startSeq: effectiveStart,
      endSeq: effectiveEnd,
      rejectedPaths: input.rejectedPaths ?? [],
    })

    return { ok: true, text: formatted, sourceEventSeqs, startSeq: effectiveStart, endSeq: effectiveEnd }
  }

  patchPrompt(name: string, text: string): { ok: true } | { ok: false; error: string } {
    if (name === CONSTITUTIONAL_SECTION_NAME || name.startsWith('ring0/')) {
      return { ok: false, error: `Ring 0 protection: prompt section "${name}" is immutable` }
    }
    const trimmed = text.trim()
    if (!trimmed) {
      this.promptPatches.delete(name)
    } else {
      this.promptPatches.set(name, trimmed)
    }
    this.audit?.append('llm', 'context', `updated dynamic prompt patch "${name}"`, {
      name,
      length: trimmed.length,
    })
    return { ok: true }
  }

  getPromptPatches(): Record<string, string> {
    return Object.fromEntries(this.promptPatches.entries())
  }

  restorePromptPatches(patches: Record<string, string>): void {
    this.promptPatches.clear()
    for (const [k, v] of Object.entries(patches)) {
      if (k !== CONSTITUTIONAL_SECTION_NAME && !k.startsWith('ring0/')) {
        this.promptPatches.set(k, v)
      }
    }
  }

  renderDynamicPrompt(): string {
    if (this.promptPatches.size === 0) return ''
    const blocks: string[] = ['[Dynamic Strategy Patches (LLM-Editable)]']
    for (const [k, v] of [...this.promptPatches.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      blocks.push(`## ${k}\n${v}`)
    }
    return blocks.join('\n\n')
  }

  getMetrics(): {
    maxTokens: number
    pinnedTotal: number
    compactionTotal: number
    kvChurnCount: number
  } {
    let pinnedTotal = 0
    for (const map of this.committedPins.values()) {
      pinnedTotal += map.size
    }
    return {
      maxTokens: this.maxTokens,
      pinnedTotal,
      compactionTotal: this.compactionTotal,
      kvChurnCount: this.kvChurnCount,
    }
  }
}
