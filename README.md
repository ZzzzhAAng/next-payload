# next-payload

基于 pnpm workspace 的 Next.js 与 Payload CMS 项目：`apps/cms` 负责内容管理与内容 API，`apps/web` 是独立的前台应用。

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
│   │   ├── src/blocks/         # Pages 的 Blocks：Hero、RichTextSection、MediaBlock
│   │   ├── src/collections/    # Users、Media、Pages
│   │   ├── src/endpoints/      # DTO 端点与映射
│   │   ├── src/globals/        # SiteSettings
│   │   ├── src/migrations/     # 提交入库的 PostgreSQL migrations
│   │   ├── src/utilities/      # revalidate web 等工具
│   │   ├── src/payload.config.ts
│   │   └── tests/              # 集成测试与 Playwright E2E
│   └── web/                    # 独立前台：按 DTO 渲染 CMS 内容
│       └── src/
│           ├── app/            # /、/[slug]、/preview、/api/revalidate
│           ├── components/blocks/
│           └── lib/api.ts
├── packages/
│   └── types/                  # @repo/types 共享 DTO、页面路径规则和缓存标签
├── .github/workflows/ci.yml    # GitHub Actions CI
├── .dockerignore
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── package.json
```

数据通路：

```text
apps/web ──HTTP API（DTO 端点）──> apps/cms（Payload）──> PostgreSQL
                                     ├── /admin
                                     ├── /api/*
                                     └── /api/graphql
```

Web 只在 `apps/web/src/lib/api.ts` 中请求 CMS 的 DTO 端点；前台只消费 `@repo/types` 的公共 DTO，不导入 Payload 类型。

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

如需发布后立即刷新，请将 `apps/cms/.env` 中的 `WEB_URL` 设为 Web 前台地址（本地通常是 `http://localhost:3001`），并为两端设置相同的 `REVALIDATE_SECRET`。缺少任一项时，前台依赖定时重新验证。

两端的 `MEDIA_ORIGIN` 应指向浏览器和图片优化器都能访问的公开媒体服务，例如 `http://localhost:3000`。只填协议、主机和端口。Web 可单独通过内网 `PAYLOAD_API_URL` 访问 CMS。部署前请将 Web 的 `SITE_URL` 改为前台的正式公开地址，例如 `https://www.example.com`。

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

首次启动且 `users` 集合为空时，访问 `/admin` 会进入创建首个管理员的流程。

开发模式（`NODE_ENV !== 'production'`）下 Payload 仍会用 schema push 自动创建/更新本地表；**生产环境不 push**。首版 migration 位于 `apps/cms/src/migrations/`，对空库执行：

```bash
pnpm --filter @repo/cms migrate
```

修改集合配置后，用 `pnpm --filter @repo/cms migrate:create <name>` 生成新的 migration 并一并提交；`migrate:status` 查看状态，`migrate:down` 回退最近一次 migration。

如果本地开发库已经由 schema push 建好，对同一个库直接 `migrate` 会因表已存在而失败；请换一个空库执行，或先用 `pnpm --filter @repo/cms migrate:fresh` 重建本地库（会清空数据）。

### 构建 CMS 容器镜像

在仓库根目录执行：

```bash
docker build -f apps/cms/Dockerfile -t next-payload-cms .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL='postgres://payload:payload_local_dev@host.docker.internal:5432/payload' \
  -e PAYLOAD_SECRET='<替换为长随机字符串>' \
  -e MEDIA_ORIGIN='http://localhost:3000' \
  -v cms-media:/app/apps/cms/media \
  next-payload-cms
```

`apps/cms/Dockerfile` 使用 Next.js standalone 输出和仓库根构建上下文。Linux 上若没有 `host.docker.internal`，请把 `DATABASE_URL` 中的主机改为容器可访问的宿主机地址或数据库服务地址。媒体上传目录通过 `cms-media` 卷持久化。

容器不会自动执行数据库迁移：部署前在部署流水线中用目标 `DATABASE_URL`、`PAYLOAD_SECRET`，从仓库根目录执行 `pnpm --filter @repo/cms migrate`，再启动容器。

## 环境变量

| 位置 | 变量 | 用途 |
| --- | --- | --- |
| `apps/cms/.env` | `DATABASE_URL` | PostgreSQL 连接串，Payload 必需 |
| `apps/cms/.env` | `POSTGRES_PASSWORD` | Compose 初始化本地 PostgreSQL 的密码，需与 `DATABASE_URL` 保持一致 |
| `apps/cms/.env` | `PAYLOAD_SECRET` | Payload 登录和令牌签名密钥，Payload 必需 |
| `apps/web/.env.local` | `PAYLOAD_API_URL` | Web 访问 CMS DTO API 的基地址（含 `/api`） |
| `apps/cms/.env` + `apps/web/.env.local` | `MEDIA_ORIGIN` | 公开媒体地址，两端保持一致。变更后重建 Web 的图片来源配置 |
| `apps/web/.env.local` | `SITE_URL` | 前台公开地址，用于生成 canonical。留空时省略 canonical，避免把内部域名写入页面 |
| `apps/web/.env.local` | `SITE_LANGUAGE` | 单语言网站的 HTML 语言标签，默认 `zh-CN` |
| `apps/cms/.env` | `TEST_DATABASE_URL` | CMS 集成测试与 E2E 使用的独立本机 PostgreSQL 测试库 |
| `apps/cms/.env` | `CMS_E2E_PORT` | 后台 E2E 服务的独立端口，默认 `3100` |
| `apps/cms/.env` | `WEB_URL` | 可选，Web 前台地址；内容变更时用来调用 `/api/revalidate` |
| `apps/cms/.env` + `apps/web/.env.local` | `REVALIDATE_SECRET` | 可选，两端一致的共享密钥，用于鉴权 revalidate 请求 |

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 并行启动 CMS 和 Web |
| `pnpm dev:cms` / `pnpm dev:web` | 单独启动 CMS / Web |
| `pnpm build` | 构建全部应用 |
| `pnpm typecheck` | 运行各 workspace 的 TypeScript 检查（web 会先执行 `next typegen`） |
| `pnpm lint` | 运行全部 workspace 的 lint |
| `pnpm --filter @repo/cms test:int` | 运行 CMS 集成测试 |
| `pnpm --filter @repo/web exec node --test tests/content.test.mjs` | 先运行 `pnpm --filter @repo/web build`。使用临时 CMS 接口和生产构建验证响应状态、缓存及故障恢复 |
| `pnpm --filter @repo/cms test:e2e` | 运行 CMS E2E 测试；需先安装 Playwright 浏览器 |
| `pnpm --filter @repo/cms generate:types` | 根据 Payload 配置重新生成 `src/payload-types.ts` |
| `pnpm --filter @repo/cms generate:importmap` | 重新生成 Payload Admin import map |
| `pnpm --filter @repo/cms migrate` | 应用尚未执行的 migration |
| `pnpm --filter @repo/cms migrate:create <name>` | 按当前配置生成新的 migration |
| `pnpm --filter @repo/cms migrate:status` | 查看 migration 状态 |

修改 `apps/cms/src/collections/` 或 `payload.config.ts` 后，应重新运行 `generate:types`；如果改动了自定义 Admin 组件，还要重新运行 `generate:importmap`。不要手工编辑生成的 `payload-types.ts` 和 `importMap.js`。

### 运行 CMS 测试

集成测试和 Playwright 均要求配置 `TEST_DATABASE_URL`，只接受本机回环地址、以 `_test` 或 `_e2e` 结尾的库名和无查询参数的连接串。测试进程会用它覆盖 `DATABASE_URL` 并关闭对开发前台的刷新通知。使用上面的 Compose 默认配置时，首次准备测试库可运行以下命令。修改过数据库密码时需同步调整连接串。

```bash
docker compose --env-file apps/cms/.env -f apps/cms/docker-compose.yml exec -T postgres createdb -U payload payload_test
export TEST_DATABASE_URL=postgres://payload:payload_local_dev@127.0.0.1:5432/payload_test
DATABASE_URL="$TEST_DATABASE_URL" pnpm --filter @repo/cms migrate
pnpm --filter @repo/cms exec playwright install chromium
pnpm --filter @repo/cms test
```

Playwright 在 `127.0.0.1` 独立启动 CMS。端口被占用时测试会停止，可设置 `CMS_E2E_PORT` 改用空闲端口。每次运行创建唯一用户，清理时仅删除本次创建的用户 ID。

## CI

`.github/workflows/ci.yml` 在 push 到 `main` 和 pull request 时运行。验证任务依次执行数据库迁移、lint、类型检查、生产构建、Web 内容测试、CMS 集成测试和 Playwright E2E。独立任务并行构建 CMS Docker 镜像。

## 内容 DTO API

`apps/web` 通过下面两个端点读取内容，响应分别对应 `@repo/types` 的 `PageDTO` 与 `SiteSettingsDTO`：

| 端点 | 响应 | 说明 |
| --- | --- | --- |
| `GET /api/pages/slug/:slug` | `PageDTO` | 只返回发布内容；已登录可用 `?draft=true` 读取草稿；不可见或不存在时返回 404 |
| `GET /api/globals/site-settings/dto` | `SiteSettingsDTO` | 站点名 |

默认端点对编辑者和匿名访客都只返回已发布版本。带 `draft=true` 时要求登录，匿名请求返回 404。预览响应带有 `private, no-store`，未填写的标题、Hero 标题和富文本 HTML 使用空字符串。Web 预览只转发 `payload-token`，当前要求两个应用共享登录 Cookie 的主机名。本地开发请统一使用 `localhost` 或统一使用 `127.0.0.1`。

### 富文本和媒体

- `RichTextSectionBlockDTO.html` 在 CMS 生成。内部链接只允许选择 Pages，已发布目标使用规范路径。目标缺失、撤稿或地址无效时保留原有文字与格式。编辑器禁用 relationship 节点。
- Hero 和 MediaBlock 只接受 JPEG、PNG、WebP、AVIF、GIF。历史非图片引用及已删除的图片在 DTO 中返回 `null`。富文本的非图片附件仍可作为链接打开。
- `MediaDTO.url` 和富文本上传节点共用 `MEDIA_ORIGIN`，并携带媒体更新时间生成的 `v` 参数，覆盖同名文件后图片缓存会使用新地址。未配置时 CMS 使用请求来源，Web 使用 `PAYLOAD_API_URL` 的来源。Web 只优化配置来源下的 `/api/media/file/**`。

### 页面地址

- `/` 读取已发布的 `home`，`/home` 永久重定向到 `/`。首页确实不存在时显示创建引导。其他公开页面使用 `/<slug>`，缺页或未发布返回 HTTP 404。
- CMS 保存未编码的单段 slug，最长 200 个 UTF-16 代码单元。支持中文、字母、数字、连字符、下划线、非开头的句点和内部空格。区分大小写，首页只用小写 `home`。斜杠、百分号、首尾空格和系统保留名（如 `preview`、`api`、`_next`）不能用于发布。
- 两端共用 `@repo/types/page`。Web 在构造 CMS 请求时编码一次。已有不合规地址需由编辑者在重新发布前修改，系统不会批量改写现有数据。
- 首页和内容页使用页面标题与站点名生成标题，canonical 只包含公开地址和规范路径。草稿预览设置 `noindex, nofollow`，未发布首页的引导页设置 `noindex`。

### 发布与刷新

Web 按请求渲染页面，构建时无需启动 CMS。为保留缺页和服务异常的 HTTP 状态，前台关闭预渲染页面外壳，使用 Next.js 数据缓存保存 CMS 查询结果。页面及缺页结果每 30 秒可重新验证，站点设置每 60 秒可重新验证。到期后由访问触发后台更新，首次访问可能仍读到上一次的结果。预览请求不缓存。

CMS 请求超时时间为 5 秒。网络错误、服务异常和无效响应不会作为缺页写入缓存。冷缓存下页面读取失败返回 HTTP 500，提供重新加载按钮。站点名读取失败时只在当前渲染使用默认值。

CMS 在 PostgreSQL 事务内合并受影响的标签，提交成功后通知 Web，回滚时丢弃。仅保存草稿不刷新公开页面。正文更新只刷新对应页面。首次发布、改名、撤稿和删除会覆盖相关的新旧公开地址，并刷新全部页面缓存以更新其他页面内的链接。修改或删除媒体也会刷新全部页面缓存。Web 收到有效通知后立即使对应缓存过期。站点设置单独刷新。

通知单次超时 1 秒，网络故障、HTTP 429 或 5xx 最多再试两次。通知失败不会回滚已提交的内容。重试在当前进程内执行，进程中断或重试耗尽时依赖定时重新验证。多实例部署需要协调各 Web 实例的缓存失效。

## 扩展一个 Block

1. 在 `apps/cms/src/blocks/` 新增 Block 配置，并加入 `Pages` 的 `content.blocks`，重新运行 `generate:types`（涉及 Admin 组件时还要 `generate:importmap`）。
2. 在 `packages/types/src/index.ts` 增加对应 DTO 类型并并入 `BlockDTO`。
3. 在 `apps/cms/src/endpoints/dto.ts` 的 `toBlockDTO` 中完成映射。
4. 在 `apps/web/src/components/blocks/` 新建组件，并在 `index.tsx` 的 `BlockRenderer` switch 中加一个 `case`；`default` 的 `never` 检查会让遗漏在 typecheck 阶段暴露。

## 开发约定

- **不要为了版本一致而强行同步两个应用。** CMS 的 Next.js/React 版本跟随 Payload 的兼容范围；Web 独立维护。升级 CMS 时只改 `apps/cms`，升级 Web 时只改 `apps/web`，并分别验证。
- **跨应用只通过 HTTP API 和共享 DTO 交互。** Web 不应导入 `apps/cms` 的源码、`payload.config`、`@payload-config` 或 Payload 内部类型。
- **不要提交凭据或生成物之外的本地配置。** 密钥放入未被跟踪的 `.env` 文件，示例值只放在 `.env.example`。
- **修改 Payload 集合后重新生成类型。** 如果变更影响前台 DTO，需要同步更新契约并通过两端检查。
- **开发全过程应保持 SEO / GEO 友好 。**
