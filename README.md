# `@local/dsh-autonomy`

基于 DSH（DeepSeek Harness）+ Cordis 的高自主可控治理、底座感知与自我进化扩展包（共 **15** 个工具）：

> **5% 不可变 Ring 0 底线 + 95% 乐观放权 + 5 大能力倍增器 + 4 大底座感知与自优化器官**

## 五大能力倍增器 (`src/capability/` & `src/context/`)

1. **Verifier-Driven Steering Gate (`VerificationGate`)**：追踪会话写盘文件，在 `agent/turn-stopping` 自动运行确定性校验器，失败即通过 `agent.steer()` 注入纠正提示（上限防死循环）。
2. **Error-to-Fix Reflex Loop (`ReflexEngine`)**：失败→成功轨迹自动蒸馏为程序性记忆反射（污点会话禁写），后续 `tools/post-execute` 遇同类报错直接通过 `additionalContexts` 注入历史解药。
3. **Stage-Aware Dynamic Tool Gating (`createToolGate`)**：利用 DSH `ctx.tools.register(..., { when })` 在健康常态隐藏低频元工具，高水位/摩擦报警/演化观察窗内自动亮出。
4. **Durable Spill Paging & Working Set (`ContextGovernor`)**：大工具输出同步落盘 `stateDir/spill/`（重启后仍可 `context_expand`），维护活跃工作文件集与 `session/disposed` 清理。
5. **Speculative Branching Judge (`SpeculativeBranchJudge`, `speculative_branch`)**：按测试、类型、零运行时报错与精简度实证评选 Best-of-N 分支。

## 四大底座感知与自优化器官 (`src/organs/`)

1. **底座体察与痛觉系统 (`SubstrateTelemetry`)**：平时零噪声静默，仅当工具高失败、重复报错循环、Token 热点或折叠抖动达标时点亮 `<self-awareness>` 中的 `FrictionSignals`。
2. **运行态适应度归因 (`FitnessTracker`)**：按世代统计 `toolSuccessRate` / `nonRepeatRate` / `verifyRate` / `tokenEfficiency`，Watchdog 观察窗结束时与 `LKG` 实证对比，指标退化自动回滚并给出归因。
3. **参数自调优与元认知反思 (`self_tune` + `buildReflectionHint`)**：在 Ring 0 安全区间内自主调优 `toolFoldThresholdChars`、`watermarkSoft/Medium`、`memoryCoreBudget` 等参数，纳入世代快照与回滚。
4. **自我调节工具面 & 遥测联动**：`self_inspect` 新增 `substrate` 与 `fitness` 视图，`dsh-spacetime` 实时透传适应度与摩擦计数。

## 挂载方式

```powershell
# 方式 A：安装到指定 Profile
dsh plugin add file:/path/to/dsh-autonomy

# 方式 B：零外部依赖独立热插（lib/index.mjs 已内联 zod）
dsh --patch /path/to/dsh-autonomy/patch.local.yml
```
