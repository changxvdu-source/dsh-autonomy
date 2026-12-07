import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { estimateTokens } from '../context/governor.ts'
import { writeJsonAtomic } from '../kernel/atomic-fs.ts'
import type { AuditJournal } from '../kernel/audit-log.ts'
import type { AuditActor } from '../kernel/types.ts'

export type MemoryType = 'episodic' | 'semantic' | 'procedural'
export type MemoryTrustLevel = 'human_confirmed' | 'tool_verified' | 'model_inferred'
export type MemoryStatus = 'active' | 'quarantined' | 'superseded' | 'revoked'

export interface MemoryProvenance {
  sessionId: string
  sourceSeqs: number[]
  actor: AuditActor
}

export interface MemoryRecord {
  id: string
  key: string
  type: MemoryType
  scope: string
  content: string
  tags: string[]
  trustLevel: MemoryTrustLevel
  status: MemoryStatus
  version: number
  supersededBy: string | null
  conflictWith?: string | null
  quarantineReason?: string | null
  provenance: MemoryProvenance
  createdAt: number
  updatedAt: number
  lastVerifiedAt: number
  lastHitAt: number
  hitCount: number
  ttlDays: number | null
}

export interface MemoryWriteInput {
  key: string
  type: MemoryType
  scope: string
  content: string
  tags?: string[]
  trustLevel?: MemoryTrustLevel
  ttlDays?: number | null
  sessionId: string
  sourceSeqs?: number[]
}

const VALID_SCOPE_RE = /^(?:user|workspace:.+|project:.+|agent:.+)$/
const DAY_MS = 24 * 60 * 60 * 1000

function isValidScope(scope: string): boolean {
  return VALID_SCOPE_RE.test(scope.trim())
}

export function isScopeAuthorized(requestedScope: string, authorizedScopes?: readonly string[]): boolean {
  if (!authorizedScopes || authorizedScopes.length === 0) return true
  return authorizedScopes.includes(requestedScope)
}

const CJK_RUN_RE = /[\u4e00-\u9fff]{2,}/g

function tokenize(text: string): string[] {
  const rawParts = text
    .toLowerCase()
    .split(/[^a-z0-9_\u4e00-\u9fff]+/i)
    .filter(t => t.length > 0)
  const tokens = new Set<string>(rawParts)
  for (const part of rawParts) {
    const matches = part.match(CJK_RUN_RE)
    if (!matches) continue
    for (const run of matches) {
      for (let i = 0; i < run.length - 1; i++) {
        tokens.add(run.slice(i, i + 2))
      }
    }
  }
  return [...tokens]
}

function trustBoost(trust: MemoryTrustLevel): number {
  switch (trust) {
    case 'human_confirmed':
      return 2.0
    case 'tool_verified':
      return 1.4
    case 'model_inferred':
      return 1.0
  }
}

export class MemoryService {
  private readonly records = new Map<string, MemoryRecord>()
  private readonly filePath: string | null
  private readonly audit?: AuditJournal

  constructor(options: { stateDir?: string; audit?: AuditJournal } = {}) {
    this.audit = options.audit
    this.filePath = options.stateDir ? join(options.stateDir, 'memory.json') : null
    if (this.filePath && existsSync(this.filePath)) {
      this.load(this.filePath)
    }
  }

  private load(path: string): void {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as { records?: MemoryRecord[] }
    for (const rec of parsed.records ?? []) {
      if (rec && typeof rec.id === 'string') {
        this.records.set(rec.id, rec)
      }
    }
  }

  private persist(): void {
    if (!this.filePath) return
    writeJsonAtomic(this.filePath, {
      schema: 1,
      records: [...this.records.values()],
    })
  }

  private findActiveByKey(scope: string, key: string): MemoryRecord | undefined {
    for (const rec of this.records.values()) {
      if (rec.scope === scope && rec.key === key && rec.status === 'active') {
        return rec
      }
    }
    return undefined
  }

