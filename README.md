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
│   └── types/                  # @repo/types：CMS 与前台共享的 DTO 契约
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

要在内容变更后立即刷新缓存，请在 `apps/cms/.env` 和 `apps/web/.env.local` 中设置相同的 `REVALIDATE_SECRET`，并将 CMS 的 `WEB_URL` 指向前台（默认 `http://localhost:3001`）。Web 使用带标签的 `fetch` 缓存公开内容。如果没有收到 CMS 通知，一小时后的下一次请求会触发后台刷新。草稿预览不使用缓存。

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

### 旧页面双语升级与恢复

暂停写入，备份数据库和媒体目录，先在副本演练。用 `pnpm --filter @repo/cms migrate:status` 核对迁移记录。仅通过 schema push 建表或记录与实际结构不符的库需先核对差异，避免重复建表或清库。

确认旧站正文为中文后，从仓库根目录执行以下命令。首次升级会保留站点名、页面和各历史版本的标题及区块。英文标题暂用原题，缺英文正文的旧页会设置英文 `noindex`。

```bash
pnpm --filter @repo/cms migrate
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f apps/cms/scripts/legacy-page-report.sql
```

已执行原版双语迁移的库应保留迁移记录。新增迁移会修复旧正文路径，若旧正文与中文正文并存，会中止并列出冲突 ID。先核对两组区块再重试。报告列出可能缺失标题的页面和版本（含空标题草稿）及待确认的英文 `noindex` 页面。

<details>
<summary>仅在原版迁移已删除标题时，从升级前备份恢复</summary>

将同一站点升级前的备份恢复到独立数据库，用 `LEGACY_DATABASE_URL` 指向该副本，`DATABASE_URL` 指向待修复库。确认两库身份后使用 PostgreSQL 18 的 `psql` 执行。CSV 可能含未发布标题，核验后清理输出的临时目录。

```bash
(
  set -eu
  umask 077
  scripts="$PWD/apps/cms/scripts"
  workdir="$(mktemp -d)"
  echo "$workdir"
  cd "$workdir"
  psql "$LEGACY_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
    -c "\copy (SELECT id,slug,created_at,title FROM pages) TO 'legacy-pages.csv' WITH (FORMAT csv, HEADER)"
  psql "$LEGACY_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
    -c "\copy (SELECT id,parent_id,version_slug,created_at,version_title FROM _pages_v) TO 'legacy-versions.csv' WITH (FORMAT csv, HEADER)"
  psql "$DATABASE_URL" -X -f "$scripts/restore-legacy-titles.sql"
  psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f "$scripts/legacy-page-report.sql"
)
```

脚本按页面 ID 和版本 ID 分别补空标题，创建时间、slug 或版本父记录不一致时整批中止。没有可靠备份时保留缺失清单，交由编辑核对。

</details>

恢复写入前核对站点设置、公开页、草稿预览、历史版本和媒体，并刷新 Web 缓存。双语数据可能无法无损回退，生产回滚请使用配套的应用、数据库和媒体备份。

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

`apps/cms/Dockerfile` 使用 Next.js standalone 输出和仓库根构建上下文。Linux 上若没有 `host.docker.internal`，请把 `DATABASE_URL` 中的主机改为容器可访问的宿主机地址或数据库服务地址。媒体上传目录通过 `cms-media` 卷持久化。

容器不会自动执行数据库迁移：部署前在部署流水线中用目标 `DATABASE_URL`、`PAYLOAD_SECRET`，从仓库根目录执行 `pnpm --filter @repo/cms migrate`，再启动容器。

## 环境变量

