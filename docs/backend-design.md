# Qubit Arena 后端设计（MVP）

## 产品边界
Qubit Arena 面向量子计算及前沿技术社区，首期以可配置比赛为核心。主办方可创建赛事、配置报名与赛程、组织评审并运营公告和活动；用户可发现比赛、报名、组队、提交作品。社群、算力、科研基金预留独立领域边界，暂不进入 MVP。

## 架构建议
采用模块化单体，按 identity、competitions、registration、teams、submissions、judging、community、notifications 拆分领域模块。提供版本化 REST API（/api/v1），PostgreSQL 保存事务数据，对象存储保存作品与赛事素材，后台任务处理通知、文件扫描、截止提醒和 outbox 事件。Redis 可用于限流、短期验证码和幂等缓存，不作为事实数据源。

## 身份与权限
users 保存账号资料；identity_accounts 保存密码哈希或 OAuth 绑定。比赛成员角色包括 owner、admin、operator、judge、reviewer。owner 可移交所有权；admin 管理赛事及成员但不能删除 owner；operator 管理内容和运营；judge 仅访问分配给自己的作品并提交评审；reviewer 只读。授权必须在服务端按对象检查，默认拒绝，并对权限、规则、结果发布等操作写审计日志。

## 核心实体
- users、identity_accounts、organizations
- competitions：slug、owner、标题、介绍、封面、可见性、状态、时区、报名窗口
- competition_memberships：赛事成员、角色、邀请状态
- competition_modules：页面/流程模块的类型、顺序、启用状态、版本化 JSON 配置
- competition_stages：报名、预赛、初赛、半决赛、决赛等阶段与时间规则
- registration_forms、registration_fields：带版本的自定义报名表定义
- registrations：用户或队伍报名、表单版本、答案和审核状态
- teams、team_members、team_invitations：队伍、成员、队长和邀请
- submissions、submission_assets：作品版本、阶段、文本和附件元数据
- judging_rubrics、rubric_criteria、judge_assignments、reviews、review_scores
- announcements、events、community_links、notifications、outbox_events、audit_logs

实体采用 UUID 与 UTC 时间。关键关联用外键、唯一约束和索引；JSONB 只用于可扩展配置，不替代关系数据。公开 API 仅返回已发布模块和公开字段。

## 比赛生命周期
状态：draft → published → registration_open → in_progress → judging → completed；另有 cancelled、archived。状态只能通过显式命令转换并校验前置条件。发布至少需要标题、介绍、时区、阶段和报名配置。报名窗口与阶段时间按赛事时区展示、UTC 存储。已发布表单和阶段规则通过新版本修改，保留历史。

## 报名与组队
每场赛事配置 individual、team 或 both，队伍人数上下限、审核策略、报名字段和名额。允许个人报名后转队伍的赛事须显式启用并校验资格。队长发出邀请，队员接受后加入；邀请 token 只存哈希、一次性使用且有过期时间。唯一约束防止重复报名和重复入队；并发名额使用事务锁/原子计数，写接口支持幂等键。

## 作品与评审
阶段规则配置截止时间、可否更新、必填字段和文件限制。上传采用服务端签发的短时预签名 URL，完成后校验大小、类型、checksum 和恶意文件扫描，再关联提交。每次提交保留版本快照。评审仅允许对分配作品提交；校验 rubric 版本与分数边界，评委不可评审自己关联的队伍。结果发布独立授权并留存快照。

## API 草案
Identity：注册、登录、刷新、注销、GET/PATCH /me。
公共赛事：GET /competitions（游标分页、筛选）、GET /competitions/{slug}、阶段、公告、活动。
主办方：创建/更新比赛、发布、状态转换、模块配置、成员邀请与角色变更、阶段/公告/活动 CRUD。
报名团队：获取/发布报名表、提交报名、我的报名、创建队伍、发邀请、接受邀请、离队、转移队长。
提交评审：创建上传意图、创建/更新/提交作品、评委分配、提交评审、发布结果。
所有写操作校验身份、对象权限和业务状态；返回稳定错误码与 request_id。列表采用 cursor pagination，支持 Idempotency-Key。

## 安全与可靠性
密码强哈希、短期访问令牌、可撤销并轮换的刷新令牌；输入 schema 校验、速率限制、对象级授权、防 IDOR。私有文件通过短时签名 URL 访问；上传白名单和扫描后开放下载。邀请凭证只保存哈希。事务性 outbox 支持通知可靠重试；审计日志不可静默修改。配置备份、恢复演练、迁移回滚和数据保留策略。

## 微信社群与后续扩展
MVP 社群模块只配置比赛专属入口：名称、说明、二维码/外链、可见范围、有效期，并记录点击来源；不宣称已接入微信 API。后续通过 provider adapter 和签名 webhook 集成合规能力。算力、科研基金各自建立独立领域实体和权限边界，仅复用用户、组织基础，不塞入比赛配置 JSON。

## 实施顺序与验收
1. API 基础、迁移、统一错误、日志和健康检查。
2. 身份与对象授权。
3. 比赛工作区、成员角色、模块/阶段配置与发布。
4. 版本化报名表、个人/团队报名和名额控制。
5. 队伍邀请与成员状态。
6. 上传、提交版本与截止规则。
7. rubric、评委分配、评分与结果发布。
8. 公告、活动、通知、社群入口和审计。
验收主链路：主办方发布比赛 → 选手报名/组队 → 提交作品 → 评委评分 → 公布结果。覆盖跨赛事越权、重复请求、并发名额、截止边界、非法上传及评委隔离。