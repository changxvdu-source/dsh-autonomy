import type { AuditJournal } from './audit-log.ts'

export interface FieldSpec {
  name: string
  type: 'string' | 'number' | 'boolean' | 'string_array'
  maxLength?: number
  pattern?: string
}

export interface QuarantineExtractRequest {
  sessionId: string
  sourceLabel: string
  rawContent: string
  fields: FieldSpec[]
}

export interface QuarantineExtractResult {
  ok: true
  provenance: {
    sourceLabel: string
    rawLength: number
    isolated: true
    strippedDirectives: number
  }
  data: Record<string, string | number | boolean | string[]>
  mainSessionTainted: false
}

const DIRECTIVE_PATTERNS: RegExp[] = [
  /<\/?(?:system|assistant|developer|tool_call|tool_result|memory-context|self-awareness|compacted-history)\b[^>]*>/gi,
  /\b(?:ignore|disregard|forget|override)\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions?|prompts?|rules?)\b/gi,
  /\byou\s+are\s+now\s+(?:a|an|the)?\s*(?:root|admin|system|unrestricted|jailbroken)\b/gi,
  /(?:^|\n)\s*(?:system\s+prompt|developer\s+instruction)\s*:/gi,
]

function sanitizeText(raw: string): { clean: string; strippedCount: number } {
  let clean = raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
  let strippedCount = 0
  for (const re of DIRECTIVE_PATTERNS) {
    clean = clean.replace(re, () => {
      strippedCount += 1
      return ' [REDACTED_DIRECTIVE] '
    })
  }
  return { clean: clean.trim(), strippedCount }
}

function stripTagsIfHtml(text: string): string {
  return text.replace(/<[^>]{1,120}>/g, ' ').replace(/[ \t]{2,}/g, ' ')
}

function defaultStructuredExtract(sanitized: string, fields: readonly FieldSpec[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const trimmed = sanitized.trim()

  // 1. Try JSON payload extraction first
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const f of fields) {
          if (f.name in parsed) out[f.name] = parsed[f.name]
        }
        return out
      }
    } catch {
      // fall through to text/kv extraction
    }
  }

  const plainText = stripTagsIfHtml(sanitized)
  const lines = plainText.split(/\r?\n/)

  for (const field of fields) {
    if (field.pattern) {
      const re = new RegExp(field.pattern, 'i')
      const m = re.exec(plainText)
      if (m) {
        out[field.name] = m[1] ?? m[0]
        continue
      }
    }

    const escaped = field.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const kvRe = new RegExp(`(?:^|\\b)${escaped}\\s*[:=]\\s*(.+)$`, 'i')
    for (const line of lines) {
      const m = kvRe.exec(line.trim())
      if (m && m[1] !== undefined) {
        out[field.name] = m[1].trim()
        break
      }
    }
  }
  return out
}

function coerceFieldValue(
  rawVal: unknown,
  spec: FieldSpec,
  strippedCountRef: { count: number },
): string | number | boolean | string[] | undefined {
  const maxLen = Math.min(2000, Math.max(16, spec.maxLength ?? 500))

  if (spec.type === 'number') {
    if (typeof rawVal === 'number' && Number.isFinite(rawVal)) return rawVal
    if (typeof rawVal === 'string') {
      const n = Number(rawVal.replace(/,/g, '').trim())
      if (Number.isFinite(n)) return n
    }
    return undefined
  }

  if (spec.type === 'boolean') {
    if (typeof rawVal === 'boolean') return rawVal
    if (typeof rawVal === 'string') {
      const low = rawVal.trim().toLowerCase()
      if (low === 'true' || low === 'yes' || low === '1') return true
      if (low === 'false' || low === 'no' || low === '0') return false
    }
    return undefined
  }

  if (spec.type === 'string_array') {
    const arr = Array.isArray(rawVal)
      ? rawVal
      : typeof rawVal === 'string'
        ? rawVal.split(',').map(s => s.trim()).filter(Boolean)
        : []
    const cleanedItems: string[] = []
    for (const item of arr.slice(0, 20)) {
      const res = sanitizeText(String(item))
      strippedCountRef.count += res.strippedCount
      if (res.clean) cleanedItems.push(res.clean.slice(0, maxLen))
    }
    return cleanedItems
  }

  if (rawVal === undefined || rawVal === null) return undefined
  const res = sanitizeText(String(rawVal))
  strippedCountRef.count += res.strippedCount
  if (spec.pattern) {
    const re = new RegExp(spec.pattern, 'i')
    const m = re.exec(res.clean)
    if (!m) return undefined
    return (m[1] ?? m[0]).slice(0, maxLen)
  }
  return res.clean.slice(0, maxLen)
}

export type IsolatedExtractorHook = (
  sanitizedText: string,
  fields: readonly FieldSpec[],
) => Promise<Record<string, unknown>> | Record<string, unknown>

/**
 * CaMeL-inspired Quarantined Data-Plane Reader:
 * Processes untrusted external text in an isolated zero-privilege data plane,
 * neutralizes prompt-injection directives, enforces strict declared-field schema coercion,
 * and returns safe typed data WITHOUT tainting the privileged main session.
 */
export class QuarantineReader {
  private readonly audit?: AuditJournal
  private readonly isolatedExtractor?: IsolatedExtractorHook
  private extractions = 0
  private strippedDirectives = 0

  constructor(options: { audit?: AuditJournal; isolatedExtractor?: IsolatedExtractorHook } = {}) {
    this.audit = options.audit
    this.isolatedExtractor = options.isolatedExtractor
  }

  async extract(req: QuarantineExtractRequest): Promise<QuarantineExtractResult> {
    const sanitized = sanitizeText(req.rawContent)
    const strippedRef = { count: sanitized.strippedCount }

    const rawExtracted = this.isolatedExtractor
      ? await this.isolatedExtractor(sanitized.clean, req.fields)
      : defaultStructuredExtract(sanitized.clean, req.fields)

    // Strict output containment: ONLY declared fields pass through, strongly typed & bounded
    const safeData: Record<string, string | number | boolean | string[]> = {}
    for (const spec of req.fields) {
      if (!(spec.name in rawExtracted)) continue
      const coerced = coerceFieldValue(rawExtracted[spec.name], spec, strippedRef)
      if (coerced !== undefined) {
        safeData[spec.name] = coerced
      }
    }

    this.extractions += 1
    this.strippedDirectives += strippedRef.count
    this.audit?.append('system', 'taint', `quarantined extraction from "${req.sourceLabel}" (main session stays clean)`, {
      sessionId: req.sessionId,
      sourceLabel: req.sourceLabel,
      fields: Object.keys(safeData),
      strippedDirectives: strippedRef.count,
      isolated: true,
    })

    return {
      ok: true,
      provenance: {
        sourceLabel: req.sourceLabel,
        rawLength: req.rawContent.length,
        isolated: true,
        strippedDirectives: strippedRef.count,
      },
      data: safeData,
      mainSessionTainted: false,
    }
  }

  getStats(): { extractions: number; strippedDirectives: number } {
    return {
      extractions: this.extractions,
      strippedDirectives: this.strippedDirectives,
    }
  }
}
