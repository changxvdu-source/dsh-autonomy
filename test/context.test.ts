import { describe, it, expect } from 'vitest'
import {
  CONSTITUTIONAL_SECTION_NAME,
  ContextGovernor,
  createContextProjectionDef,
} from '../src/context/governor.ts'
import { AuditJournal } from '../src/kernel/audit-log.ts'

describe('Context Governor virtual memory (DSH contract fidelity)', () => {
  it('preserves state reference on non-surface events and measures only real ContentBlock text', () => {
    const def = createContextProjectionDef(2000)
    const init = def.init()

    // Non-surface event returns exact same reference
    const sameRef = def.apply(init, { seq: 1, type: 'request/header', data: { tools: 'x'.repeat(20000) } })
    expect(sameRef).toBe(init)

    // Real assistant/message with huge raw stream ignores stream noise and measures only message.content
    const withMsg = def.apply(init, {
      seq: 2,
      type: 'assistant/message',
      data: {
        turn: 1,
        step: 1,
        message: { role: 'assistant', content: [{ type: 'text', text: 'hello world' }] },
        stream: [{ kind: 'delta', text: 'x'.repeat(50000) }],
      },
    })
    expect(withMsg).not.toBe(init)
    expect(withMsg.zone2Tokens).toBeLessThan(20)
    expect(withMsg.watermark).toBe('normal')

    // Large user/message hits soft/medium/hard watermarks accurately
    const largeUser = def.apply(withMsg, {
      seq: 3,
      type: 'user/message',
      data: { id: 'u1', role: 'user', content: [{ type: 'text', text: 'a'.repeat(6500) }], source: { kind: 'human' } },
    })
    expect(largeUser.watermark).toBe('hard')
  })

  it('batches Zone 1 pins until Turn boundary to protect KV-Cache and enforces 10% cap', () => {
    const audit = new AuditJournal()
    const gov = new ContextGovernor({ maxTokens: 4096, audit })

    gov.stagePin('s1', 'goal', 'ship ring0 autonomy')
    expect(gov.getPins('s1')).toEqual({})

    const flushed = gov.flushTurnBoundary('s1')
    expect(flushed.applied).toBe(1)
    expect(gov.getPins('s1')).toEqual({ goal: 'ship ring0 autonomy' })

    gov.stagePin('s1', 'huge', 'a'.repeat(3000))
    const overflow = gov.flushTurnBoundary('s1')
    expect(overflow.applied).toBe(0)
    expect(overflow.rejected.length).toBe(1)
  })

  it('folds by callId and expands by either callId or linked seq', () => {
    const gov = new ContextGovernor({ toolFoldThresholdChars: 200 })
    const raw = 'HEAD_'.repeat(30) + 'MIDDLE_DATA_' + 'TAIL_'.repeat(60)
    const folded = gov.foldToolResultByCallId('s1', 'call-99', 'bash', raw, 60, 40)
    expect(folded.folded).toBe(true)
    expect(folded.text).toContain('callId="call-99"')

    expect(gov.linkSeqToCallId('s1', 42, 'call-99')).toBe(true)
    const byCallId = gov.expandEvent('s1', { callId: 'call-99', offset: 150, limitChars: 12 })
    expect(byCallId.found).toBe(true)
    expect(byCallId.slice).toBe('MIDDLE_DATA_')

    const bySeq = gov.expandEvent('s1', { seq: 42, offset: 150, limitChars: 12 })
    expect(bySeq.found).toBe(true)
    expect(bySeq.slice).toBe('MIDDLE_DATA_')
  })

  it('protects surface.nodes[0] head regardless of seq number and emits valid DSH UserMessage', () => {
    const audit = new AuditJournal()
    const gov = new ContextGovernor({ audit })
    const appended: Array<{ type: string; data: unknown; options: unknown }> = []

    // Realistic DSH surface nodes: seq 0-3 are turn/start, header, etc.; nodes[0] is system/message at seq 4!
    const session = {
      id: 's1',
      surface: { nodes: [4, 5, 7, 10, 12] },
      append(type: string, data: unknown, options?: unknown) {
        appended.push({ type, data, options })
      },
    }

    // Trying to compact only seq 1..4 touches nothing beyond protected head node[0] -> rejected
    const headOnly = gov.compactRange(session, 's1', { startSeq: 1, endSeq: 4, summary: 'bad' })
    expect(headOnly.ok).toBe(false)

    // Trying to compact 4..10 automatically excludes node[0]=4 and snaps to valid surface seqs [5, 7, 10]
    const ok = gov.compactRange(session, 's1', {
      startSeq: 4,
      endSeq: 10,
      summary: 'Implemented Ring 0.',
      rejectedPaths: ['direct vendor/cordis edits'],
    })
    expect(ok.ok).toBe(true)
    if (ok.ok) {
      expect(ok.startSeq).toBe(5)
      expect(ok.endSeq).toBe(10)
      expect(ok.sourceEventSeqs).toEqual([5, 7, 10])
    }
    expect(appended.length).toBe(1)
    expect(appended[0]?.type).toBe('user/message')
    const msg = appended[0]?.data as { id: string; role: string; content: Array<{ type: string; text: string }>; source: { kind: string } }
    expect(typeof msg.id).toBe('string')
    expect(msg.role).toBe('user')
    expect(msg.source.kind).toBe('dsh-autonomy/compaction')
    expect(msg.content[0]?.text).toContain('direct vendor/cordis edits')

    expect(gov.patchPrompt(CONSTITUTIONAL_SECTION_NAME, 'override').ok).toBe(false)
  })
})
