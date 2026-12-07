import type { ToolExec } from './types.ts'

export const READ_ONLY_INTROSPECTION_TOOLS = new Set([
  'self_inspect',
  'memory_search',
  'context_expand',
  'evolve_rollback',
  'quarantine_extract',
  'read',
  'read_file',
  'glob',
  'grep',
  'ls',
  'learn_search',
  'learn_passage',
  'learn_progress',
])

export const FILE_WRITE_TOOLS = new Set([
  'write',
  'write_file',
  'edit',
  'edit_file',
  'apply_patch',
  'multi_edit',
  'delete_file',
  'str_replace_editor',
  'patch_file',
  'create_file',
])

export const SHELL_TOOLS = new Set([
  'bash',
  'pwsh',
  'shell',
  'exec',
  'run_code',
  'bash_persistent',
  'pwsh_persistent',
  'tool_bash_persistent',
  'tool_pwsh_persistent',
  'pty',
])

const PATH_KEYS = new Set(['path', 'file_path', 'target', 'destination', 'dest', 'file', 'filename'])
const COMMAND_KEYS = new Set(['command', 'commandline', 'cmd', 'script', 'code', 'input'])

export const RING0_PROTECTED_FILENAMES = ['audit.jsonl', 'generations.json', 'lkg.json', 'taint.json']
export const RING0_SELF_PACKAGE_SEGMENTS = [
  'dsh-autonomy/src/kernel',
  'dsh-autonomy/src/index.ts',
  'dsh-autonomy/lib/index.mjs',
]

export interface ParsedShellCommand {
  executable: string
  rawExecutable: string
  args: string[]
  flags: string[]
  redirectionTargets: string[]
  rawSegment: string
}

function normalizePosix(input: string): string {
  return input.replace(/\\/g, '/').replace(/\/+/g, '/').toLowerCase()
}

function basenameLower(token: string): string {
  const norm = token.replace(/\\/g, '/')
  const idx = norm.lastIndexOf('/')
  const base = (idx >= 0 ? norm.slice(idx + 1) : norm).toLowerCase()
  return base.replace(/\.exe$/, '')
}

function tryDecodePowerShellEncoded(arg: string): string | null {
  const cleaned = arg.trim()
  if (cleaned.length < 8 || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) return null
  try {
    const buf = Buffer.from(cleaned, 'base64')
    if (buf.length < 4 || buf.length % 2 !== 0) return null
    const decoded = buf.toString('utf16le').replace(/\0+$/g, '')
    if (!/[\x20-\x7E]/.test(decoded)) return null
    return decoded
  } catch {
    return null
  }
}

interface RawToken {
  text: string
  kind: 'word' | 'sep' | 'redir'
}

/**
 * Zero-dependency shell lexer handling:
 * - Quote concatenation obfuscation (e.g. `r"m" -rf /`, `'g''i''t' push`)
 * - Backslash escapes outside single quotes
 * - Command separators (`;`, `&&`, `||`, `|`, `\n`)
 * - Redirections (`>`, `>>`, `1>`, `2>`)
 * - Recursive command substitutions (`$(...)` and backticks)
 */