| 位置 | 变量 | 用途 |
| --- | --- | --- |
| `apps/cms/.env` | `DATABASE_URL` | PostgreSQL 连接串，Payload 必需 |
| `apps/cms/.env` | `POSTGRES_PASSWORD` | Compose 初始化本地 PostgreSQL 的密码，需与 `DATABASE_URL` 保持一致 |
| `apps/cms/.env` | `PAYLOAD_SECRET` | Payload 登录和令牌签名密钥，Payload 必需 |
| `apps/web/.env.local` | `PAYLOAD_API_URL` | Web 访问 CMS DTO API 的基地址（含 `/api`） |
| `apps/cms/.env` + `apps/web/.env.local` | `MEDIA_ORIGIN` | 可选，浏览器和图片优化器可访问的媒体源，例如 `https://cms.example.com`，不含 `/api` |
| `apps/cms/.env` | `WEB_URL` | 可选，Web 前台地址；内容变更时用来调用 `/api/revalidate` |
| `apps/cms/.env` + `apps/web/.env.local` | `REVALIDATE_SECRET` | 可选，两端一致的共享密钥，用于鉴权 revalidate 请求 |

CMS 优先使用 `MEDIA_ORIGIN`。未配置时，Railway 部署使用 `https://` 加 [`RAILWAY_PUBLIC_DOMAIN`](https://docs.railway.com/variables/reference)，其他环境沿用请求来源。若代理后的请求来源是 `0.0.0.0` 或内网地址，请显式配置公网媒体源。

Web 在构建时使用 `MEDIA_ORIGIN`，默认取 `PAYLOAD_API_URL` 的来源，只优化该来源下的 `/api/media/file/**`。如果 Web 通过内网访问 CMS 或使用独立媒体域名，请在两端设置相同的 `MEDIA_ORIGIN`。

先部署 CMS 并核对 `/api/pages/slug/home` 返回的图片地址，再构建部署 Web。若仍命中旧内容缓存，可向 Web 的 `POST /api/revalidate` 发送 `{"tags":["pages","posts"]}`，使用 `Authorization: Bearer <REVALIDATE_SECRET>` 鉴权。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 并行启动 CMS 和 Web |
| `pnpm dev:cms` / `pnpm dev:web` | 单独启动 CMS / Web |
| `pnpm build` | 构建全部应用 |
| `pnpm typecheck` | 运行各 workspace 的 TypeScript 检查（web 会先执行 `next typegen`） |
| `pnpm lint` | 运行全部 workspace 的 lint |
| `pnpm --filter @repo/cms test:int` | 运行 CMS 集成测试 |
| `pnpm --filter @repo/cms test:migrations` | 在专用空库验证单语升级、修复、回退和历史版本恢复，需设置 `MIGRATION_TEST_DATABASE_URL` |
| `pnpm --filter @repo/cms test:e2e` | 运行 CMS E2E 测试；需先安装 Playwright 浏览器 |
| `pnpm --filter @repo/cms generate:types` | 根据 Payload 配置重新生成 `src/payload-types.ts` |
| `pnpm --filter @repo/cms generate:importmap` | 重新生成 Payload Admin import map |
| `pnpm --filter @repo/cms migrate` | 应用尚未执行的 migration |
| `pnpm --filter @repo/cms migrate:create <name>` | 按当前配置生成新的 migration |
| `pnpm --filter @repo/cms migrate:status` | 查看 migration 状态 |

修改 `apps/cms/src/collections/` 或 `payload.config.ts` 后，应重新运行 `generate:types`；如果改动了自定义 Admin 组件，还要重新运行 `generate:importmap`。不要手工编辑生成的 `payload-types.ts` 和 `importMap.js`。

安装 Playwright 浏览器：

```bash
pnpm --filter @repo/cms exec playwright install chromium
```

## CI

`.github/workflows/ci.yml` 在推送到 `main` 和发起 pull request 时运行 PostgreSQL 空库迁移、独立旧库升级测试、lint、typecheck、build、CMS 集成测试和 Playwright E2E。

## 内容 DTO API

`apps/web` 读 CMS 只走下面的 DTO 端点（响应类型见 `packages/types/src/index.ts`，`apps/web/src/lib/api.ts` 是 web 侧唯一入口）：

| 端点 | 响应 | 说明 |
| --- | --- | --- |
| `GET /api/pages/slug/:slug` | `PageDTO` | 只返回发布内容；已登录可用 `?draft=true` 读取草稿；不可见或不存在时返回 404 |
| `GET /api/posts/slug/:slug` | `PostDTO` | 同上；`category` 带栏目 slug / 名称 |
| `GET /api/posts/list?category=&page=&limit=` | `PostListDTO` | 已发布文章分页列表，按 publishedAt 倒序 |
| `GET /api/categories/dto` | `CategoryDTO[]` | 全量栏目 + 已发布文章数 `count` |
| `GET /api/globals/navigation/dto` | `NavigationDTO` | 两级导航树 |
| `GET /api/globals/site-settings/dto` | `SiteSettingsDTO` | 站点设置（双语、联系方式、社交链接） |
| `GET /api/sitemap-data` | `SitemapDataDTO` | sitemap 用：已发布 slug / updatedAt / 双语 noindex 标记 |

`/api/posts/list` 与 `/api/categories/dto` 特意用子路径，避免覆盖 Payload 默认 REST 列表路由（后台 relationship 选择器依赖它）。

`RichTextSectionBlockDTO.html` 已由 CMS 转换好。富文本中的上传文件和 `MediaDTO.url` 共用上文配置的媒体源，保留文件版本参数。不要在 Web 侧再引入 Lexical 或 Payload 类型。`RichTextSection` 的编辑器禁用了无法转换为 HTML 的 relationship 节点。

前台默认语言是 `zh`，`/` 以 307 跳转到 `/zh`。`/<locale>`（`zh` 或 `en`）展示 slug 为 `home` 的页面。其他页面使用 `/<locale>/<slug...>`，slug 可含 `/`，例如 `solutions/ai-agent`。资讯栏目使用 `/<locale>/news|insights|updates[/<slug>]`，草稿预览使用 `/<locale>/preview?slug=&type=post|page`。

动态页面和文章详情必须在发送响应头之前校验内容和栏目。缺失内容或栏目不匹配时，`notFound()` 返回 HTTP 404。Web 关闭了 Cache Components，避免[提前发送 200 状态](https://nextjs.org/docs/app/api-reference/file-conventions/loading#status-codes)。修改渲染或加载配置后，请在生产构建上复测状态码和错误页。

测试：`tests/int/contract.int.spec.ts` 断言所有 DTO 端点的响应形状与 `@repo/types` 一致（key 列表用 `expectTypeOf` 与类型绑定）；`tests/e2e/publishing.e2e.spec.ts` 覆盖 草稿→发布→前台可见→metadata/sitemap→修改后 revalidate→删除 的闭环。

## 搜索引擎与 AI 抓取

在 Web 环境中设置 `NEXT_PUBLIC_SITE_URL` 作为公开站点地址。页面用 `generateMetadata` 读取各语言的 SEO 字段，生成标题、描述、canonical、hreflang 和 Open Graph 元数据。标题和描述缺失时使用内容标题或站点设置。首页、文章页和栏目页还会输出 JSON-LD。

| 站点入口 | 用途 | 数据来源 |
| --- | --- | --- |
| `/sitemap.xml` | 供搜索引擎发现各语言的页面和文章，排除标记为 `noindex` 的语言版本 | CMS 的 `/api/sitemap-data` |
| `/robots.txt` | 通用爬虫和指定 AI 爬虫均排除 `/api/`、`/zh/preview`、`/en/preview`，并声明站点地图地址 | `apps/web/src/lib/crawlers.ts` 和站点地址 |
| `/llms.txt` | 提供双语简介及 Markdown 链接，每个语言版本单列一项 | `apps/web/src/lib/geo/llms.ts` 汇总站点设置、栏目、最新 20 篇文章及导航 |

页面元数据与 JSON-LD 位于 `apps/web/src/lib/seo/`，站点地址由 `apps/web/src/lib/site-url.ts` 统一生成。抓取规则仅用于告知爬虫，预览和 API 仍需独立鉴权。

运行 `pnpm --filter @repo/web discovery:snapshot` 会从本地 Web 服务读取这三个入口，覆盖 `docs/discovery/` 下的对比快照。可在命令末尾传入目标站点地址，或设置 `DISCOVERY_BASE_URL`。用 `git diff -- docs/discovery/` 核对域名、链接和抓取规则。线上服务不读取这些快照。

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
