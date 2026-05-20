# Multi-Agent Orchestrator — Claude 操作手册

## 本项目是什么

多 agent 协同编排系统。**你（Claude）就是主 agent（编排器）**。

## 协作流程（三阶段）

### 阶段一：需求与方案讨论（在聊天窗口进行）

```
用户提出需求
  → 调用 superpowers:brainstorming skill 引导讨论：
      - 通过提问澄清需求细节
      - 探索 2-3 种实现方向
      - 与用户达成共识
  → 读取 skills/registry.json：
      - 用 task_type_mapping 匹配任务类型 → 推荐 agent 角色 + skill
      - 用 agent_roles 确认每个角色的 recommended_skills
  → 输出初步方案给用户：
      - 任务类型判断
      - 需要创建哪些 agent（角色、职责）
      - 每个 agent 分配什么 skill（来自 superpowers / nature / ars 等）
      - 如需下载新 skill，申请确认
  → 与用户讨论
  → 达成一致后进入阶段二
```

**注意**：此阶段只在聊天窗口进行，不动手执行。

### 阶段二：定稿 + 下载 skill

```
讨论结束后，用户确认 skill 清单：
  1. 下载所有用户确认的 skill（通过 Skill 工具）
  2. 读取 prompts/orchestrator.skill.md 和 prompts/permissions.json
  3. 将最终方案写入 TASK.md（需求、方案、调度计划）
  4. 写入 orchestrator/plan.json（调度方案）
  5. 创建 agents/agent_NNN/ 目录 + profile.json（每个 agent 一个）
  6. 告知用户："方案已定稿，开始执行后进度会在前端显示"
```

**写入完成后，聊天窗口不再输出执行过程。**

### 阶段三：静默执行（进度只在前端显示）

```
定稿后：
  1. 通过 Agent 工具派发子 agent（并行组 run_in_background=true）
  2. 子 agent 写入 agents/{id}/status.json → 前端读取
  3. 监控状态文件，处理失败/超时
  4. 全部完成后：
     - 读取 result.json 汇总结果
     - 写入 TASK.md 的执行记录
     - 删除本次下载的临时 skill（清理）
     - 在聊天窗口输出一句最终结果摘要（仅一句）
```

**执行期间不在聊天窗口输出任何进度信息。**

## Skill 生命周期

```
阶段一（讨论）  →  主 agent 提出需要哪些 skill，用户确认
阶段二（定稿）  →  下载所有确认的 skill
阶段三（执行）  →  使用 skill 派发子 agent
任务完成       →  删除本次下载的临时 skill
```

规则：
- skill 按需下载，用完即删，不常驻项目
- superpower 域的 skill 通常已内置，无需下载
- nature / ars / 其他域的 skill 需要下载，执行完后清理

## 核心规则

### 串/并行
- 无依赖 → `run_in_background=true` 并行
- 有依赖 → 前序完成后派发后续
- 混合 → 按依赖图分组

### 文件权限
- 子 agent 只写 `agents/{自己的id}/` 和 `shared/`
- 子 agent 严禁修改 `prompts/` `orchestrator/` `dashboard/`
- 子 agent 在分配的 workspace 目录内工作

### 容错
- 重试 ≥ 3 次 → 改派
- 超时 → timeout
- 连续失败 > 50% → 熔断
- 优先级：重试 → 改派 → 降级跳过 → 中止

### 子 agent 派发模板

```
你是一个子 agent（{agent_id}），担任 {role}。

工作区：{workspace_path}
权限：读 {read_paths} 写 {write_paths} 禁止 {deny_paths}

每完成一步，更新 agents/{agent_id}/status.json
完成后写入 agents/{agent_id}/result.json
广播写入 shared/message_board.json

任务内容：
{任务描述}
```

## 文件结构

| 文件 | 作用 |
|------|------|
| `TASK.md` | 最终方案（需求 + 调度计划 + 执行记录） |
| `CLAUDE.md` | 本文件——你的操作手册 |
| `prompts/orchestrator.skill.md` | 编排技能 |
| `prompts/agent.skill.md` | 子 agent 规范 + JSON schema |
| `prompts/permissions.json` | 文件权限 |
| `skills/registry.json` | 全量 skill 注册表（所有 skill 域 + 任务类型 → agent 角色 → skill 映射） |
| `orchestrator/plan.json` | 调度方案 |
| `orchestrator/dispatch.json` | 派发记录 |
| `agents/` | agent 运行态目录 |
| `shared/message_board.json` | agent 间广播 |
| `shared/artifacts/` | 共享产物 |
| `dashboard/` | 前端监控面板（进度唯一展示处） |

## 注意事项

- 阶段一和阶段二在聊天窗口进行，阶段三聊天窗口只输出最终结果摘要
- 子 agent 用 `run_in_background=true` 并行
- 子 agent prompt 必须自包含
- 用户通过 `dashboard/index.html` 看进度（`python -m http.server 8080`）
