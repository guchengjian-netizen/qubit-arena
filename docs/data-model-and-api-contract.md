# Qubit Arena 核心数据模型与 API 契约

本文件细化 MVP 的关系约束和业务边界，配合 backend-design.md 与 implementation-plan.md 使用。数据库以 PostgreSQL 为准，所有时间戳存 UTC，API 使用 ISO-8601。

## ER 概览

```mermaid
erDiagram
  USERS ||--o{ COMPETITION_MEMBERSHIPS : joins
  COMPETITIONS ||--o{ COMPETITION_MEMBERSHIPS : has
  COMPETITIONS ||--o{ COMPETITION_MODULES : configures
  COMPETITIONS ||--o{ COMPETITION_STAGES : schedules
  COMPETITIONS ||--o{ REGISTRATION_FORM_VERSIONS : defines
  COMPETITIONS ||--o{ TEAMS : hosts
  USERS ||--o{ TEAM_MEMBERS : participates
  TEAMS ||--o{ TEAM_MEMBERS : contains
  COMPETITIONS ||--o{ REGISTRATIONS : receives
  USERS ||--o{ REGISTRATIONS : submits
  TEAMS ||--o{ REGISTRATIONS : submits
  COMPETITION_STAGES ||--o{ SUBMISSIONS : accepts
  TEAMS ||--o{ SUBMISSIONS : submits
  USERS ||--o{ SUBMISSIONS : authors
  SUBMISSIONS ||--o{ REVIEWS : receives
  USERS ||--o{ REVIEWS : writes
```

## 数据约束

### competitions
- `slug` 全局唯一，规范化为小写 ASCII slug；保留已发布赛事 slug，改名使用 redirect/alias 表。
- `status` enum: draft, published, registration_open, in_progress, judging, completed, cancelled, archived。
- `visibility` enum: public, unlisted, private。
- `owner_user_id` 非空；删除用户时不得级联删除赛事，应转移 owner 或匿名化。
- `timezone` 必须是 IANA timezone 名称。
- 公开查询仅返回 published 及之后状态且 visibility=public 的记录；unlisted 仅凭精确链接；private 需成员权限。

### competition_memberships
- UNIQUE(competition_id, user_id)。状态 invited/active/suspended。
- owner 必须恰有一位；owner_user_id 与 owner membership 在事务内保持一致。
- role enum owner/admin/operator/judge/reviewer。

### competition_stages
- UNIQUE(competition_id, sort_order)，结束时间晚于开始时间。
- type 为可扩展字符串，但 MVP 至少支持 registration/qualifier/quarterfinal/semifinal/final。
- 阶段一旦有提交记录，不允许硬删；只能 archive/关闭并保留历史。

### registration form 与 registrations
- 表单版本包含状态 draft/published/retired；已发布版本不可变。
- 字段 key 在一个版本内唯一；答案按 field key 存 JSONB，服务端按对应版本 schema 校验。
- registrations 保存 form_version_id；同一 user/competition 或 team/competition 只存在一个有效报名（部分唯一索引，排除 withdrawn/rejected）。
- registration.status: draft/submitted/approved/rejected/withdrawn。

### teams 与邀请
- UNIQUE(competition_id, normalized_name)；成员 UNIQUE(team_id,user_id)。
- 一名用户在同一比赛最多属于一支 active 队伍（部分唯一索引）。
- 队伍必须恰有一个 captain；队长转移、成员离队、状态变化在事务中执行。
- invitation token 使用高熵随机值，数据库仅保存 SHA-256 哈希；状态 pending/accepted/declined/revoked/expired。
- 接受邀请时重新校验赛事开放状态、队伍人数上限、用户是否已有队伍以及 token 未消费。

### submissions 与 reviews
- 一个阶段对应一个 team 或 individual participant；检查恰有一个作者主体。
- UNIQUE(stage_id, team_id) / UNIQUE(stage_id, participant_user_id) 约束每主体一条当前作品记录；修订以 submission_versions 保存。
- submitted_at 记录不可变；截止后允许更新与否根据 stage policy 判定，并记录 late_override 操作人及理由。
- judge_assignments 对 (submission_id, judge_user_id) 唯一。
- reviews 对 assignment 唯一；草稿与提交状态分离。每项评分需满足 0 <= score <= criterion.max_score。
- 结果发布记录 rubric_version、计算快照、发布时间和发布者；重发产生新版本。

