# next-payload

基于 pnpm workspace 的 Next.js 与 Payload CMS 项目：`apps/cms` 负责内容管理与内容 API，`apps/web` 是独立的前台应用。

> **项目状态：早期脚手架。**
>
> 目前已经有可构建的 CMS 和 Web 应用，但还没有完成从 CMS 内容生产到 Web 前台渲染的真实链路。当前只有 `Users`、`Media` 两个集合，Web 仍是 Next.js 默认首页。具体完成度和已知问题见下文，请不要把尚未实现的规划当作现有能力。

## 技术栈

| 位置 | 主要技术 |
| --- | --- |
| 仓库根 | pnpm workspace、Node.js 26、TypeScript |
| `apps/cms` | Payload 3.97、Next.js 16.4.6、React 19.2.9、PostgreSQL、Lexical、Sharp |
| `apps/web` | Next.js 16.5.3、React 19.3.1、App Router、Tailwind CSS 4 |

两个应用的 Next.js/React 版本各自锁定：CMS 跟随 Payload 的兼容范围，Web 可以独立升级。

## 项目结构

```text
.
├── apps/
│   ├── cms/                    # Payload 管理端、REST/GraphQL API 和 CMS 容器配置
│   │   ├── src/collections/    # Users、Media
│   │   ├── src/payload.config.ts
│   │   └── tests/              # 集成测试与 Playwright E2E
│   └── web/                    # 独立前台（当前为 create-next-app 脚手架）
│       └── src/app/
├── .dockerignore
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── package.json
```

未来计划的数据通路是：

```text
apps/web ──HTTP API──> apps/cms（Payload）──> PostgreSQL
                            ├── /admin
                            ├── /api/*
                            └── /api/graphql
```

Web 目前尚未请求 CMS，图中的 HTTP 数据通路还没有接通。

## 开始使用

### 环境要求

- Node.js `>= 26.13.1`（根目录的 `engines.node` 要求）
- pnpm 11.x；仓库锁定的版本是 `pnpm@11.29.1`
- PostgreSQL；本地开发使用 `127.0.0.1:5432` 上的 `payload` 数据库

安装依赖：

```bash
pnpm install
```

### 1. 配置环境变量

```bash
cp apps/cms/.env.example apps/cms/.env
cp apps/web/.env.example apps/web/.env.local
```

编辑 `apps/cms/.env`，至少检查以下内容：

```dotenv
POSTGRES_PASSWORD=payload_local_dev
DATABASE_URL=postgres://payload:payload_local_dev@127.0.0.1:5432/payload
PAYLOAD_SECRET=<替换为长随机字符串>
```

`PAYLOAD_SECRET` 可以用 `openssl rand -hex 32` 生成。数据库密码必须与 `DATABASE_URL` 中的密码一致；如果修改 `POSTGRES_PASSWORD`，同时更新 `DATABASE_URL`。使用已有数据库时，以已有凭据为准。`.env` 和 `.env.local` 已被 git 忽略，不要提交真实凭据。

### 2. 启动本地数据库

```bash
docker compose --env-file apps/cms/.env -f apps/cms/docker-compose.yml up -d
```

该配置只启动 PostgreSQL 18，数据保存在 `postgres-data` 命名卷中。Compose 从 `apps/cms/.env` 读取 `POSTGRES_PASSWORD`，默认值与 `.env.example` 保持一致。如果本机已有 PostgreSQL，可跳过此步，只需保证 `DATABASE_URL` 指向它；已有服务占用 5432 时不要重复启动数据库。

### 3. 启动开发服务

```bash
pnpm dev
```

也可以分别启动：

```bash
pnpm dev:cms   # 仅 CMS
pnpm dev:web   # 仅 Web
```

默认地址：

| 服务 | 地址 |
| --- | --- |
| Payload 管理端 | http://localhost:3000/admin |
| REST API | http://localhost:3000/api |
| GraphQL | http://localhost:3000/api/graphql |
| Web 前台 | http://localhost:3001 |

首次启动且 `users` 集合为空时，访问 `/admin` 会进入创建首个管理员的流程。开发模式下 Payload 会通过 schema push 创建/更新数据库表，当前仓库还没有提交 migration 文件。

### 构建 CMS 容器镜像

在仓库根目录执行：

```bash
docker build -f apps/cms/Dockerfile -t next-payload-cms .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL='postgres://payload:payload_local_dev@host.docker.internal:5432/payload' \
  -e PAYLOAD_SECRET='<替换为长随机字符串>' \
  -v cms-media:/app/apps/cms/media \
  next-payload-cms
```

`apps/cms/Dockerfile` 使用 Next.js standalone 输出和仓库根构建上下文。Linux 上若没有 `host.docker.internal`，请把 `DATABASE_URL` 中的主机改为容器可访问的宿主机地址或数据库服务地址。媒体上传目录通过 `cms-media` 卷持久化；容器只连接已经启动的 PostgreSQL，不会自动执行数据库迁移。