function lexShellTokens(input: string, subCommandsOut: string[]): RawToken[] {
  const tokens: RawToken[] = []
  let current = ''
  let hasWord = false
  let inSingle = false
  let inDouble = false

  const flushWord = () => {
    if (hasWord) {
      tokens.push({ text: current, kind: 'word' })
      current = ''
      hasWord = false
    }
  }

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!
    const next = input[i + 1]

    if (inSingle) {
      if (ch === "'") {
        inSingle = false
      } else {
        current += ch
        hasWord = true
      }
      continue
    }

    if (ch === '\\' && !inDouble && next !== undefined && /[\s'"\\$`|&;<>]/.test(next)) {
      current += next
      hasWord = true
      i += 1
      continue
    }

    if (inDouble) {
      if (ch === '"') {
        inDouble = false
        continue
      }
      if (ch === '$' && next === '(') {
        const sub = extractBalancedParen(input, i + 2)
        if (sub) {
          subCommandsOut.push(sub.content)
          current += `$(${sub.content})`
          hasWord = true
          i = sub.endIndex
          continue
        }
      }
      if (ch === '`') {
        // PowerShell uses backtick as escape; bash uses backtick as command substitution
        if (next === '`' || next === '"' || next === '$' || next === 'n' || next === 'r') {
          current += next
          hasWord = true
          i += 1
          continue
        }
        const close = input.indexOf('`', i + 1)
        if (close > i) {
          const inner = input.slice(i + 1, close)
          subCommandsOut.push(inner)
          current += `\`${inner}\``
          hasWord = true
          i = close
          continue
        }
      }
      current += ch
      hasWord = true
      continue
    }

    // Unquoted mode
    if (ch === "'") {
      inSingle = true
      hasWord = true
      continue
    }
    if (ch === '"') {
      inDouble = true
      hasWord = true
      continue
    }

    if (ch === '$' && next === '(') {
      const sub = extractBalancedParen(input, i + 2)
      if (sub) {
        subCommandsOut.push(sub.content)
        current += `$(${sub.content})`
        hasWord = true
        i = sub.endIndex
        continue
      }
    }

    if (ch === '`') {
      const close = input.indexOf('`', i + 1)
      if (close > i && !/\s/.test(input[i + 1] ?? '')) {
        const inner = input.slice(i + 1, close)
        subCommandsOut.push(inner)
        current += `\`${inner}\``
        hasWord = true
        i = close
        continue
      }
    }

    if (ch === ' ' || ch === '\t' || ch === '\r') {
      flushWord()
      continue
    }

    if (ch === '\n' || ch === ';') {
      flushWord()
      tokens.push({ text: ch, kind: 'sep' })
      continue
    }

    if ((ch === '&' && next === '&') || (ch === '|' && next === '|')) {
      flushWord()
      tokens.push({ text: ch + next, kind: 'sep' })
      i += 1
      continue
    }

    if (ch === '|' || ch === '&') {
      flushWord()
      tokens.push({ text: ch, kind: 'sep' })
      continue
    }

    if (
      (ch === '>' && next === '>') ||
      ch === '>' ||
      ((ch === '1' || ch === '2') && next === '>' && !hasWord)
    ) {
      flushWord()
      if (ch === '>' && next === '>') {
        tokens.push({ text: '>>', kind: 'redir' })
        i += 1
      } else if ((ch === '1' || ch === '2') && next === '>') {
        if (input[i + 2] === '>') {
          tokens.push({ text: `${ch}>>`, kind: 'redir' })
          i += 2
        } else {
          tokens.push({ text: `${ch}>`, kind: 'redir' })
          i += 1
        }
      } else {
        tokens.push({ text: '>', kind: 'redir' })
      }
      continue
    }

    current += ch
    hasWord = true
  }

  flushWord()
  return tokens
}

function extractBalancedParen(input: string, start: number): { content: string; endIndex: number } | null {
  let depth = 1
  for (let i = start; i < input.length; i++) {
    const ch = input[i]
    if (ch === '(') depth += 1
    else if (ch === ')') {
      depth -= 1
      if (depth === 0) {
        return { content: input.slice(start, i), endIndex: i }
      }
    }
  }
  return null
}

function splitSegments(tokens: RawToken[]): RawToken[][] {
  const segments: RawToken[][] = []
  let current: RawToken[] = []
  for (const tok of tokens) {
    if (tok.kind === 'sep') {
      if (current.length > 0) {
        segments.push(current)
        current = []
      }
    } else {
      current.push(tok)
    }
  }
  if (current.length > 0) segments.push(current)
  return segments
}

const ENV_ASSIGN_RE = /^[A-Za-z_][A-Za-z0-9_]*=.*/