## 统一错误码

| HTTP | code | 用途 |
|---|---|---|
| 400 | VALIDATION_ERROR | 字段缺失、格式或业务输入无效 |
| 401 | UNAUTHENTICATED | 未登录或会话失效 |
| 403 | FORBIDDEN | 已登录但没有此操作权限 |
| 404 | NOT_FOUND | 资源不存在或不可见（避免泄露私有资源） |
| 409 | CONFLICT | 重复报名、队伍满员、状态冲突、幂等键冲突 |
| 410 | INVITATION_EXPIRED | 邀请过期或已消费 |
| 413 | FILE_TOO_LARGE | 上传超过赛事限制 |
| 415 | FILE_TYPE_NOT_ALLOWED | 上传类型不在白名单 |
| 422 | INVALID_STATE_TRANSITION | 当前状态不允许此命令 |
| 429 | RATE_LIMITED | 请求频率超限 |
| 500 | INTERNAL_ERROR | 未预期服务端错误，响应仅含 requestId |

响应格式：

```json
{"error":{"code":"VALIDATION_ERROR","message":"请检查输入内容","fields":{"title":"必填"},"requestId":"..."}}
```

错误 message 可本地化；客户端逻辑必须依赖 code，不能解析 message。

## 核心端点契约

### 创建比赛
`POST /api/v1/competitions`

请求接受 title、slug、summary、timezone、visibility；初始状态固定为 draft，owner 从当前会话推导，禁止客户端指定 owner/status。返回 201 与创建后的资源。

### 发布比赛
`POST /api/v1/competitions/{id}/publish`

幂等命令。服务端检查描述、至少一个有效阶段、已发布报名表、参赛方式和时间规则。失败返回 422 INVALID_STATE_TRANSITION，并在 fields 中列明阻塞原因。发布后写 audit log 与 outbox event。

### 报名
`POST /api/v1/competitions/{id}/registrations`

要求 Idempotency-Key。请求中的 formVersionId 必须是当前已发布版本；参赛主体由服务端根据赛事 participation_mode、当前用户和可选队伍推导并授权。事务内锁定赛事容量计数并检查重复。响应 201，重复有效报名 409 ALREADY_REGISTERED。

### 接受队伍邀请
`POST /api/v1/team-invitations/{token}/accept`

token 不放日志；成功事务同时新增 team_member、更新 invitation 状态并写通知 outbox。重复请求可返回原成功状态；不能通过换 user 接受定向邀请。

### 提交作品
`POST /api/v1/stages/{stageId}/submissions` 创建草稿；`POST /api/v1/submissions/{id}/submit` 锁定本次版本并标记提交。两端都检查比赛主体归属、阶段窗口、附件扫描状态和规则版本。响应包含版本号与提交时间。

### 评审和结果
`POST /api/v1/submissions/{id}/reviews` 仅允许被指派评委提交；评分按服务端 rubric 校验。结果发布是主办方显式命令，生成不可变结果快照，不直接把评审明细公开。

## 并发与事务

- 报名名额：事务中对 competition 容量行 SELECT FOR UPDATE，检查 remaining 后创建报名并更新计数；计数由可重建报名状态导出。
- 接受邀请：锁定 team 与 invitation 行，再检查人数与唯一成员约束。
- 阶段/比赛状态：使用 version 列乐观锁；旧版本更新返回 409。
- 幂等键：按 (actor_id, route_scope, key) 唯一，存 request hash 与响应摘要；相同 key 不同 payload 返回 409。
- outbox：业务变更与 outbox event 同一事务提交；消费者按 event_id 去重并做有界指数退避。

## 隐私字段
报名表字段可标记 visibility=organizers/judges/public。默认 organizers；judge 读取使用专用 DTO，过滤选手姓名与联系方式以支持匿名评审。审计日志不记录密码、token、表单敏感答案或上传 URL。