## 环境变量

| 位置 | 变量 | 用途 |
| --- | --- | --- |
| `apps/cms/.env` | `DATABASE_URL` | PostgreSQL 连接串，Payload 必需 |
| `apps/cms/.env` | `POSTGRES_PASSWORD` | Compose 初始化本地 PostgreSQL 的密码，需与 `DATABASE_URL` 保持一致 |
| `apps/cms/.env` | `PAYLOAD_SECRET` | Payload 登录和令牌签名密钥，Payload 必需 |
| `apps/web/.env.local` | `PAYLOAD_API_URL` | 预留给 Web 访问 CMS 的地址；**当前代码尚未读取该变量** |

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 并行启动 CMS 和 Web |
| `pnpm dev:cms` / `pnpm dev:web` | 单独启动 CMS / Web |
| `pnpm build` | 构建全部应用 |
| `pnpm typecheck` | 运行各 workspace 的 TypeScript 检查（当前没有脚本的包会被跳过） |
| `pnpm lint` | 运行全部 workspace 的 lint（CMS 目前有 3 条警告、0 个错误） |
| `pnpm --filter @repo/cms test:int` | 运行 CMS 集成测试 |
| `pnpm --filter @repo/cms test:e2e` | 运行 CMS E2E 测试；需先安装 Playwright 浏览器 |
| `pnpm --filter @repo/cms generate:types` | 根据 Payload 配置重新生成 `src/payload-types.ts` |
| `pnpm --filter @repo/cms generate:importmap` | 重新生成 Payload Admin import map |

修改 `apps/cms/src/collections/` 或 `payload.config.ts` 后，应重新运行 `generate:types`；如果改动了自定义 Admin 组件，还要重新运行 `generate:importmap`。不要手工编辑生成的 `payload-types.ts` 和 `importMap.js`。

安装 Playwright 浏览器：

```bash
pnpm --filter @repo/cms exec playwright install chromium
```

## 当前已实现

- 独立的 Payload 3 CMS 应用，使用 PostgreSQL 和 Lexical 富文本编辑器。
- Payload Admin、REST API 和 GraphQL API。
- `Users` 认证集合，以及支持公开读取的 `Media` 上传集合。
- 独立的 `apps/web` Next.js App Router 应用，带 Tailwind CSS 的基础样式。
- 两个应用的 typecheck、lint 和生产构建可通过（lint 有 3 条警告、0 个错误）；CMS 集成测试可通过。
- 未登录用户不能写入 `users` 或 `media`；`media` 允许匿名读取。
- 仅启动 PostgreSQL 的本地 Compose 配置，以及 CMS 的 Next.js standalone 生产镜像配置。
- CMS 不再提供示例前台；它的入口是 `/admin` 和 API，公开前台只由 `apps/web` 承担。

## 已知问题与未完成项

- **Web 尚未接入 CMS。** 首页仍是 `create-next-app` 的默认页面；全仓库没有向 Payload 发起的请求，`PAYLOAD_API_URL` 尚未使用，也还没有实际的共享 DTO。
- **CMS 尚无业务内容模型。** 目前只注册了 `Users` 和 `Media`，没有 `Pages`、文章、导航、站点设置、SEO、Blocks、草稿/版本或预览配置。
- **没有 migration 文件。** 当前开发库依赖 Payload 的开发态 schema push，不应将其作为生产数据库初始化方案。
- **E2E 尚未完成验证。** 当前环境未安装 Playwright Chromium；需要先安装浏览器后再运行。仓库也还没有 CI 配置。

## 后续方向

1. 建立最小的业务内容模型（建议从 `Pages` 和类型化 Blocks 开始），并补上 draft/publish、版本和 preview 能力。
2. 让 Web 通过 CMS 的 HTTP API 获取内容，并用共享 DTO 约束前台数据；前台只依赖公开 DTO，不导入 Payload 内部类型或配置。
3. 补齐 migration 和生产发布流程，包括数据库迁移、备份和媒体存储策略。
4. 建立分应用的 CI 验证和项目级开发约定，再继续扩展页面和前台表现层。

## 开发约定

- **不要为了版本一致而强行同步两个应用。** CMS 的 Next.js/React 版本跟随 Payload 的兼容范围；Web 独立维护。升级 CMS 时只改 `apps/cms`，升级 Web 时只改 `apps/web`，并分别验证。
- **跨应用只通过 HTTP API 和共享 DTO 交互。** Web 不应导入 `apps/cms` 的源码、`payload.config`、`@payload-config` 或 Payload 内部类型。
- **不要提交凭据或生成物之外的本地配置。** 密钥放入未被跟踪的 `.env` 文件，示例值只放在 `.env.example`。
- **修改 Payload 集合后重新生成类型。** 如果变更影响前台 DTO，需要同步更新契约并通过两端检查。
