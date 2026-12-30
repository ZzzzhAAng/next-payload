# next-payload

这是一个基于 pnpm workspace 的企业内容网站框架。`apps/cms` 负责内容管理与内容 API，`apps/web` 是独立的前台应用。

## 技术栈

| 位置 | 主要技术 |
| --- | --- |
| 仓库根 | pnpm workspace、Node.js 26、TypeScript |
| `apps/cms` | Payload 3.97、Next.js 16.4.6、React 19.2.9、PostgreSQL、Lexical、Sharp |
| `apps/web` | Next.js 16.5.3、React 19.3.1、App Router、Tailwind CSS 4 |

两个应用分别锁定 Next.js 和 React 版本。CMS 跟随 Payload 的兼容范围，Web 可以独立升级。

## 项目结构

```text
.
├── apps/
│   ├── cms/                    # Payload 管理端、REST/GraphQL API 和 CMS 容器配置
│   │   ├── src/blocks/         # Pages 的 10 类可组合区块
│   │   ├── src/collections/    # Users、Media、Pages、Posts、Categories
│   │   ├── src/fields/         # 图片、链接和 SEO 共享字段
│   │   ├── src/endpoints/      # DTO 端点与映射
│   │   ├── src/globals/        # SiteSettings
│   │   ├── src/migrations/     # 提交入库的 PostgreSQL migrations
│   │   ├── src/utilities/      # revalidate web 等工具
│   │   ├── src/payload.config.ts
│   │   └── tests/              # 集成测试、后台 E2E 和跨应用发布测试
│   └── web/                    # 独立前台：按 DTO 渲染 CMS 内容
│       └── src/
│           ├── app/            # /zh、/en、搜索发现文件、/api/revalidate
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

前台通过 HTTP 读取内容和版本号。CMS 在发布事务中更新版本号，提交后可通知前台清理缓存。

```text
apps/web ──HTTP API（DTO 端点）──> apps/cms（Payload）──> PostgreSQL
                                     ├── /admin
                                     ├── /api/*
                                     └── /api/graphql
```

Web 在 `apps/web/src/lib/api.ts` 中请求 CMS 的 DTO 端点。`@repo/types/schema` 用 Zod 定义运行时校验规则，`@repo/types` 从这些规则推导公共 DTO 类型。前台不依赖 Payload。

## 开始使用

### 环境要求

- Node.js `>= 26.13.1`（根目录的 `engines.node` 要求）
- pnpm 11.x，仓库锁定 `pnpm@11.29.1`
- PostgreSQL 18，本地默认使用 `127.0.0.1:5432` 上的 `payload` 数据库。可用 Docker Compose 启动
- 首次安装依赖和浏览器需要网络。Web 构建会从 Google Fonts 下载 Geist 字体

以下命令均从仓库根目录执行。在全新检出中按锁文件安装依赖。

```bash
pnpm install --frozen-lockfile
```

### 1. 配置环境变量

```bash
cp -n apps/cms/.env.example apps/cms/.env
cp -n apps/web/.env.example apps/web/.env.local
```

`-n` 会保留已有文件。首次配置请编辑 `apps/cms/.env`，核对本地数据库连接并填写密钥。

```dotenv
POSTGRES_PASSWORD=payload_local_dev
DATABASE_URL=postgres://payload:payload_local_dev@127.0.0.1:5432/payload
PAYLOAD_SECRET=<替换为长随机字符串>
```

用 `openssl rand -hex 32` 生成 `PAYLOAD_SECRET` 并替换占位符。修改 `POSTGRES_PASSWORD` 时同步更新 `DATABASE_URL` 和 `TEST_DATABASE_URL`。使用已有数据库时，以已有凭据为准。`.env` 和 `.env.local` 已被 Git 忽略，请勿提交真实凭据。

将 CMS 的 `WEB_URL` 设为前台地址（本地默认 `http://localhost:3001`），让编辑人员能从后台打开预览。启用提交后的刷新通知时，另生成一串随机值，填入两端的 `REVALIDATE_SECRET` 并重启应用。留空时 Web 仍会按内容版本号读取最新版本。

两端的 `MEDIA_ORIGIN` 应指向浏览器和图片优化器都能访问的公开媒体服务，例如 `http://localhost:3000`。只填协议、主机和端口。Web 可单独通过内网 `PAYLOAD_API_URL` 访问 CMS。部署前请将 Web 的 `SITE_URL` 改为前台的正式公开地址，例如 `https://www.example.com`。

### 2. 启动本地数据库

```bash
docker compose --env-file apps/cms/.env -f apps/cms/docker-compose.yml up -d --wait
```

该配置只启动 PostgreSQL 18，数据保存在 `postgres-data` 命名卷中。Compose 从 `apps/cms/.env` 读取 `POSTGRES_PASSWORD`。本机已有 PostgreSQL 时可跳过此步。若需另开端口，设置 `POSTGRES_PORT` 并同步调整两个数据库连接串。

### 3. 启动开发服务

```bash
pnpm dev
```

也可以分别启动两个应用。

```bash
pnpm dev:cms   # 仅 CMS
pnpm dev:web   # 仅 Web
```

开发服务默认使用以下地址。

| 服务 | 地址 |
| --- | --- |
| Payload 管理端 | http://localhost:3000/admin |
| REST API | http://localhost:3000/api |
| GraphQL | http://localhost:3000/api/graphql |
| Web 前台 | http://localhost:3001 |

首次启动且 `users` 集合为空时，访问 `/admin` 创建首个管理员。在 Pages 中创建 slug 为 `home` 的页面，添加 Hero 并发布，在前台 `/zh` 检查标题和内容。

### 4. 搭建资讯栏目和企业首页

1. 在 Categories 新建栏目，填写标题和单段 slug，例如 `events`。在 Posts 新建文章，填写标题、全站唯一的文章 slug、栏目和富文本正文，可选填封面与摘要。
2. 保存草稿后用后台 Preview 查看。发布后访问 `/zh/posts`、`/zh/posts/events` 和 `/zh/posts/events/文章地址`。栏目和文章均按 `sortOrder` 从小到大排列。同序文章按发布时间、ID 倒序。`publishedAt` 首次发布时自动填写，手动选择未来日期也不会延迟公开。
3. 在 Site Settings 配置站点名、描述、Logo、默认分享图和主导航。每个一级菜单可添加二级菜单。页脚可放链接、版权、邮箱、电话、地址和社交媒体。链接使用站内根路径或完整 HTTP(S) 地址。手填链接在目标改名后需由编辑人员更新。
4. 在 Pages 拖动区块顺序。首页可以组合 Hero、富文本、图片、视频、卡片网格、统计数据、行动引导、文章列表、联系表单和常见问题。文章列表可限制为单个栏目，留空显示全部栏目，数量可选 1–12。
5. 在页面或文章的中英文 SEO 与分享字段中配置标题、描述、分享图片和禁止索引选项。留空时使用内容标题与站点名、文章摘要或站点描述。分享图按内容设置、文章封面、站点默认图片的顺序选取。

**停用栏目**　先移走已发布的文章并调整中英文文章列表区块，再在 Categories 勾选「归档」。归档栏目保留 ID 和 slug，从公开栏目、计数和编辑器选项中隐藏。草稿及历史引用仍然保留。恢复关联版本前请先取消归档，或在草稿中改用其他栏目再发布。只要仍有当前或历史引用，删除就会返回 HTTP 409。

**清理媒体**　页面、文章、草稿、历史版本或站点设置仍在使用的文件不能删除。检查范围包括中英文图片、富文本上传、封面、海报、分享图、Logo，以及链接和视频字段内以 `/api/media/file/` 开头的路径和对应媒体来源的完整地址。外部地址和自由文本不跟踪。替换同名文件会保留媒体 ID，历史版本也会指向替换后的文件。需要保留原文件时请另行上传。

视频区块使用浏览器可播放的直链，支持海报。使用 CMS 媒体库时填写浏览器可访问的完整文件地址。联系表单在浏览器校验姓名、邮箱和留言，生成邮件草稿并打开访客的邮件应用。访客需要自行确认发送，站点不保存留言或代发邮件。

### 5. 编辑中英文版本

同一条页面或文章共用地址、发布状态和版本记录。原有的 `title`、`content`、`body`、`excerpt` 和 `seo` 维护中文，对应英文使用 `titleEn`、`contentEn`、`bodyEn`、`excerptEn` 和 `seoEn`。页面两种语言可独立安排区块。文章共用封面、栏目、排序和发布时间。栏目名、站点名、描述、菜单文字、页脚文案和地址有英文选项，留空时使用中文。

- **编辑与发布**　在后台预览打开中文版本，通过页头切换语言检查英文草稿。发布时会同时发布两种语言的当前草稿，恢复历史版本也会同时恢复该版本的两种语言。审核时请核对两份内容。
- **缺少译文**　英文标题和非空英文正文齐全后，英文详情才展示译文。未完成时，英文地址展示中文原文和翻译提示，设置 `noindex`，canonical 指向中文地址。英文列表卡片使用原文。只有标题、空段落、失效的图片引用或无法解析的上传节点均不算有效正文。中文正文为空时也不收录中文地址。
- **索引控制**　中英文分别配置禁止索引。禁止索引的版本仍可公开访问。草稿仅供授权预览。站点地图、`llms.txt` 和 hreflang 排除未完成或禁止索引的语言版本。

### 数据库变更

开发模式下 Payload 使用 schema push 同步本地表。生产环境使用 `apps/cms/src/migrations/` 中的迁移，容器启动时不会自动执行。首次迁移使用空库，升级已有站点时先备份并核对迁移历史。

**从 `v0.1.0` 升级前请检查 `posts` 路径。** 文章模块占用 `/posts`。如果已有页面或其最新草稿使用该 slug（忽略大小写），增量迁移 `20261229_063705_articles_and_site` 会中止。请在旧版本调整冲突的页面和草稿并更新相关链接，再执行迁移。开发态自动同步表结构时也请先完成此检查。回退此迁移会移除新增的文章、栏目、区块和设置字段，已有新内容时请先保留完整备份。

**升级到双语版本**　先在备份副本上演练。迁移 `20261230_070114_bilingual` 检查当前页面及最新草稿是否占用 `zh`、`en`、`robots.txt`、`sitemap.xml` 或 `llms.txt`，忽略大小写。若有冲突，请先在旧版本调整路径。开发库使用 schema push 前也要检查。迁移保留旧标题、正文区块路径、历史版本、媒体和站点设置，新增英文列初始为空。完成后分别核对发布版本、最新草稿和一个历史版本的标题、区块顺序及图片引用。

**升级栏目归档与缓存**　迁移 `20261230_081428_category_archive` 增加 `categories.archived`，已有栏目默认保持公开。先执行迁移，再更新全部 CMS 实例，最后更新 Web。旧 CMS 写入时不会更新内容版本号，混用期间请暂停编辑。回退前先核对归档栏目，存在归档记录时迁移会拒绝回退，以免旧版本重新公开这些栏目。

**回退双语版本**　先暂停写入并备份当前数据库和媒体。旧版只识别单段页面路径，存在多层页面或最新草稿时回退会中止。回退会移除英文列和当前及历史版本的英文区块。需要保留迁移后的译文时请保存完整快照。`migrate:down` 会回退整个最近批次，仅在确认该批次只含本次迁移的副本中演练。正式回退优先一并恢复配套的应用、数据库和媒体备份。

```bash
pnpm --filter @repo/cms migrate:status
pnpm --filter @repo/cms migrate
```

修改集合配置后，用 `pnpm --filter @repo/cms migrate:create <name>` 生成迁移，检查 SQL 并一并提交。开发库若已由 schema push 建表，请另建空库演练首版迁移，避免重复建表或清空开发数据。

## 部署 CMS 和 Web

1. 使用同一份已验收的代码。为 Web 配置 `PAYLOAD_API_URL`、`SITE_URL`、`MEDIA_ORIGIN` 和刷新密钥。构建前确认公开媒体来源，修改后重新构建 Web。
2. 构建 CMS 镜像和 Web。Web 构建无需连接 CMS。

```bash
docker build -f apps/cms/Dockerfile -t next-payload-cms .
pnpm --filter @repo/web build
```

3. 备份数据库和媒体卷，记录旧镜像、Web 版本和配置。在有完整依赖的部署环境中，向进程注入目标 `DATABASE_URL` 和 `PAYLOAD_SECRET`，按上节执行迁移。确认数据库地址从迁移进程和 CMS 容器内均可达。
4. 启动 CMS。以下命令从当前终端已导出的环境变量传值，使用默认上传目录和持久卷。

```bash
docker run --rm -p 3000:3000 \
  -e DATABASE_URL -e PAYLOAD_SECRET -e MEDIA_ORIGIN \
  -e WEB_URL -e REVALIDATE_SECRET \
  -v cms-media:/app/apps/cms/media \
  next-payload-cms
```

5. 在另一个终端或服务进程执行 `pnpm --filter @repo/web start`，默认端口为 3001。先限制管理端访问并创建首个管理员，再验证站点设置、图片、预览和发布。预热内容页后改名，确认新地址立即返回 200，旧地址返回 404。
6. 切换流量前检查 HTTPS 和反向代理配置。若需回退，暂停写入并保留当前快照。核对旧应用与现有数据结构的兼容性，必要时一起恢复迁移前的数据库及媒体，再切回对应版本并复查页面和图片。

容器中的 `localhost` 指向容器自身。按部署网络选择数据库服务名或可达的宿主机地址。`WEB_URL` 要能从 CMS 访问，`MEDIA_ORIGIN` 要能从 Web 图片优化器和浏览器访问。当前登录预览依赖共享 Cookie 的主机名，分域部署前需要单独验证。

## 环境变量

| 位置 | 变量 | 用途 |
| --- | --- | --- |
| `apps/cms/.env` | `DATABASE_URL` | PostgreSQL 连接串，Payload 必需 |
| `apps/cms/.env` | `POSTGRES_PASSWORD` | Compose 初始化本地 PostgreSQL 的密码，需与 `DATABASE_URL` 保持一致 |
| `apps/cms/.env` | `PAYLOAD_SECRET` | Payload 登录和令牌签名密钥，Payload 必需 |
| `apps/cms/.env` | `CMS_MEDIA_DIR` | 可选，上传目录，默认是 CMS 工作目录下的 `media`。自定义时使用有写权限的绝对路径，并同步调整卷挂载 |
| `apps/web/.env.local` | `PAYLOAD_API_URL` | Web 访问 CMS DTO API 的基地址（含 `/api`） |
| `apps/cms/.env` + `apps/web/.env.local` | `MEDIA_ORIGIN` | 公开媒体地址，两端保持一致。变更后重建 Web 的图片来源配置 |
| `apps/web/.env.local` | `SITE_URL` | 前台公开来源，用于 canonical、hreflang、Open Graph、JSON-LD 与发现文件。缺失或无效时省略公开绝对地址，发现文件返回 503 |
| `apps/web/.env.local` | `SITE_LANGUAGE` | 中文页面的 HTML 语言标签，默认 `zh-CN`。英文页使用 `en` |
| `apps/cms/.env` | `TEST_DATABASE_URL` | 独立的本机 PostgreSQL 测试库。跨应用发布测试还需要该连接用户有 `CREATEDB` 权限 |
| `apps/cms/.env` | `CMS_E2E_PORT` | 后台 E2E 服务的独立端口，默认 `3100` |
| `apps/cms/.env` | `WEB_URL` | Web 前台地址，用于后台预览和调用 `/api/revalidate` |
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
| `pnpm --filter @repo/cms test:e2e` | 运行 CMS 后台 E2E 测试，需先安装 Playwright 浏览器 |
| `pnpm --filter @repo/cms test:publishing` | 用两端生产构建、临时 PostgreSQL 数据库和 Chromium 验证发布与恢复 |
| `pnpm --filter @repo/cms generate:types` | 根据 Payload 配置重新生成 `src/payload-types.ts` |
| `pnpm --filter @repo/cms generate:importmap` | 重新生成 Payload Admin import map |
| `pnpm --filter @repo/cms migrate` | 应用尚未执行的 migration |
| `pnpm --filter @repo/cms migrate:create <name>` | 按当前配置生成新的 migration |
| `pnpm --filter @repo/cms migrate:status` | 查看 migration 状态 |

修改 `apps/cms/src/collections/` 或 `payload.config.ts` 后，应重新运行 `generate:types`。如果改动了自定义 Admin 组件，还要重新运行 `generate:importmap`。不要手工编辑生成的 `payload-types.ts` 和 `importMap.js`。

## 测试和干净安装验收

### 准备独立测试库

在全新检出中完成上面的冻结安装、环境配置和数据库启动。验收期间无需运行 `pnpm dev`。`TEST_DATABASE_URL` 只接受回环地址、以 `_test` 或 `_e2e` 结尾的库名和无查询参数的连接串。以下命令按 Compose 默认配置创建空库，已有专用库时跳过 `createdb`。密码或端口有变化时同步修改连接串。

```bash
docker compose --env-file apps/cms/.env -f apps/cms/docker-compose.yml exec -T postgres createdb -U payload payload_test
export TEST_DATABASE_URL=postgres://payload:payload_local_dev@127.0.0.1:5432/payload_test
DATABASE_URL="$TEST_DATABASE_URL" pnpm --filter @repo/cms migrate
pnpm --filter @repo/cms exec playwright install chromium
```

普通 CMS 测试可直接运行 `pnpm --filter @repo/cms test`。集成测试和后台 E2E 都会覆盖 `DATABASE_URL`，把上传目录设为 `apps/cms/test-results/media` 并关闭开发站刷新通知。后台 E2E 使用专用端口和临时用户，结束时按本次创建的用户 ID 清理。

### 完整验收

在同一终端依次执行。Linux 环境缺少浏览器系统依赖时，将安装命令改为 `pnpm --filter @repo/cms exec playwright install --with-deps chromium`。

```bash
pnpm --filter @repo/cms generate:types
pnpm --filter @repo/cms generate:importmap
git diff --exit-code -- apps/cms/src/payload-types.ts 'apps/cms/src/app/(payload)/admin/importMap.js'
pnpm -r --if-present lint --max-warnings=0
pnpm typecheck
pnpm build
pnpm --filter @repo/web exec node --test tests/content.test.mjs
pnpm --filter @repo/cms test:int
pnpm --filter @repo/cms test:publishing
pnpm --filter @repo/cms test:e2e
docker build -f apps/cms/Dockerfile .
```

`test:publishing` 为每组测试创建临时数据库并执行迁移。它使用临时媒体目录、随机回环端口和一次性密钥启动生产模式的 CMS 与 Web。测试记录 Web 对真实刷新通知的响应，使用 Chromium 检查首次访问、跨栏目移动、分页与计数、草稿预览、首页区块、视频播放和同名换图后的像素，并验证事务回滚和 CMS 重启恢复。双语回归覆盖多层页面、译文补齐、语言切换、预览隔离、分享元数据、升级和回退。发现文件测试先放置 100 篇禁止索引的文章，再放置 1,001 篇双语文章和草稿，检查 2,002 个独立文章地址，并单独统计页面。测试退出时清理临时库、目录和进程。请只在隔离的测试数据库服务上授予建库权限。

Web 内容测试会模拟 503、无效 JSON、字段缺失和旧版中文响应。跨应用测试会主动停止 CMS，也会启动第二个 Web 实例，延迟返回撤稿前的请求并验证下一次访问，还会检查同路径草稿、归档恢复、媒体删除冲突和翻译缺图。此时日志中可能出现连接失败或解析错误。以各测试命令的退出码和测试汇总为准。

`.github/workflows/ci.yml` 在推送到 `main` 或创建、更新拉取请求时执行上述检查。CMS 镜像由独立任务并行构建。

### 常见故障

| 现象 | 排查步骤 |
| --- | --- |
| 发布后仍显示旧内容 | 检查 CMS 日志中的 `[revalidate]`，从 CMS 所在网络确认能到达 `WEB_URL`。401 时核对两端密钥和代理是否保留 `Authorization` |
| 页面返回 404 或 500 | 404 时核对发布状态和 slug。500 时检查 Web 到 `PAYLOAD_API_URL` 的连通性、CMS 日志和迁移状态，服务恢复后直接刷新 |
| 预览失败 | 检查 CMS 登录状态及两端主机名。本地统一使用 `localhost` 或 `127.0.0.1` |
| 图片无法显示 | 核对媒体文件、目录权限和两端 `MEDIA_ORIGIN`，确认代理允许 `/api/media/file/` 并保留 `v` 参数。修改图片来源后重建 Web |
| 测试拒绝启动 | 检查测试库名、端口和用户权限。后台端口冲突时将 `CMS_E2E_PORT` 改为 1024–65535 内除 3000 外的空闲端口。跨应用测试前先完成双端构建 |

## 内容 DTO API

`apps/web` 通过下列端点读取内容，返回类型由 `@repo/types` 维护。除版本号和发现接口外均可传 `lang=zh` 或 `lang=en`。省略时返回中文并保留无前缀的旧式站内链接。页面和文章详情带有实际正文语言 `contentLanguage` 和允许索引的语言列表 `indexableLanguages`。

| 端点 | 响应 | 说明 |
| --- | --- | --- |
| `GET /api/content-revisions` | `ContentRevisions` | 公开页面、文章和站点设置的版本号，响应禁止缓存 |
| `GET /api/pages/preview/:id` | `PageDTO` | 登录后按 ID 读取最新版本，尚未填写路径的草稿也能预览 |
| `GET /api/pages/slug/:slug` | `PageDTO` | 默认返回已发布页面，登录后可加 `?draft=true` 读取草稿 |
| `GET /api/pages/by-path?slug=about%2Fteam&lang=en` | `PageDTO` | 多层路径通过查询参数传入，支持登录预览 |
| `GET /api/discovery?kind=posts&after=100` | `DiscoveryBatch` | `kind` 取 `pages` 或 `posts`。首批省略 `after`，后续传上批 `next`，直至 `next` 为 `null`。空的 `entries` 不代表已读完 |
| `GET /api/globals/site-settings/dto` | `SiteSettingsDTO` | 站点信息、导航、页脚、Logo 和默认分享图 |
| `GET /api/categories/counts` | `CategoryCountDTO[]` | 按栏目顺序返回已发布文章计数，含空栏目 |
| `GET /api/posts/list?category=events&page=1&limit=9` | `PostListDTO` | 可省略栏目。默认每页 9 篇，支持 1–50 篇。返回 `docs`、`page`、`totalPages` 和 `totalDocs` |
| `GET /api/posts/slug/:category/:slug` | `PostDTO` | 已发布文章详情，校验当前栏目，改名、移动或撤稿后旧地址返回 404 |
| `GET /api/posts/preview/:id` | `PostDTO` | 登录后按 ID 读取最新版本，未登录或文章不存在时返回 404 |

公开内容接口对编辑者和匿名访客都只返回已发布版本。文章列表忽略草稿参数。预览响应带有 `private, no-store`，未填写的标题、Hero 标题和富文本 HTML 使用空字符串。页面使用 `/{lang}/preview?type=page&id=...`，文章使用 `/{lang}/preview?type=post&id=...`。旧页面链接 `/{lang}/preview?slug=...` 只在路径唯一时可用，匹配到多个草稿时返回 404。Web 预览只转发 `payload-token`，当前要求两个应用共享登录 Cookie 的主机名。本地开发请统一使用 `localhost` 或统一使用 `127.0.0.1`。

### 富文本和媒体

- `RichTextSectionBlockDTO.html` 在 CMS 生成。内部链接只允许选择 Pages，已发布目标使用规范路径。目标缺失、撤稿或地址无效时保留原有文字与格式。编辑器禁用 relationship 节点。
- Hero 和 MediaBlock 只接受 JPEG、PNG、WebP、AVIF、GIF。历史非图片引用及已删除的图片在 DTO 中返回 `null`。富文本的非图片附件仍可作为链接打开。
- `MediaDTO.url` 和富文本上传节点共用 `MEDIA_ORIGIN`，并携带媒体更新时间生成的 `v` 参数，覆盖同名文件后图片缓存会使用新地址。未配置时 CMS 使用请求来源，Web 使用 `PAYLOAD_API_URL` 的来源。Web 只优化配置来源下的 `/api/media/file/**`。

### 页面地址

- 首页为 `/zh` 和 `/en`，对应 `home`。`/` 和 `/home` 永久跳转到 `/zh`，`/en/home` 跳转到 `/en`。尚未创建首页时显示禁止索引的创建引导。
- 页面用 `about/team` 这样的未编码相对路径保存。前台访问 `/zh/about/team` 或 `/en/about/team`。路径总长至多 200 个 UTF-16 代码单元。各段允许中文、字母、数字、连字符、下划线、非开头的句点和内部空格。不得包含空段、百分号、首尾空格、语言前缀或系统保留路径。链接按段编码一次。
- 栏目和文章各使用单段 slug。列表为 `/{lang}/posts` 和 `/{lang}/posts/<category>`，支持 `?page=2`，详情为 `/{lang}/posts/<category>/<slug>`。空栏目第一页返回 200。无效栏目、页码、改名、撤稿和删除后的旧路径返回 404。
- 无前缀的有效内容地址用 HTTP 308 跳转到中文地址，并保留查询参数。语言切换沿用路径和查询参数。站内导航、卡片、按钮与富文本自动补当前语言。显式语言前缀、媒体链接、外部链接保持原目标。只有通过 CMS 关系选择的页面链接能自动跟随改名。

### 搜索与分享

设置 Web 的 `SITE_URL` 为公开来源。页面输出标题、描述、canonical、允许索引语言的 hreflang 和 Open Graph 信息。存在可索引中文时 `x-default` 指向中文。JSON-LD 包含网站、组织、面包屑和文章信息。预览页设置 `noindex, nofollow`，不输出公开规范链接。

`/sitemap.xml` 和 `/llms.txt` 每次按主键游标分批读取已发布页面和文章，每批 100 条，无固定总条数上限。`/robots.txt` 标记预览与 API 路径，并声明站点地图地址。发现数据读取失败时返回 HTTP 503 并禁止缓存，避免以残缺目录覆盖正常结果。

### 发布与刷新

Web 按请求渲染，构建时无需启动 CMS。每次渲染在读取内容缓存前请求一次 `/api/content-revisions`，由布局、元数据和正文共用。Next.js 缓存键包含契约版本、请求 URL（含路径和语言）及对应的内容版本号。旧请求即使在发布后才完成，也只能写入旧版本的缓存，缺页结果也遵循同一规则。预览始终直读 CMS。

页面和文章每 30 秒、站点设置每 60 秒可按需重新验证。版本号变动时立即换用新缓存键。所有 Web 实例需要从同一份已提交数据读取版本号和内容，反向代理应遵守 `no-store`。这会增加一次轻量 CMS 请求，版本服务故障时即便已有内容缓存也会返回错误。

CMS 请求超时为 5 秒。Web 校验所有 DTO 的结构和嵌套字段，公开详情还校验状态、路径和语言。无效响应不会写入缓存。内容读取失败时返回 500，站点设置失败时只在当前渲染使用默认值，发现文件生成失败时返回 503。旧 CMS 的版本接口若返回 404，Web 暂停持久缓存。旧详情同时缺少两项语言字段时按中文处理，英文地址禁止索引。仅缺一项时视为异常。

CMS 在写入事务中更新 `payload_kv` 内的页面、文章或站点设置版本号，并合并待通知的标签。提交后发送通知，回滚时一并撤销版本变更和通知。仅保存草稿不会刷新公开内容。

| 操作 | 刷新范围 |
| --- | --- |
| 编辑页面正文 | 更新页面版本号，所有页面按需重读。通知仍携带对应页面标签 |
| 发布页面、改名、撤稿或删除 | 新旧地址及引用内部链接的页面和文章详情 |
| 文章发布、编辑、跨栏目移动、撤稿或删除 | 文章详情、所有分页列表、栏目计数及页面中的文章列表区块，共用 `posts` 标签 |
| 栏目变更 | 文章与页面，包含页面区块中引用的栏目地址 |
| 修改或删除媒体 | 页面、文章、站点设置 |
| 站点设置变更 | 站点信息、导航、页脚和默认分享信息 |

通知单次超时 1 秒，网络故障、HTTP 429 或 5xx 最多再试两次。通知失败不会回滚内容。未收到通知的 Web 实例在下次渲染时通过版本号切换到新内容。

## 扩展一个 Block

1. 在 `apps/cms/src/blocks/` 新增 Block 配置，并加入 `Pages` 中两种语言共用的 `pageBlocks`，重新运行 `generate:types`（涉及 Admin 组件时还要 `generate:importmap`）。
2. 在 `packages/types/src/schema.ts` 的 `blockSchema` 中增加区块校验规则，`BlockDTO` 会自动包含新类型。
3. 在 `apps/cms/src/endpoints/dto.ts` 的 `toBlockDTO` 中完成映射，在 `endpoints/language.ts` 中定义正文有效条件。新增媒体或栏目字段时，同步更新 `utilities` 下的引用检查与回归测试。
4. 在 `apps/web/src/components/blocks/` 新建组件，并在 `index.tsx` 的 `BlockRenderer` switch 中加一个 `case`；`default` 的 `never` 检查会让遗漏在 typecheck 阶段暴露。

## 开发约定

- **不要为了版本一致而强行同步两个应用。** CMS 的 Next.js/React 版本跟随 Payload 的兼容范围；Web 独立维护。升级 CMS 时只改 `apps/cms`，升级 Web 时只改 `apps/web`，并分别验证。
- **跨应用只通过 HTTP API 和共享 DTO 交互。** Web 不应导入 `apps/cms` 的源码、`payload.config`、`@payload-config` 或 Payload 内部类型。
- **不要提交凭据或生成物之外的本地配置。** 密钥放入未被跟踪的 `.env` 文件，示例值只放在 `.env.example`。
- **修改 Payload 集合后重新生成类型。** 如果变更影响前台 DTO，需要同步更新契约并通过两端检查。
- **开发全过程应保持 SEO / GEO 友好 。**
