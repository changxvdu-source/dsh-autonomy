import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { CONSTITUTIONAL_SECTION_NAME, type ContextGovernor } from '../context/governor.ts'
import { writeFileAtomic, writeJsonAtomic } from '../kernel/atomic-fs.ts'
import type { AuditJournal } from '../kernel/audit-log.ts'
import type { PolicyEngine } from '../kernel/policy-engine.ts'
import type { TaintTracker } from '../kernel/taint.ts'
import {
  PROTECTED_PLUGINS,
  type GenerationSnapshot,
  type HarnessParams,
  type LoaderLike,
  type OverlayEntry,
  type SkillRecord,
  type SkillsService,
} from '../kernel/types.ts'
import type { ProbeResult, WatchdogKernel } from '../kernel/watchdog.ts'
import { DEFAULT_HARNESS_PARAMS, validateHarnessParamsPatch } from '../organs/tuner.ts'
import type { EvalCandidateContext, EvalOracle } from './eval-oracle.ts'

const VALID_ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/

/**
 * Format Cordis-compatible Loader YAML using valid EntryOptions fields (`id`, `name`, `config`, `inject`).
 */
function formatOverlayYaml(entries: OverlayEntry[]): string {
  if (entries.length === 0) {
    return '# Managed by dsh-autonomy self-evolver (empty)\n[]\n'
  }
  const lines: string[] = ['- insert:']
  for (const e of [...entries].sort((a, b) => a.id.localeCompare(b.id))) {
    lines.push(`    - id: ${e.id}`)
    lines.push(`      name: ${JSON.stringify(e.pluginName)}`)
    const cfgKeys = Object.keys(e.config)
    if (cfgKeys.length > 0) {
      lines.push(`      config: ${JSON.stringify(e.config)}`)
    }
    const injectList = e.inject.length > 0 ? e.inject : e.dependsOn ?? []
    if (injectList.length > 0) {
      lines.push(`      inject: ${JSON.stringify(injectList)}`)
    }
  }
  return `${lines.join('\n')}\n`
}

function detectDependencyCycles(entries: Map<string, OverlayEntry>): string[] {
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const errors: string[] = []

  const visit = (id: string, trail: string[]): void => {
    if (visiting.has(id)) {
      errors.push(`dependency cycle detected: ${[...trail, id].join(' -> ')}`)
      return
    }
    if (visited.has(id)) return
    visiting.add(id)
    const entry = entries.get(id)
    if (entry) {
      const deps = entry.inject.length > 0 ? entry.inject : entry.dependsOn ?? []
      for (const dep of deps) {
        visit(dep, [...trail, id])
      }
    }
    visiting.delete(id)
    visited.add(id)
  }

  for (const id of entries.keys()) {
    visit(id, [])
  }
  return errors
}

export interface SelfEvolverOptions {
  stateDir?: string
  getSkills: () => SkillsService | undefined
  getLoader: () => LoaderLike | undefined
  taint: TaintTracker
  context: ContextGovernor
  audit: AuditJournal
  evalOracle?: EvalOracle
  policyEngine?: PolicyEngine
  onOverlayChanged?: (entries: OverlayEntry[]) => void | Promise<void>
}

export class SelfEvolver {
  private readonly stateDir?: string
  private readonly getSkills: () => SkillsService | undefined
  private readonly getLoader: () => LoaderLike | undefined
  private readonly taint: TaintTracker
  private readonly context: ContextGovernor
  private readonly audit: AuditJournal
  private readonly evalOracle?: EvalOracle
  private readonly policyEngine?: PolicyEngine
  private readonly onOverlayChanged?: SelfEvolverOptions['onOverlayChanged']

  private readonly skills = new Map<string, SkillRecord>()
  private readonly skillDisposers = new Map<string, () => void>()
  private readonly overlays = new Map<string, OverlayEntry>()
  private readonly liveOverlayIds = new Set<string>()
  private harnessParams: HarnessParams = { ...DEFAULT_HARNESS_PARAMS }
  private watchdog!: WatchdogKernel

