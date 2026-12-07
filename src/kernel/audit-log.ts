import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { AuditActor, AuditCategory, AuditEntry } from './types.ts'

export const GENESIS_HASH = '0'.repeat(64)

function canonicalPayload(payload: unknown): string {
  if (payload === undefined) return 'null'
  try {
    return JSON.stringify(payload) ?? 'null'
  } catch {
    return JSON.stringify(String(payload))
  }
}

function computeEntryHash(
  prevHash: string,
  seq: number,
  ts: number,
  actor: AuditActor,
  category: AuditCategory,
  summary: string,
  payloadJson: string,
): string {
  return createHash('sha256')
    .update(`${prevHash}|${seq}|${ts}|${actor}|${category}|${summary}|${payloadJson}`)
    .digest('hex')
}

export interface AuditJournalOptions {
  stateDir?: string
  maxInMemory?: number
}

/**
 * Ring 0 append-only hash-chained audit journal.
 * Verifies from GENESIS_HASH across the entire persisted log without silent truncation blindness.
 */
export class AuditJournal {
  private readonly entries: AuditEntry[] = []
  private readonly maxInMemory: number
  private readonly filePath: string | null
  private nextSeq = 1
  private headHash = GENESIS_HASH
  private chainValid = true
  private brokenAtSeq: number | undefined

  constructor(options: AuditJournalOptions = {}) {
    this.maxInMemory = Math.max(10, options.maxInMemory ?? 2000)
    this.filePath = options.stateDir ? join(options.stateDir, 'audit.jsonl') : null
    if (this.filePath) {
      mkdirSync(dirname(this.filePath), { recursive: true })
      if (existsSync(this.filePath)) {
        this.loadExisting(this.filePath)
      }
    }
  }

  private loadExisting(path: string): void {
    const raw = readFileSync(path, 'utf8')
    const lines = raw.split(/\r?\n/).filter(l => l.trim().length > 0)
    let expectedPrev = GENESIS_HASH
    let expectedSeq = 1

    for (const line of lines) {
      let parsed: AuditEntry
      try {
        parsed = JSON.parse(line) as AuditEntry
      } catch {
        this.chainValid = false
        this.brokenAtSeq ??= expectedSeq
        return
      }

      if (
        typeof parsed.seq !== 'number' ||
        parsed.seq !== expectedSeq ||
        parsed.prevHash !== expectedPrev ||
        typeof parsed.hash !== 'string'
      ) {
        this.chainValid = false
        this.brokenAtSeq ??= expectedSeq
      } else {
        const expectedHash = computeEntryHash(
          parsed.prevHash,
          parsed.seq,
          parsed.ts,
          parsed.actor,
          parsed.category,
          parsed.summary,
          canonicalPayload(parsed.payload),
        )
        if (parsed.hash !== expectedHash) {
          this.chainValid = false
          this.brokenAtSeq ??= parsed.seq
        }
      }

      this.pushBounded(parsed)
      expectedPrev = typeof parsed.hash === 'string' ? parsed.hash : expectedPrev
      expectedSeq = (typeof parsed.seq === 'number' ? parsed.seq : expectedSeq) + 1
      this.nextSeq = Math.max(this.nextSeq, expectedSeq)
      this.headHash = expectedPrev
    }
  }

  private pushBounded(entry: AuditEntry): void {
    this.entries.push(entry)
    if (this.entries.length > this.maxInMemory) {
      this.entries.splice(0, this.entries.length - this.maxInMemory)
    }
  }

  append(actor: AuditActor, category: AuditCategory, summary: string, payload: unknown = null): AuditEntry {
    const seq = this.nextSeq++
    const ts = Date.now()
    const prevHash = this.headHash
    const normalizedPayload = payload === undefined ? null : JSON.parse(canonicalPayload(payload))
    const hash = computeEntryHash(prevHash, seq, ts, actor, category, summary, canonicalPayload(normalizedPayload))
    const entry: AuditEntry = {
      seq,
      ts,
      actor,
      category,
      summary,
      payload: normalizedPayload,
      prevHash,
      hash,
    }
    this.headHash = hash
    this.pushBounded(entry)
    if (this.filePath) {
      appendFileSync(this.filePath, `${JSON.stringify(entry)}\n`, 'utf8')
    }
    return entry
  }

