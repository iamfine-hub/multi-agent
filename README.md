# Multi-Agent Orchestrator

一个基于 Claude Code 的多 agent 协同编排系统。

## 文件说明

| 文件/目录 | 作用 |
|-----------|------|
| `TASK.md` | 记录用户需求、解决方案、多 agent 调度方案的文档（给人读） |
| `CLAUDE.md` | Claude 操作手册——告诉 Claude 如何编排多 agent（必备入口） |
| `README.md` | 本文件，说明所有文件的作用 |
| `prompts/orchestrator.skill.md` | 主 agent 技能：全局规则、任务拆解、串/并行判断、派发、容错（含 MASTER PROMPT） |
| `prompts/agent.skill.md` | 通用子 agent 技能：工作规范、JSON 上报格式 |
| `prompts/permissions.json` | 文件权限矩阵：每个角色的可读/写/禁入文件列表 |
| `skills/registry.json` | 全量 skill 注册表（superpowers / nature / ars / 等 + 任务类型映射） |
| `orchestrator/plan.json` | 全局调度方案，由主 agent 写入 |
| `orchestrator/dispatch.json` | 当前派发记录 |
| `agents/` | 运行态目录，主 agent 动态创建 agent_NNN/ 子目录 |
| `agents/{id}/profile.json` | agent 角色分配和权限信息 |
| `agents/{id}/status.json` | agent 实时状态（前端读取） |
| `agents/{id}/result.json` | agent 执行结果 |
| `shared/message_board.json` | agent 间广播通信板 |
| `shared/artifacts/` | agent 共享产物存放处 |
| `dashboard/index.html` | 前端监控面板入口 |
| `dashboard/style.css` | 监控面板样式 |
| `dashboard/app.js` | 监控面板逻辑（轮询 JSON 渲染） |

## 使用方式

### 三阶段协作

| 阶段 | 在哪里 | 做什么 |
|------|--------|--------|
| **一：讨论** | 聊天窗口 | 提需求 → Claude 分析 → 讨论方案 → 确认 skill 清单 |
| **二：定稿** | 聊天窗口 | 下载 skill → 写入 TASK.md + plan.json → 告知开始执行 |
| **三：执行** | 前端面板 | Claude 静默执行，进度在 dashboard 显示 |
| **清理** | 后台 | 任务完成 → 删除临时 skill |

### 启动监控面板

```bash
cd d:/multi-agent && python -m http.server 8080
# 浏览器打开 http://localhost:8080/dashboard/
```

## 架构原理

- **编排层**: Claude Code 的 `Agent` 工具，主 agent 派发子 agent
- **通信层**: JSON 文件总线（plan.json / status.json / dispatch.json / message_board.json）
- **监控层**: 纯静态前端，轮询读取 JSON 文件渲染
- **串/并行**: 主 agent 根据 dependencies 自动判断
- **容错**: 超时熔断、重试策略、失败降级