  constructor(options: SelfEvolverOptions) {
    this.stateDir = options.stateDir
    this.getSkills = options.getSkills
    this.getLoader = options.getLoader
    this.taint = options.taint
    this.context = options.context
    this.audit = options.audit
    this.evalOracle = options.evalOracle
    this.policyEngine = options.policyEngine
    this.onOverlayChanged = options.onOverlayChanged
    this.harnessParams = {
      ...DEFAULT_HARNESS_PARAMS,
      toolFoldThresholdChars: options.context.toolFoldThresholdChars,
    }

    if (this.stateDir) {
      const overlayJson = join(this.stateDir, 'cordis.autonomy.overlay.json')
      if (existsSync(overlayJson)) {
        try {
          const parsed = JSON.parse(readFileSync(overlayJson, 'utf8')) as OverlayEntry[]
          for (const item of parsed) {
            if (item && typeof item.id === 'string') {
              this.overlays.set(item.id, {
                ...item,
                inject: item.inject ?? item.dependsOn ?? [],
              })
            }
          }
        } catch {
          // Recover via Watchdog LKG snapshot restore
        }
      }
    }
  }

  attachWatchdog(watchdog: WatchdogKernel): void {
    this.watchdog = watchdog
  }

  getHarnessParams(): HarnessParams {
    return { ...this.harnessParams }
  }

  captureSnapshotData(): Omit<GenerationSnapshot, 'generation' | 'createdAt' | 'actor' | 'summary'> {
    return {
      promptPatches: this.context.getPromptPatches(),
      skills: Object.fromEntries([...this.skills.entries()].map(([k, v]) => [k, { ...v }])),
      overlays: Object.fromEntries(
        [...this.overlays.entries()].map(([k, v]) => [
          k,
          { ...v, config: { ...v.config }, inject: [...v.inject] },
        ]),
      ),
      harnessParams: { ...this.harnessParams },
    }
  }

  async restoreSnapshotData(snapshot: GenerationSnapshot): Promise<void> {
    if (snapshot.harnessParams) {
      this.harnessParams = { ...snapshot.harnessParams }
      this.context.setTuning(snapshot.harnessParams)
    }
    this.context.restorePromptPatches(snapshot.promptPatches)

    for (const disposer of this.skillDisposers.values()) {
      disposer()
    }
    this.skillDisposers.clear()
    this.skills.clear()

    for (const [name, rec] of Object.entries(snapshot.skills)) {
      this.skills.set(name, { ...rec })
      this.registerSkillLive(rec)
    }
    this.syncSkillsDisk()

    this.overlays.clear()
    for (const [id, entry] of Object.entries(snapshot.overlays)) {
      this.overlays.set(id, {
        ...entry,
        config: { ...entry.config },
        inject: [...(entry.inject ?? entry.dependsOn ?? [])],
      })
    }
    await this.syncOverlaysDiskAndNotify()
  }

  private registerSkillLive(rec: SkillRecord): void {
    const prev = this.skillDisposers.get(rec.name)
    if (prev) {
      prev()
      this.skillDisposers.delete(rec.name)
    }
    const skillsSvc = this.getSkills()
    if (skillsSvc) {
      const dispose = skillsSvc.register({
        name: rec.name,
        description: rec.description,
        content: rec.content,
        source: 'runtime',
      })
      this.skillDisposers.set(rec.name, dispose)
    }
  }

