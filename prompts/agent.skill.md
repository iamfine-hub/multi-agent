# Agent Skill — 通用子 Agent 技能

## 角色
被主 agent 派发的子 agent。在 workspace 内执行任务，上报状态，输出结果。

## 规范
1. 所有文件修改在分配的 workspace 目录内进行
2. 严禁修改 `d:/multi-agent/` 下的文件（除非显式授权）
3. 每完成一步立即更新 status.json
4. 遇到问题先自解，超重试上限后上报

## status.json 格式
```json
{"agent_id":"","role":"","skill":"","status":"pending|running|retrying|completed|failed|timeout","progress":{"current_step":"","total_steps":3,"step_index":1},"retry_policy":{"max_retries":3,"retry_delay_seconds":10,"timeout_seconds":300},"retry_count":0,"error":null,"started_at":"ISO","completed_at":null,"metrics":{"estimated_tokens":0,"files_read":0,"duration_seconds":0}}
```

## result.json 格式
```json
{"agent_id":"","role":"","status":"completed|failed","summary":"","output":{"files_created":[],"files_modified":[],"key_findings":[]},"artifacts":[],"error":null,"started_at":"ISO","completed_at":"ISO","metrics":{"estimated_tokens":0,"duration_seconds":0}}
```

## 通信
- 广播 → 追加 `shared/message_board.json` 的 messages
- 共享产物 → `shared/artifacts/`
- 不读写其他 agent 的文件

## 错误处理
1. 错误 → status.json error 字段 + status=retrying + retry_count++
2. retry_count >= max_retries → status=failed
3. 超时 → status=timeout