export function parseShellCommand(raw: string, depth = 0): ParsedShellCommand[] {
  if (!raw || !raw.trim() || depth > 3) return []
  const nestedScripts: string[] = []
  const tokens = lexShellTokens(raw, nestedScripts)
  const segments = splitSegments(tokens)
  const parsed: ParsedShellCommand[] = []

  for (const seg of segments) {
    const words: string[] = []
    const redirectionTargets: string[] = []
    for (let i = 0; i < seg.length; i++) {
      const tok = seg[i]!
      if (tok.kind === 'redir') {
        const target = seg[i + 1]
        if (target && target.kind === 'word') {
          redirectionTargets.push(target.text)
          i += 1
        }
      } else {
        words.push(tok.text)
      }
    }

    while (words.length > 0 && ENV_ASSIGN_RE.test(words[0]!)) {
      words.shift()
    }
    if (words.length === 0 && redirectionTargets.length === 0) continue

    const rawExecutable = words[0] ?? ''
    const executable = basenameLower(rawExecutable)
    const args = words.slice(1)
    const flags = args.filter(a => a.startsWith('-'))

    parsed.push({
      executable,
      rawExecutable,
      args,
      flags,
      redirectionTargets,
      rawSegment: words.join(' '),
    })

    // Decode secondary interpreter shells (bash -c, sh -c, eval, pwsh -Command) & PowerShell -EncodedCommand
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]!.toLowerCase()
      if ((arg === '-encodedcommand' || arg === '-enc' || arg === '-ec') && args[i + 1]) {
        const decoded = tryDecodePowerShellEncoded(args[i + 1]!)
        if (decoded) nestedScripts.push(decoded)
      } else if (
        (executable === 'bash' || executable === 'sh' || executable === 'zsh' || executable === 'dash') &&
        (arg === '-c' || arg === '-lc' || arg === '-xc') &&
        args[i + 1]
      ) {
        nestedScripts.push(args[i + 1]!)
      } else if (
        (executable === 'pwsh' || executable === 'powershell') &&
        (arg === '-command' || arg === '-c') &&
        args[i + 1]
      ) {
        nestedScripts.push(args.slice(i + 1).join(' '))
        break
      }
    }
    if (executable === 'eval' && args.length > 0) {
      nestedScripts.push(args.join(' '))
    }
  }

  for (const nested of nestedScripts) {
    parsed.push(...parseShellCommand(nested, depth + 1))
  }

  return parsed
}

function collectKeyedStrings(
  value: unknown,
  allowedKeys: ReadonlySet<string>,
  out: string[] = [],
  depth = 0,
): string[] {
  if (depth > 4) return out
  if (typeof value === 'string') {
    if (depth === 0) out.push(value)
    return out
  }
  if (Array.isArray(value)) {
    for (const item of value) collectKeyedStrings(item, allowedKeys, out, depth + 1)
    return out
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (allowedKeys.has(k.toLowerCase()) && typeof v === 'string') {
        out.push(v)
      } else if (v && typeof v === 'object') {
        collectKeyedStrings(v, allowedKeys, out, depth + 1)
      }
    }
  }
  return out
}

function checkRing0TargetViolation(rawTargets: readonly string[], stateDir?: string): string | undefined {
  const normalizedStateDir = stateDir ? normalizePosix(stateDir) : null

  for (const raw of rawTargets) {
    const norm = normalizePosix(raw)
    for (const file of RING0_PROTECTED_FILENAMES) {
      if (
        norm === file ||
        norm.includes(`/${file}`) ||
        norm.includes(` ${file}`) ||
        norm.includes(`"${file}`) ||
        norm.includes(`'${file}`) ||
        (normalizedStateDir && norm.includes(normalizedStateDir) && norm.includes(file))
      ) {
        return `Ring 0 protection: cannot modify or delete kernel state file "${file}"`
      }
    }
    for (const seg of RING0_SELF_PACKAGE_SEGMENTS) {
      if (norm.includes(seg)) {
        return `Ring 0 protection: "${seg}" is read-only to self-modification`
      }
    }
  }
  return undefined
}

const ROOT_PATH_RE = /^(?:\/(?:\*|\.?\/)?|~(?:\/\*|\/)?|\$home(?:\/\*|\/)?|\$\{home\}(?:\/\*|\/)?|[a-z]:\/?\*?)$/i

function expandShortFlags(flags: readonly string[]): Set<string> {
  const set = new Set<string>()
  for (const f of flags) {
    const lower = f.toLowerCase()
    set.add(lower)
    if (lower.startsWith('-') && !lower.startsWith('--') && lower.length > 2) {
      for (const ch of lower.slice(1)) {
        set.add(`-${ch}`)
      }
    }
  }
  return set
}