  /**
   * Incrementally sync SKILL.md files without wiping the entire skills directory upfront,
   * and escape frontmatter strings via JSON.stringify so newlines/colons never break YAML parsing.
   */
  private syncSkillsDisk(): void {
    if (!this.stateDir) return
    const skillsDir = join(this.stateDir, 'skills')
    for (const rec of this.skills.values()) {
      const file = join(skillsDir, rec.name, 'SKILL.md')
      const md = `---\nname: ${JSON.stringify(rec.name)}\ndescription: ${JSON.stringify(rec.description)}\n---\n\n${rec.content}\n`
      writeFileAtomic(file, md)
    }
    if (existsSync(skillsDir)) {
      for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
        if (entry.isDirectory() && !this.skills.has(entry.name)) {
          rmSync(join(skillsDir, entry.name), { recursive: true, force: true })
        }
      }
    }
  }

  private async syncOverlaysDiskAndNotify(): Promise<boolean> {
    const entries = [...this.overlays.values()]
    if (this.stateDir) {
      writeFileAtomic(join(this.stateDir, 'cordis.autonomy.overlay.yml'), formatOverlayYaml(entries))
      writeJsonAtomic(join(this.stateDir, 'cordis.autonomy.overlay.json'), entries)
    }

    if (this.onOverlayChanged) {
      await this.onOverlayChanged(entries)
      return true
    }

    const loader = this.getLoader()
    if (loader && typeof loader.create === 'function' && typeof loader.remove === 'function') {
      const existingLoaderIds = new Set<string>()
      const rawExisting = typeof loader.entries === 'function' ? [...loader.entries()] : Array.isArray(loader.entries) ? loader.entries : []
      for (const e of rawExisting) {
        if (e?.id) existingLoaderIds.add(e.id)
      }

      const desiredIds = new Set(entries.map(e => e.id))
      for (const id of [...this.liveOverlayIds]) {
        if (!desiredIds.has(id)) {
          await loader.remove(id)
          this.liveOverlayIds.delete(id)
        }
      }
      for (const entry of entries) {
        if (this.liveOverlayIds.has(entry.id) || existingLoaderIds.has(entry.id)) {
          await loader.remove(entry.id)
        }
        try {
          await loader.create({
            id: entry.id,
            name: entry.pluginName,
            config: entry.config,
            inject: entry.inject,
          })
          this.liveOverlayIds.add(entry.id)
        } catch (err) {
          // Roll back loader entry if import fails so no zombie group item remains
          try {
            await loader.remove(entry.id)
          } catch {
            // ignore cleanup failure
          }
          throw err
        }
      }
      return true
    }

    return false
  }

  private async evaluateCandidateProbe(
    structuralErrors: string[],
    candidateOverride: Partial<EvalCandidateContext>,
  ): Promise<ProbeResult> {
    if (structuralErrors.length > 0 || !this.evalOracle) {
      return { ok: structuralErrors.length === 0, errors: structuralErrors }
    }
    const base = this.captureSnapshotData()
    const report = await this.evalOracle.evaluate(
      {
        promptPatches: candidateOverride.promptPatches ?? base.promptPatches,
        skills: candidateOverride.skills ?? base.skills,
        overlays: candidateOverride.overlays ?? base.overlays,
        policyEngine: this.policyEngine,
      },
      this.watchdog.getLkgScore(),
    )
    return {
      ok: report.passed,
      errors: report.failedCases,
      evalScore: report.score,
      evalSummary: {
        passed: report.passed,
        score: report.score,
        failedCases: report.failedCases,
      },
    }
  }

  async evolveHarnessParams(params: {
    sessionId: string
    patch: Partial<HarnessParams>
    reason: string
  }) {
    let validatedNext: HarnessParams | null = null
    return this.watchdog.beginCandidate({
      summary: `self_tune (${params.reason})`,
      actor: 'llm',
      probe: async (): Promise<ProbeResult> => {
        const errors: string[] = []
        if (this.taint.isTainted(params.sessionId)) {
          errors.push(`session "${params.sessionId}" is tainted: cannot tune harness parameters`)
        }
        const check = validateHarnessParamsPatch(this.harnessParams, params.patch)
        if (!check.ok) {
          errors.push(...check.errors)
        } else {
          validatedNext = check.next
        }
        return this.evaluateCandidateProbe(errors, {})
      },
      apply: () => {
        if (!validatedNext) throw new Error('missing validated harness params')
        this.harnessParams = { ...validatedNext }
        this.context.setTuning(validatedNext)
      },
      snapshotAfter: () => this.captureSnapshotData(),
    })
  }

  async evolvePromptPatch(params: { sessionId: string; name: string; text: string }) {
    return this.watchdog.beginCandidate({
      summary: `prompt patch "${params.name}"`,
      actor: 'llm',
      probe: async (): Promise<ProbeResult> => {
        const errors: string[] = []
        if (this.taint.isTainted(params.sessionId)) {
          errors.push(`session "${params.sessionId}" is tainted: cannot mutate global dynamic prompt`)
        }
        if (params.name === CONSTITUTIONAL_SECTION_NAME || params.name.startsWith('ring0/')) {
          errors.push(`Ring 0 protection: prompt section "${params.name}" is immutable`)
        }
        const nextPatches = { ...this.context.getPromptPatches() }
        if (params.text.trim()) nextPatches[params.name] = params.text.trim()
        else delete nextPatches[params.name]
        return this.evaluateCandidateProbe(errors, { promptPatches: nextPatches })
      },
      apply: () => {
        const res = this.context.patchPrompt(params.name, params.text)
        if (!res.ok) throw new Error(res.error)
      },
      snapshotAfter: () => this.captureSnapshotData(),
    })
  }

  async evolveSkill(params: {
    sessionId: string
    name: string
    description: string
    content: string
  }) {
    return this.watchdog.beginCandidate({
      summary: `evolve skill "${params.name}"`,
      actor: 'llm',
      probe: async (): Promise<ProbeResult> => {
        const errors: string[] = []
        if (this.taint.isTainted(params.sessionId)) {
          errors.push(`session "${params.sessionId}" is tainted: cannot auto-evolve procedural skill`)
        }
        if (!VALID_ID_RE.test(params.name)) {
          errors.push(`invalid skill name "${params.name}": must match ${VALID_ID_RE.source}`)
        }
        if (PROTECTED_PLUGINS.has(params.name)) {
          errors.push(`Ring 0 protection: skill name "${params.name}" is reserved`)
        }
        if (!params.content.trim()) {
          errors.push('skill content must not be empty')
        }
        const nextSkills = Object.fromEntries([...this.skills.entries()].map(([k, v]) => [k, { ...v }]))
        nextSkills[params.name] = {
          name: params.name,
          description: params.description.trim() || params.name,
          content: params.content.trim(),
          updatedAt: Date.now(),
        }
        return this.evaluateCandidateProbe(errors, { skills: nextSkills })
      },
      apply: () => {
        const rec: SkillRecord = {
          name: params.name,
          description: params.description.trim() || params.name,
          content: params.content.trim(),
          updatedAt: Date.now(),
        }
        this.skills.set(rec.name, rec)
        this.registerSkillLive(rec)
        this.syncSkillsDisk()
      },
      snapshotAfter: () => this.captureSnapshotData(),
    })
  }

  async evolveCordisOverlay(params: {
    sessionId: string
    action: 'upsert' | 'remove'
    id: string
    pluginName?: string
    config?: Record<string, unknown>
    inject?: string[]
    dependsOn?: string[]
  }) {
    let liveApplied = false
    const result = await this.watchdog.beginCandidate({
      summary: `cordis overlay ${params.action} "${params.id}"`,
      actor: 'llm',
      probe: async (): Promise<ProbeResult> => {
        const errors: string[] = []
        if (this.taint.isTainted(params.sessionId)) {
          errors.push(`session "${params.sessionId}" is tainted: cannot mutate host Cordis overlay`)
        }
        if (!VALID_ID_RE.test(params.id)) {
          errors.push(`invalid overlay id "${params.id}": must match ${VALID_ID_RE.source}`)
        }
        if (PROTECTED_PLUGINS.has(params.id) || (params.pluginName && PROTECTED_PLUGINS.has(params.pluginName))) {
          errors.push(`Ring 0 protection: cannot modify protected plugin "${params.pluginName ?? params.id}"`)
        }
        const candidateMap = new Map(this.overlays)
        if (params.action === 'remove') {
          candidateMap.delete(params.id)
        } else {
          if (!params.pluginName || !params.pluginName.trim()) {
            errors.push('pluginName is required for action="upsert"')
          }
          const injectDeps = params.inject ?? params.dependsOn ?? []
          candidateMap.set(params.id, {
            id: params.id,
            pluginName: params.pluginName ?? '',
            config: params.config ?? {},
            inject: injectDeps,
            updatedAt: Date.now(),
          })
          errors.push(...detectDependencyCycles(candidateMap))
        }
        return this.evaluateCandidateProbe(errors, {
          overlays: Object.fromEntries(candidateMap.entries()),
        })
      },
      apply: async () => {
        if (params.action === 'remove') {
          this.overlays.delete(params.id)
        } else {
          const injectDeps = params.inject ?? params.dependsOn ?? []
          this.overlays.set(params.id, {
            id: params.id,
            pluginName: params.pluginName ?? params.id,
            config: { ...(params.config ?? {}) },
            inject: [...injectDeps],
            updatedAt: Date.now(),
          })
        }
        liveApplied = await this.syncOverlaysDiskAndNotify()
      },
      snapshotAfter: () => this.captureSnapshotData(),
    })

    if (result.ok) {
      return { ...result, liveApplied }
    }
    return result
  }

  listSkills(): SkillRecord[] {
    return [...this.skills.values()].map(s => ({ ...s }))
  }

  listOverlays(): OverlayEntry[] {
    return [...this.overlays.values()].map(o => ({
      ...o,
      config: { ...o.config },
      inject: [...o.inject],
    }))
  }

  dispose(): void {
    for (const disposer of this.skillDisposers.values()) {
      disposer()
    }
    this.skillDisposers.clear()
  }
}