  list(limit = 50): AuditEntry[] {
    if (limit <= 0) return []
    return this.entries.slice(-limit).map(e => ({ ...e }))
  }

  isChainValid(): boolean {
    return this.chainValid
  }

  getStats(): { length: number; headHash: string } {
    return {
      length: this.nextSeq - 1,
      headHash: this.headHash,
    }
  }

  verifyChain(): { ok: boolean; checked: number; brokenAtSeq?: number } {
    if (this.filePath && existsSync(this.filePath)) {
      return this.verifyDiskFile(this.filePath)
    }
    return this.verifyMemoryWindow()
  }

  private verifyDiskFile(path: string): { ok: boolean; checked: number; brokenAtSeq?: number } {
    const raw = readFileSync(path, 'utf8')
    const lines = raw.split(/\r?\n/).filter(l => l.trim().length > 0)
    if (lines.length === 0) {
      if (this.nextSeq > 1) {
        this.chainValid = false
        this.brokenAtSeq = 1
        return { ok: false, checked: 0, brokenAtSeq: 1 }
      }
      this.chainValid = true
      return { ok: true, checked: 0 }
    }

    let expectedPrev = GENESIS_HASH
    let expectedSeq = 1
    let checked = 0

    for (const line of lines) {
      let entry: AuditEntry
      try {
        entry = JSON.parse(line) as AuditEntry
      } catch {
        this.chainValid = false
        this.brokenAtSeq = expectedSeq
        return { ok: false, checked, brokenAtSeq: expectedSeq }
      }
      checked += 1
      if (entry.seq !== expectedSeq || entry.prevHash !== expectedPrev) {
        this.chainValid = false
        this.brokenAtSeq = expectedSeq
        return { ok: false, checked, brokenAtSeq: expectedSeq }
      }
      const expectedHash = computeEntryHash(
        entry.prevHash,
        entry.seq,
        entry.ts,
        entry.actor,
        entry.category,
        entry.summary,
        canonicalPayload(entry.payload),
      )
      if (entry.hash !== expectedHash) {
        this.chainValid = false
        this.brokenAtSeq = entry.seq
        return { ok: false, checked, brokenAtSeq: entry.seq }
      }
      expectedPrev = entry.hash
      expectedSeq += 1
    }

    this.chainValid = true
    this.brokenAtSeq = undefined
    return { ok: true, checked }
  }

  private verifyMemoryWindow(): { ok: boolean; checked: number; brokenAtSeq?: number } {
    if (!this.chainValid) {
      return { ok: false, checked: this.entries.length, brokenAtSeq: this.brokenAtSeq }
    }
    const first = this.entries[0]
    if (!first) return { ok: true, checked: 0 }
    if (first.seq === 1 && first.prevHash !== GENESIS_HASH) {
      return { ok: false, checked: this.entries.length, brokenAtSeq: 1 }
    }
    let expectedPrev = first.prevHash
    let expectedSeq = first.seq
    for (const entry of this.entries) {
      if (entry.seq !== expectedSeq || entry.prevHash !== expectedPrev) {
        return { ok: false, checked: this.entries.length, brokenAtSeq: entry.seq }
      }
      const expectedHash = computeEntryHash(
        entry.prevHash,
        entry.seq,
        entry.ts,
        entry.actor,
        entry.category,
        entry.summary,
        canonicalPayload(entry.payload),
      )
      if (entry.hash !== expectedHash) {
        return { ok: false, checked: this.entries.length, brokenAtSeq: entry.seq }
      }
      expectedPrev = entry.hash
      expectedSeq += 1
    }
    return { ok: true, checked: this.entries.length }
  }
}
