import type { HarnessParams } from '../kernel/types.ts'
import type { FrictionSignal } from './telemetry.ts'

export const DEFAULT_HARNESS_PARAMS: HarnessParams = {
  toolFoldThresholdChars: 4096,
  watermarkSoft: 0.60,
  watermarkMedium: 0.75,
  memoryCoreBudget: 500,
  maxSearchTokens: 1500,
  maxVerifyRetries: 3,
}

export const HARNESS_PARAM_BOUNDS: Record<keyof HarnessParams, { min: number; max: number }> = {
  toolFoldThresholdChars: { min: 1024, max: 32768 },
  watermarkSoft: { min: 0.45, max: 0.72 },
  watermarkMedium: { min: 0.65, max: 0.85 },
  memoryCoreBudget: { min: 200, max: 1500 },
  maxSearchTokens: { min: 400, max: 3500 },
  maxVerifyRetries: { min: 1, max: 5 },
}

export function validateHarnessParamsPatch(
  current: HarnessParams,
  patch: Partial<HarnessParams>,
): { ok: true; next: HarnessParams } | { ok: false; errors: string[] } {
  const next: HarnessParams = { ...current }
  const errors: string[] = []

  for (const key of Object.keys(HARNESS_PARAM_BOUNDS) as Array<keyof HarnessParams>) {
    const val = patch[key]
    if (val === undefined) continue
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      errors.push(`${key} must be a finite number`)
      continue
    }
    const bounds = HARNESS_PARAM_BOUNDS[key]
    if (val < bounds.min || val > bounds.max) {
      errors.push(`Ring 0 safety bound: ${key}=${val} out of allowed [${bounds.min}, ${bounds.max}]`)
      continue
    }
    next[key] =
      key === 'toolFoldThresholdChars' || key === 'memoryCoreBudget' || key === 'maxSearchTokens' || key === 'maxVerifyRetries'
        ? Math.round(val)
        : Math.round(val * 1000) / 1000
  }

  if (next.watermarkMedium <= next.watermarkSoft + 0.05) {
    errors.push(
      `watermarkMedium (${next.watermarkMedium}) must be at least 0.05 above watermarkSoft (${next.watermarkSoft})`,
    )
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }
  return { ok: true, next }
}

/**
 * Organ #3: Metacognitive Reflection Hint.
 * Silent when healthy (returns null); emits an actionable 1-line nudge ONLY when friction pain or a rollback occurred.
 */
export function buildReflectionHint(params: {
  frictionSignals: readonly FrictionSignal[]
  lastRollbackReason?: string | null
  lastDistilledReflex?: string | null
}): string | null {
  const highSignal = params.frictionSignals.find(s => s.severity === 'high') ?? params.frictionSignals[0]
  if (params.lastRollbackReason) {
    return `Previous candidate rolled back (${params.lastRollbackReason}); inspect cause and refine before retrying.`
  }
  if (highSignal) {
    return `Friction detected [${highSignal.kind} on ${highSignal.subject}]: consider ${highSignal.suggestedAction}.`
  }
  if (params.lastDistilledReflex) {
    return `New error reflex distilled ("${params.lastDistilledReflex}"); promote to evolve_skill if cross-session useful.`
  }
  return null
}