  write(
    input: MemoryWriteInput,
    options: { tainted: boolean; actor?: AuditActor; authorizedScopes?: readonly string[]; now?: number },
  ): { record: MemoryRecord; quarantined: boolean; supersededId?: string; reason?: string } {
    if (!isValidScope(input.scope)) {
      throw new Error(
        `invalid memory scope "${input.scope}": must be "user", "workspace:<id>", "project:<id>", or "agent:<id>"`,
      )
    }
    const actor = options.actor ?? 'llm'
    const trustLevel: MemoryTrustLevel = input.trustLevel ?? 'model_inferred'

    if (actor !== 'human' && trustLevel === 'human_confirmed') {
      throw new Error('Ring 0 invariant: only human can write trustLevel="human_confirmed"')
    }
    if (actor !== 'human' && !isScopeAuthorized(input.scope, options.authorizedScopes)) {
      throw new Error(`Ring 0 invariant: session not authorized to write scope "${input.scope}"`)
    }

    const now = options.now ?? Date.now()
    const existing = this.findActiveByKey(input.scope, input.key)

    let status: MemoryStatus = 'active'
    let quarantineReason: string | null = null
    let conflictWith: string | null = null
    let supersededId: string | undefined

    if (options.tainted) {
      status = 'quarantined'
      quarantineReason = 'tainted-session'
    } else if (existing && existing.trustLevel === 'human_confirmed' && actor !== 'human') {
      // Neither model_inferred nor tool_verified may silently supersede human_confirmed
      status = 'quarantined'
      quarantineReason = 'conflict-with-human-confirmed'
      conflictWith = existing.id
    }

    const version = existing ? existing.version + 1 : 1
    const defaultTtl = input.type === 'episodic' ? 30 : input.type === 'semantic' && trustLevel === 'model_inferred' ? 90 : null

    const record: MemoryRecord = {
      id: `mem_${randomUUID().slice(0, 12)}`,
      key: input.key,
      type: input.type,
      scope: input.scope,
      content: input.content,
      tags: [...(input.tags ?? [])],
      trustLevel,
      status,
      version,
      supersededBy: null,
      conflictWith,
      quarantineReason,
      provenance: {
        sessionId: input.sessionId,
        sourceSeqs: [...(input.sourceSeqs ?? [])],
        actor,
      },
      createdAt: now,
      updatedAt: now,
      lastVerifiedAt: now,
      lastHitAt: now,
      hitCount: 0,
      ttlDays: input.ttlDays !== undefined ? input.ttlDays : defaultTtl,
    }

    if (status === 'active' && existing) {
      existing.status = 'superseded'
      existing.supersededBy = record.id
      existing.updatedAt = now
      supersededId = existing.id
    }

    this.records.set(record.id, record)
    this.persist()
    this.audit?.append(actor, 'memory', `memory write "${input.key}" (${status}, v${version}) in ${input.scope}`, {
      id: record.id,
      status,
      quarantineReason,
      supersededId: supersededId ?? null,
    })

    return {
      record: { ...record },
      quarantined: status === 'quarantined',
      supersededId,
      reason: quarantineReason ?? undefined,
    }
  }

  forget(
    idOrKey: string,
    options: {
      scope?: string
      actor?: AuditActor
      tainted?: boolean
      authorizedScopes?: readonly string[]
      reason?: string
      now?: number
    } = {},
  ): { revoked: MemoryRecord[]; skippedProtectedIds: string[]; blockedReason?: string } {
    const actor = options.actor ?? 'llm'
    if (actor !== 'human' && options.tainted) {
      return {
        revoked: [],
        skippedProtectedIds: [],
        blockedReason: 'Ring 0 invariant: tainted session cannot forget long-term memory',
      }
    }
    if (actor !== 'human' && !options.scope) {
      return {
        revoked: [],
        skippedProtectedIds: [],
        blockedReason: 'Ring 0 invariant: non-human forget must specify an explicit authorized scope',
      }
    }
    if (actor !== 'human' && options.scope && !isScopeAuthorized(options.scope, options.authorizedScopes)) {
      return {
        revoked: [],
        skippedProtectedIds: [],
        blockedReason: `Ring 0 invariant: session not authorized to forget in scope "${options.scope}"`,
      }
    }

    const now = options.now ?? Date.now()
    const revoked: MemoryRecord[] = []
    const skippedProtectedIds: string[] = []

    for (const rec of this.records.values()) {
      if (options.scope && rec.scope !== options.scope) continue
      if (rec.id !== idOrKey && rec.key !== idOrKey) continue
      if (rec.status !== 'active' && rec.status !== 'quarantined') continue
      if (actor !== 'human' && rec.trustLevel === 'human_confirmed') {
        skippedProtectedIds.push(rec.id)
        continue
      }
      rec.status = 'revoked'
      rec.updatedAt = now
      revoked.push({ ...rec })
    }

    if (revoked.length > 0) {
      this.persist()
      this.audit?.append(actor, 'memory', `revoked ${revoked.length} memory record(s) for "${idOrKey}"`, {
        ids: revoked.map(r => r.id),
        skippedProtectedIds,
        reason: options.reason ?? null,
      })
    }
    return { revoked, skippedProtectedIds }
  }

