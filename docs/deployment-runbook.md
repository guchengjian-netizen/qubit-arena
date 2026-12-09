# Qubit Arena 部署运行手册（MVP）

> 当前仓库仍处于设计文档阶段。本手册定义代码落地后的部署流程，不表示系统已经构建或部署。

## 目标环境
- Web/API：支持 Node.js LTS 的托管平台或 Docker 容器平台。
- 数据库：托管 PostgreSQL，启用 TLS、自动备份和时间点恢复。
- 文件：兼容 S3 的私有 bucket；默认禁止公开读。
- 域名：HTTPS；设置 APP_URL 为规范站点 URL。

## 环境变量
从 .env.example 复制并通过部署平台密钥管理录入，禁止提交实际值：

- NODE_ENV=production
- APP_URL=https://<正式域名>
- DATABASE_URL=postgresql://...（启用 TLS 的托管数据库连接串）
- AUTH_SECRET=<至少 32 字节随机值>
- STORAGE_ENDPOINT、STORAGE_REGION、STORAGE_BUCKET
- STORAGE_ACCESS_KEY_ID、STORAGE_SECRET_ACCESS_KEY
- EMAIL_PROVIDER、EMAIL_FROM（启用邮件通知时）

启动前验证配置 schema；缺少必填项应失败并说明变量名，绝不打印 secret。

## 发布流程
1. CI 安装锁文件依赖并运行 lint、typecheck、unit/integration tests、生产构建。
2. 为本次发布生成不可变镜像或部署产物，并记录 commit SHA。
3. 备份数据库，确认恢复点。
4. 执行向前兼容的数据库迁移；破坏性迁移拆分为扩展/迁移/收缩多次发布。
5. 部署应用并等待 readiness health check；失败自动回滚应用版本。
6. 做 smoke checks：健康、公开赛事列表、登录、创建草稿、对象授权拒绝、上传意图配置。
7. 观察错误率、延迟、数据库连接池、队列积压与上传扫描失败率。

## Docker Compose（本地与单机演示）
代码阶段应提供 compose.yaml，至少包含 app、postgres 和 healthcheck。生产不建议将单机 Compose 作为高可用方案；如果用于私有演示，需配置 HTTPS 反向代理、持久卷、异地备份和安全更新。

## 数据库备份与恢复
- 上线前验证一次从备份恢复到隔离环境。
- 保留自动备份与 PITR，定义 RPO/RTO 并记录负责人。
- 恢复后校验迁移版本、关键表行数、对象存储引用和登录流程。
- 绝不在生产环境通过删除数据库或重置迁移来修复问题。

## 上传存储
- bucket 私有；只允许应用服务账号访问。
- 上传意图设置短过期时间、限定对象 key/大小/类型；完成上传后异步扫描。
- 只有扫描通过的对象可生成下载签名 URL；定期清理过期意图与孤儿对象。

## 上线前门槛
- 身份认证和比赛对象级授权已验证。
- 备份恢复已演练；HTTPS、CORS、cookie 安全属性、速率限制正确。
- 日志已脱敏，不含密码、会话 token、邀请 token、表单答案或签名 URL。
- E2E 主链路、越权拒绝、并发报名名额和时区边界通过。
- 已知限制、值班联系方式、回滚版本与事故流程可查。