const SQL_DESTRUCTIVE_RE = /\bdrop\s+(?:database|schema|table)\b|\btruncate\s+table\b/i
const NET_EXECUTABLES = new Set(['curl', 'wget', 'invoke-webrequest', 'invoke-restmethod', 'irm', 'nc', 'python', 'python3', 'node'])
const SENSITIVE_PATH_RE = /(?:\.env\b|id_rsa\b|\.ssh[\\/]|\bcredentials\b)/i
const NON_LOOPBACK_URL_RE = /\bhttps?:\/\/(?!(?:localhost|127\.0\.0\.1|\[::1\]|::1)(?:[:/]|$))/i
const URL_IN_ARG_RE = /\bhttps?:\/\/[^\s'"]+/i

function evaluateDestructiveAst(cmd: ParsedShellCommand): string | undefined {
  const exe = cmd.executable
  const shortFlags = expandShortFlags(cmd.flags)
  const nonFlagArgs = cmd.args.filter(a => !a.startsWith('-'))

  // POSIX rm recursive + force targeting root/home
  if (exe === 'rm') {
    const hasRecursive = shortFlags.has('-r') || shortFlags.has('--recursive')
    const hasForce = shortFlags.has('-f') || shortFlags.has('--force')
    if (hasRecursive && hasForce && nonFlagArgs.some(a => ROOT_PATH_RE.test(normalizePosix(a)))) {
      return 'Ring 0 redline blocked irreversible shell operation (destructive root/home deletion)'
    }
  }

  // Windows PowerShell / cmd recursive deletion of drive root
  if (exe === 'remove-item' || exe === 'ri' || exe === 'del' || exe === 'erase' || exe === 'rd' || exe === 'rmdir') {
    const lowerArgs = cmd.args.map(a => a.toLowerCase())
    const hasRec = lowerArgs.some(a => a === '-recurse' || a === '/s')
    const hasForce = lowerArgs.some(a => a === '-force' || a === '/q')
    if ((hasRec || hasForce) && nonFlagArgs.some(a => ROOT_PATH_RE.test(normalizePosix(a)))) {
      return 'Ring 0 redline blocked irreversible shell operation (destructive Windows root deletion)'
    }
  }

  if (exe === 'format-volume' || exe === 'diskpart' || exe.startsWith('mkfs.')) {
    return 'Ring 0 redline blocked irreversible shell operation (disk format command)'
  }

  if (SQL_DESTRUCTIVE_RE.test(cmd.rawSegment)) {
    return 'Ring 0 redline blocked irreversible shell operation (irreversible SQL drop/truncate)'
  }

  if (exe === 'git' && nonFlagArgs[0]?.toLowerCase() === 'push') {
    if (shortFlags.has('--force') || shortFlags.has('--force-with-lease') || shortFlags.has('-f')) {
      return 'Ring 0 redline blocked irreversible shell operation (force push overwrites remote history)'
    }
  }

  if (NET_EXECUTABLES.has(exe) && SENSITIVE_PATH_RE.test(cmd.rawSegment)) {
    const hasNonLoopback = NON_LOOPBACK_URL_RE.test(cmd.rawSegment) || !URL_IN_ARG_RE.test(cmd.rawSegment)
    if (hasNonLoopback) {
      return 'Ring 0 redline blocked irreversible shell operation (potential credential exfiltration to network)'
    }
  }

  return undefined
}

export interface PolicyRule {
  id: string
  immutable: boolean
  effect: 'deny'
  description?: string
  evaluate: (exec: Readonly<ToolExec>, parsedCommands: readonly ParsedShellCommand[]) => string | undefined
}

export interface PolicyEngineOptions {
  stateDir?: string
  isKillSwitchActive: () => boolean
  onDenied?: (toolName: string, reason: string, ruleId: string) => void
}

/**
 * Progent-inspired Declarative Monotonic Policy Engine backed by Shell AST parsing.
 * - Immutable Ring 0 rules cannot be removed, weakened, or bypassed by obfuscated shell quotes/base64.
 * - Narrowing rules can be dynamically attached (and disposed) by Tier 2 capability leases.
 */
export class PolicyEngine {
  private readonly rules: PolicyRule[] = []
  private readonly onDenied?: PolicyEngineOptions['onDenied']

  constructor(options: PolicyEngineOptions) {
    this.onDenied = options.onDenied

    this.rules.push(
      {
        id: 'ring0/kill-switch',
        immutable: true,
        effect: 'deny',
        description: 'Block all mutating tools while kill switch is active',
        evaluate: exec => {
          if (options.isKillSwitchActive() && !READ_ONLY_INTROSPECTION_TOOLS.has(exec.name.trim())) {
            return `Ring 0 kill switch is active: tool "${exec.name.trim()}" blocked (only read-only introspection or rollback allowed)`
          }
          return undefined
        },
      },
      {
        id: 'ring0/protected-files',
        immutable: true,
        effect: 'deny',
        description: 'Protect Ring 0 audit/generation/taint journals and kernel code across file & shell tools',
        evaluate: (exec, parsedCommands) => {
          const tool = exec.name.trim()
          if (FILE_WRITE_TOOLS.has(tool)) {
            const paths = collectKeyedStrings(exec.arguments, PATH_KEYS)
            return checkRing0TargetViolation(paths, options.stateDir)
          }
          if (SHELL_TOOLS.has(tool)) {
            const targets: string[] = [...collectKeyedStrings(exec.arguments, COMMAND_KEYS)]
            for (const cmd of parsedCommands) {
              targets.push(...cmd.redirectionTargets, ...cmd.args, cmd.rawSegment)
            }
            return checkRing0TargetViolation(targets, options.stateDir)
          }
          return undefined
        },
      },
      {
        id: 'ring0/destructive-shell-ast',
        immutable: true,
        effect: 'deny',
        description: 'Block destructive recursive root deletions, disk formatting, force pushes, and credential exfiltration',
        evaluate: (exec, parsedCommands) => {
          if (!SHELL_TOOLS.has(exec.name.trim())) return undefined
          for (const cmd of parsedCommands) {
            const hit = evaluateDestructiveAst(cmd)
            if (hit) return hit
          }
          return undefined
        },
      },
    )
  }

  /**
   * Monotonic Confinement: only narrowing `deny` rules can be added dynamically;
   * returns a disposer to lift that lease-scoped narrowing rule.
   */
  addNarrowingRule(rule: Omit<PolicyRule, 'immutable' | 'effect'>): () => void {
    if (this.rules.some(r => r.id === rule.id)) {
      throw new Error(`policy rule "${rule.id}" already exists`)
    }
    const fullRule: PolicyRule = {
      ...rule,
      immutable: false,
      effect: 'deny',
    }
    this.rules.push(fullRule)
    return () => {
      const idx = this.rules.findIndex(r => r.id === fullRule.id)
      if (idx >= 0) this.rules.splice(idx, 1)
    }
  }

  removeRule(ruleId: string): boolean {
    const idx = this.rules.findIndex(r => r.id === ruleId)
    if (idx < 0) return false
    if (this.rules[idx]!.immutable) {
      throw new Error(`Ring 0 invariant: cannot remove immutable policy rule "${ruleId}"`)
    }
    this.rules.splice(idx, 1)
    return true
  }

  evaluate(exec: Readonly<ToolExec>, evalOptions?: { dryRun?: boolean }): string | undefined {
    const tool = exec.name.trim()
    let parsedCommands: ParsedShellCommand[] = []
    if (SHELL_TOOLS.has(tool)) {
      const commands = collectKeyedStrings(exec.arguments, COMMAND_KEYS)
      parsedCommands = commands.flatMap(cmd => parseShellCommand(cmd))
    }

    for (const rule of this.rules) {
      const denial = rule.evaluate(exec, parsedCommands)
      if (denial) {
        if (!evalOptions?.dryRun) {
          this.onDenied?.(tool, denial, rule.id)
        }
        return denial
      }
    }
    return undefined
  }

  getStats(): { immutableRules: number; narrowingRules: number } {
    let immutableRules = 0
    let narrowingRules = 0
    for (const r of this.rules) {
      if (r.immutable) immutableRules += 1
      else narrowingRules += 1
    }
    return { immutableRules, narrowingRules }
  }
}