  search(params: {
    query: string
    scope: string | string[]
    authorizedScopes?: readonly string[]
    types?: MemoryType[]
    includeQuarantined?: boolean
    limit?: number
    maxTokens?: number
    now?: number
  }): { hits: MemoryRecord[]; fencedText: string; totalTokens: number } {
    const requested = Array.isArray(params.scope) ? params.scope : [params.scope]
    const allowedScopes = new Set(
      params.authorizedScopes && params.authorizedScopes.length > 0
        ? requested.filter(s => params.authorizedScopes!.includes(s))
        : requested,
    )
    if (allowedScopes.size === 0) {
      return { hits: [], fencedText: '', totalTokens: 0 }
    }

    const allowedStatuses = new Set<MemoryStatus>(params.includeQuarantined ? ['active', 'quarantined'] : ['active'])
    const allowedTypes = params.types ? new Set(params.types) : null
    const queryTokens = tokenize(params.query)
    const now = params.now ?? Date.now()

    const scored: Array<{ rec: MemoryRecord; score: number }> = []
    for (const rec of this.records.values()) {
      if (!allowedScopes.has(rec.scope)) continue
      if (!allowedStatuses.has(rec.status)) continue
      if (allowedTypes && !allowedTypes.has(rec.type)) continue

      const haystack = `${rec.key} ${rec.content} ${rec.tags.join(' ')}`.toLowerCase()
      let lexical = 0
      if (queryTokens.length === 0) {
        lexical = 1
      } else {
        for (const q of queryTokens) {
          if (haystack.includes(q)) lexical += 1
        }
        if (lexical === 0) continue
      }

      const ageDays = Math.max(0, (now - rec.updatedAt) / DAY_MS)
      const recency = 1 / (1 + ageDays * 0.05)
      const score = lexical * trustBoost(rec.trustLevel) * (0.7 + 0.3 * recency)
      scored.push({ rec, score })
    }

    scored.sort((a, b) => b.score - a.score)

    const limit = Math.max(1, params.limit ?? 10)
    const maxTokens = Math.max(120, params.maxTokens ?? 1500)
    const hits: MemoryRecord[] = []
    const lines: string[] = []
    let usedTokens = 25

    for (const item of scored) {
      if (hits.length >= limit) break
      const line = `- [${item.rec.id} · ${item.rec.type} · ${item.rec.trustLevel} · v${item.rec.version}] ${item.rec.key}: ${item.rec.content} (src=${item.rec.provenance.sessionId})`
      const cost = estimateTokens(line)
      if (usedTokens + cost > maxTokens) break
      usedTokens += cost
      item.rec.hitCount += 1
      item.rec.lastHitAt = now
      hits.push({ ...item.rec })
      lines.push(line)
    }

    // Hit stats update in-memory and persist lazily on next state mutation (avoids read-path disk write storm).
    const scopeLabel = [...allowedScopes].join(',')
    const fencedText =
      lines.length > 0
        ? `<memory-context scope="${scopeLabel}" note="Historical reference only; live workspace code and user input take precedence.">\n${lines.join('\n')}\n</memory-context>`
        : ''

    return { hits, fencedText, totalTokens: lines.length > 0 ? usedTokens : 0 }
  }

