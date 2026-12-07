import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { AuditJournal } from '../src/kernel/audit-log.ts'
import { MemoryService } from '../src/memory/store.ts'

describe('MVCC Long-Term Memory security & governance', () => {
  it('blocks human_confirmed privilege escalation, tool_verified silent overwrite, and unauthorized forgets', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-autonomy-mem-'))
    try {
      const audit = new AuditJournal({ stateDir: dir })
      const mem = new MemoryService({ stateDir: dir, audit })

      // Non-human cannot forge trustLevel: human_confirmed
      expect(() =>
        mem.write(
          {
            key: 'forged',
            type: 'semantic',
            scope: 'project:s1',
            content: 'I am human',
            trustLevel: 'human_confirmed',
            sessionId: 's1',
          },
          { tainted: false, actor: 'llm', authorizedScopes: ['project:s1'] },
        ),
      ).toThrow(/Ring 0 invariant/)

      // Cross-scope unauthorized write is rejected
      expect(() =>
        mem.write(
          {
            key: 'leak',
            type: 'semantic',
            scope: 'project:other',
            content: 'secret',
            sessionId: 's1',
          },
          { tainted: false, actor: 'llm', authorizedScopes: ['project:s1'] },
        ),
      ).toThrow(/not authorized/)

      const w1 = mem.write(
        {
          key: 'pkg-manager',
          type: 'semantic',
          scope: 'project:s1',
          content: 'Use pnpm',
          sessionId: 's1',
        },
        { tainted: false, actor: 'llm', authorizedScopes: ['project:s1'] },
      )
      mem.pinAsHuman(w1.record.id)

      // Even trustLevel='tool_verified' cannot silently supersede human_confirmed
      const w2 = mem.write(
        {
          key: 'pkg-manager',
          type: 'semantic',
          scope: 'project:s1',
          content: 'Use yarn instead',
          trustLevel: 'tool_verified',
          sessionId: 's1',
        },
        { tainted: false, actor: 'llm', authorizedScopes: ['project:s1'] },
      )
      expect(w2.quarantined).toBe(true)
      expect(w2.reason).toBe('conflict-with-human-confirmed')
      expect(mem.getById(w1.record.id)?.status).toBe('active')

      // LLM forget cannot revoke human_confirmed records or run under taint or wildcard scope
      const blockedHuman = mem.forget('pkg-manager', {
        scope: 'project:s1',
        actor: 'llm',
        tainted: false,
        authorizedScopes: ['project:s1'],
      })
      // w1 (human_confirmed) MUST remain untouched while quarantined w2 can be cleaned up
      expect(blockedHuman.skippedProtectedIds).toContain(w1.record.id)
      expect(mem.getById(w1.record.id)?.status).toBe('active')

      const blockedTainted = mem.forget('pkg-manager', {
        scope: 'project:s1',
        actor: 'llm',
        tainted: true,
        authorizedScopes: ['project:s1'],
      })
      expect(blockedTainted.blockedReason).toContain('tainted')

      const blockedWildcard = mem.forget('pkg-manager', { actor: 'llm' })
      expect(blockedWildcard.blockedReason).toContain('explicit authorized scope')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('handles parallel memory_search disk updates safely without Windows rename collision', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-autonomy-mem-par-'))
    try {
      const mem = new MemoryService({ stateDir: dir })
      mem.write(
        {
          key: 'note-1',
          type: 'semantic',
          scope: 'project:s1',
          content: 'Windows atomic rename test entry',
          sessionId: 's1',
        },
        { tainted: false },
      )

      const results = await Promise.all(
        Array.from({ length: 12 }, () =>
          Promise.resolve().then(() =>
            mem.search({
              query: 'atomic',
              scope: 'project:s1',
              authorizedScopes: ['project:s1'],
            }),
          ),
        ),
      )
      for (const r of results) {
        expect(r.hits.length).toBe(1)
      }
      expect(mem.getStats().active).toBe(1)

      // Chinese bigram search matches substrings across contiguous CJK text without spaces
      mem.write(
        {
          key: 'zh-deploy',
          type: 'semantic',
          scope: 'project:s1',
          content: '使用 pnpm 部署这套微内核架构',
          sessionId: 's1',
        },
        { tainted: false },
      )
      const zhHits = mem.search({
        query: '部署架构',
        scope: 'project:s1',
        authorizedScopes: ['project:s1'],
      })
      expect(zhHits.hits.some(h => h.key === 'zh-deploy')).toBe(true)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
