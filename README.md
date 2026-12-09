# Qubit Arena

量子计算与前沿科技竞赛社区。当前仓库包含首期可运行应用骨架与赛事浏览链路，报名、认证与赛事管理会按 MVP 阶段逐步接入。

## 本地启动

需要 Docker Compose 和 Node.js 22。

```sh
cp .env.example .env
docker compose up --build
```

打开 http://localhost:3000。健康检查： http://localhost:3000/api/v1/health 。

也可本地运行数据库并启动 Next.js：

```sh
docker compose up -d db
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

演示数据只在显式提供 SEED_DEMO=true 时创建，账号口令通过 SEED_DEMO_PASSWORD 提供；请勿在生产环境启用演示数据。

## 配置

复制 .env.example 并设置 DATABASE_URL、APP_URL、AUTH_SECRET。生产密钥需由部署平台的 secret manager 注入。部署前执行数据库迁移：`npm run db:migrate`，然后启动 `npm start`。

## 当前能力与限制

- 当前支持公开赛事列表、赛事详情、公开 API 与 PostgreSQL 健康检查。
- 创建比赛页面/API、账号认证、报名、组队、提交、评审尚未完成，不应作为正式运营平台使用。
- 文件上传、邮件与微信社群集成尚未接入。
- 部署前需完成认证、对象级授权和端到端验证。