  renderCoreContext(scope: string, maxTokens = 500): string {
    const candidates = [...this.records.values()]
      .filter(r => r.scope === scope && r.status === 'active' && r.type === 'semantic')
      .sort((a, b) => trustBoost(b.trustLevel) - trustBoost(a.trustLevel) || b.updatedAt - a.updatedAt)

    const lines: string[] = []
    let used = 24
    for (const rec of candidates) {
      const line = `- [${rec.trustLevel}] ${rec.key}: ${rec.content}`
      const cost = estimateTokens(line)
      if (used + cost > maxTokens) break
      used += cost
      lines.push(line)
    }
    if (lines.length === 0) return ''
    return `<memory-context scope="${scope}" core="true" note="Historical reference only; live workspace facts take precedence.">\n${lines.join('\n')}\n</memory-context>`
  }

  consolidate(now = Date.now()): { expired: string[]; remainingActive: number } {
    const expired: string[] = []
    let remainingActive = 0

    for (const rec of this.records.values()) {
      if (rec.status !== 'active') continue
      if (rec.ttlDays !== null && rec.trustLevel !== 'human_confirmed') {
        const lastTouched = Math.max(rec.lastVerifiedAt, rec.lastHitAt)
        const ageDays = (now - lastTouched) / DAY_MS
        if (ageDays > rec.ttlDays) {
          rec.status = 'superseded'
          rec.updatedAt = now
          expired.push(rec.id)
          continue
        }
      }
      remainingActive += 1
    }

    if (expired.length > 0) {
      this.persist()
      this.audit?.append('system', 'memory', `consolidated memory: expired ${expired.length} stale record(s)`, {
        expired,
      })
    }
    return { expired, remainingActive }
  }

  pinAsHuman(id: string): MemoryRecord {
    const rec = this.records.get(id)
    if (!rec) throw new Error(`memory "${id}" not found`)
    rec.trustLevel = 'human_confirmed'
    rec.status = 'active'
    rec.quarantineReason = null
    rec.lastVerifiedAt = Date.now()
    rec.updatedAt = Date.now()
    this.persist()
    this.audit?.append('human', 'memory', `human pinned memory "${rec.key}" (${id})`, { id })
    return { ...rec }
  }

  promoteQuarantined(id: string, actor: AuditActor = 'human'): MemoryRecord {
    const rec = this.records.get(id)
    if (!rec) throw new Error(`memory "${id}" not found`)
    if (rec.status !== 'quarantined') return { ...rec }

    const existing = this.findActiveByKey(rec.scope, rec.key)
    const now = Date.now()
    if (existing && existing.id !== rec.id) {
      existing.status = 'superseded'
      existing.supersededBy = rec.id
      existing.updatedAt = now
    }
    rec.status = 'active'
    rec.quarantineReason = null
    rec.conflictWith = null
    rec.lastVerifiedAt = now
    rec.updatedAt = now
    this.persist()
    this.audit?.append(actor, 'memory', `promoted quarantined memory "${rec.key}" (${id})`, { id })
    return { ...rec }
  }

  revoke(id: string, reason: string, actor: AuditActor = 'human'): MemoryRecord {
    const rec = this.records.get(id)
    if (!rec) throw new Error(`memory "${id}" not found`)
    rec.status = 'revoked'
    rec.updatedAt = Date.now()
    this.persist()
    this.audit?.append(actor, 'memory', `revoked memory "${rec.key}" (${id}): ${reason}`, { id, reason })
    return { ...rec }
  }

  getById(id: string): MemoryRecord | undefined {
    const rec = this.records.get(id)
    return rec ? { ...rec } : undefined
  }

  getStats(): { active: number; quarantined: number; superseded: number; revoked: number } {
    let active = 0
    let quarantined = 0
    let superseded = 0
    let revoked = 0
    for (const rec of this.records.values()) {
      if (rec.status === 'active') active += 1
      else if (rec.status === 'quarantined') quarantined += 1
      else if (rec.status === 'superseded') superseded += 1
      else if (rec.status === 'revoked') revoked += 1
    }
    return { active, quarantined, superseded, revoked }
  }
}
