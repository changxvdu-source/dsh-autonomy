import { PolicyEngine, parseShellCommand } from './policy-engine.ts'
import type { ToolExec } from './types.ts'

export { PolicyEngine, parseShellCommand }

export interface ToolGuardOptions {
  stateDir?: string
  isKillSwitchActive: () => boolean
  onDenied?: (toolName: string, reason: string) => void
  policyEngine?: PolicyEngine
}

/**
 * 95% Optimistic Autonomy / 5% Minimal Ring 0 I/O Guard.
 * Backed by Progent-style declarative PolicyEngine + Shell AST parser.
 */
export function evaluateToolGuard(exec: Readonly<ToolExec>, options: ToolGuardOptions): string | undefined {
  const engine =
    options.policyEngine ??
    new PolicyEngine({
      stateDir: options.stateDir,
      isKillSwitchActive: options.isKillSwitchActive,
      onDenied: (toolName, reason) => options.onDenied?.(toolName, reason),
    })
  return engine.evaluate(exec)
}
