# SpatialVerse 新站建设规划文档

> 版本：v1.0 · 2026-12-24  
> 技术栈：Next.js 16 (apps/web) + Payload CMS 3 (apps/cms) + PostgreSQL  
> 决策已确认：Logo 复用 CDN、信息发布三路径独立、双语 URL 路径前缀方案

---

## 一、已确认的决策

| 决策项 | 结论 |
|--------|------|
| Logo 来源 | 复用 `//qhstaticssl.kujiale.com` CDN 地址，不内嵌本地资产 |
| 信息发布 URL | 三条独立路径：`/news`、`/insights`、`/updates` |
| 双语策略 | URL 路径前缀：`/zh/...`（中文）、`/en/...`（英文） |
| 默认语言 | `/` 重定向至 `/zh`，不设无前缀的"主站" |
| CMS 内容语言 | 每个 Page / Post 在同一条目内维护中英两套字段 |

---

## 二、站点结构与 URL 映射

### 2.1 迁移自原站的页面

| 中文名 | `/zh/` 路径 | `/en/` 路径 | CMS 类型 |
|--------|-------------|-------------|----------|
| 首页 | `/zh` | `/en` | Page (slug: home) |
| 解决方案总览 | `/zh/solutions` | `/en/solutions` | Page |
| ↳ 智能体感知 | `/zh/solutions/ai-agent` | `/en/solutions/ai-agent` | Page |
| ↳ AIGC | `/zh/solutions/aigc` | `/en/solutions/aigc` | Page |
| ↳ 机器人仿真 | `/zh/solutions/robotic-simulation` | `/en/solutions/robotic-simulation` | Page |
| ↳ 产品可视化推广 | `/zh/solutions/product-visualization` | `/en/solutions/product-visualization` | Page |
| ↳ XR | `/zh/solutions/xr` | `/en/solutions/xr` | Page |
| 核心能力 | `/zh/core-competency` | `/en/core-competency` | Page |
| ↳ 学术研究 | `/zh/core-competency/papers` | `/en/core-competency/papers` | Page |
| 关于我们 | `/zh/about` | `/en/about` | Page |

### 2.2 新增信息发布页面

| 中文名 | `/zh/` 路径 | `/en/` 路径 | CMS 类型 |
|--------|-------------|-------------|----------|
| 新闻发布（列表） | `/zh/news` | `/en/news` | 自动生成 |
| 新闻发布（详情） | `/zh/news/[slug]` | `/en/news/[slug]` | Post (category: news) |
| 行业资讯（列表） | `/zh/insights` | `/en/insights` | 自动生成 |
| 行业资讯（详情） | `/zh/insights/[slug]` | `/en/insights/[slug]` | Post (category: insights) |
| 最新动态（列表） | `/zh/updates` | `/en/updates` | 自动生成 |
| 最新动态（详情） | `/zh/updates/[slug]` | `/en/updates/[slug]` | Post (category: updates) |

### 2.3 SEO 辅助路由

| 路径 | 说明 |
|------|------|
| `/sitemap.xml` | 动态生成，包含所有语言版本 |
| `/robots.txt` | 允许 AI 爬虫，指向 sitemap |
| `/llms.txt` | GEO 专用，纯文本站点摘要 |

---

## 三、前端目录结构（apps/web/src/）

```
app/
  layout.tsx                       ← 根布局，只含 <html>/<body>，无导航
  page.tsx                         ← redirect → /zh
  sitemap.ts                       ← 动态 sitemap
  robots.ts                        ← robots.txt
  llms.txt/
    route.ts                       ← GEO 纯文本路由
  api/
    revalidate/route.ts            ← 现有，保持不变

  [locale]/                        ← locale: zh | en
    layout.tsx                     ← 语言 shell：导航 + footer，读 Navigation & SiteSettings
    page.tsx                       ← 首页 (slug: home)
    [slug]/
      page.tsx                     ← 通用页面（solutions/* / about / core-competency/*）
    news/
      page.tsx                     ← 新闻列表，支持 ?page= 分页
      [slug]/page.tsx              ← 新闻详情
    insights/
      page.tsx                     ← 行业资讯列表
      [slug]/page.tsx              ← 行业资讯详情
    updates/
      page.tsx                     ← 最新动态列表
      [slug]/page.tsx              ← 最新动态详情
    preview/
      page.tsx                     ← 草稿预览（现有，扩展支持 Post 预览）

components/
  blocks/
    HeroBlock.tsx                  ← 现有，扩展双语字段
    RichTextSectionBlock.tsx       ← 现有
    MediaBlock.tsx                 ← 现有
    VideoBlock.tsx                 ← 新增：上传视频 + 外链 embed
    CardGridBlock.tsx              ← 新增：解决方案/功能卡片网格
    StatsBlock.tsx                 ← 新增：数字统计列表（8M+ / 300K+…）
    TestimonialBlock.tsx           ← 新增：客户证言
    CtaBannerBlock.tsx             ← 新增：全宽 CTA 区块
    ContactFormBlock.tsx           ← 新增：联系表单（触发弹窗）
    PostListBlock.tsx              ← 新增：文章卡片列表（供首页预览用）
    index.tsx                      ← 现有，扩展 switch 分支
  nav/
    Header.tsx                     ← 读 Navigation global，含语言切换
    Footer.tsx                     ← 读 SiteSettings global
  post/
    PostCard.tsx                   ← 文章卡片（列表页用）
    PostMeta.tsx                   ← 作者/日期/分类标签
    RelatedPosts.tsx               ← 相关阅读
  seo/
    JsonLd.tsx                     ← 结构化数据注入组件

lib/
  api.ts                           ← 现有 + 新增 getPosts / getPost / getCategories / getNavigation
  i18n.ts                          ← 语言工具函数（locale 类型、label 映射）
```

---

## 四、CMS 目录结构（apps/cms/src/）

### 4.1 新增集合

```
collections/
  Users.ts          ← 现有
  Media.ts          ← 现有
  Pages.ts          ← 现有，扩展双语字段 + seo 字段组
  Posts.ts          ← 新增
  Categories.ts     ← 新增
```

### 4.2 新增 Global

```
globals/
  SiteSettings.ts   ← 现有，扩展：社交链接、footer 文案、联系信息（中英两份）
  Navigation.ts     ← 新增：导航树
```

### 4.3 新增 Blocks

```
blocks/
  Hero.ts                ← 现有，扩展双语字段
  RichTextSection.ts     ← 现有
  MediaBlock.ts          ← 现有
  VideoBlock.ts          ← 新增
  CardGridBlock.ts       ← 新增
  StatsBlock.ts          ← 新增
  TestimonialBlock.ts    ← 新增
  CtaBannerBlock.ts      ← 新增
  ContactFormBlock.ts    ← 新增
  PostListBlock.ts       ← 新增
```

### 4.4 新增端点

```
endpoints/
  dto.ts              ← 现有，新增 toPostDTO / toCategoryDTO / toNavigationDTO / toSeoDTO
  pages.ts            ← 现有，扩展支持 locale 参数
  posts.ts            ← 新增：slug 详情 + 分页列表
  categories.ts       ← 新增：全量分类列表
  siteSettings.ts     ← 现有，扩展双语字段
  navigation.ts       ← 新增
```

---

## 五、数据模型设计

### 5.1 共享类型（packages/types/src/index.ts）

```typescript
// 新增：SEO 字段
type SeoDTO = {
  title: string | null
  description: string | null
  ogImage: MediaDTO | null
  canonical: string | null
  noindex: boolean
}

// 新增：导航节点
type MenuItemDTO = {
  id: string | null
  label: { zh: string; en: string }
  href: string
  external: boolean
  children: MenuItemDTO[]
}

type NavigationDTO = {
  items: MenuItemDTO[]
}

// 新增：文章分类
type CategoryDTO = {
  id: number
  slug: 'news' | 'insights' | 'updates' | string
  name: { zh: string; en: string }
  description: { zh: string | null; en: string | null }
  count?: number   // 仅 /api/categories/dto 返回
}

// 新增：文章
type PostDTO = {
  id: number
  slug: string
  category: CategoryDTO | null
  title: { zh: string; en: string }
  excerpt: { zh: string | null; en: string | null }
  coverImage: MediaDTO | null
  content: { zh: BlockDTO[]; en: BlockDTO[] }
  seo: { zh: SeoDTO; en: SeoDTO }
  _status: PageStatus
  publishedAt: string | null
  updatedAt: string
}

// 新增：文章列表响应
type PostListDTO = {
  docs: PostSummaryDTO[]
  totalPages: number
  page: number
  totalDocs: number
}

type PostSummaryDTO = Pick<PostDTO, 'id' | 'slug' | 'category' | 'title' | 'excerpt' | 'coverImage' | 'publishedAt'>

// 扩展现有 PageDTO
type PageDTO = {
  id: number
  title: { zh: string; en: string }   // 由 string 改为双语对象
  slug: string
  _status: PageStatus
  content: { zh: BlockDTO[]; en: BlockDTO[] }
  seo: { zh: SeoDTO; en: SeoDTO }
}

// 扩展现有 SiteSettingsDTO
type SiteSettingsDTO = {
  siteName: { zh: string; en: string }
  siteDescription: { zh: string | null; en: string | null }
  logoUrl: string | null
  email: string | null
  phone: string | null
  socialLinks: { twitter: string | null; linkedin: string | null; github: string | null }
  footerCopyright: { zh: string | null; en: string | null }
}

// 新增 Block types
// 注意：块内容按语言分别存储（content_zh / content_en），所以 block 内文案
// 是单语字符串，不再包一层 { zh, en }。最终契约以 packages/types/src/index.ts 为准。
type VideoBlockDTO = {
  blockType: 'video'
  mode: 'upload' | 'embed'
  src: string | null        // 上传时为 MediaDTO.url，embed 时为外链
  poster: MediaDTO | null
  caption: string | null
}

type CardGridBlockDTO = {
  blockType: 'cardGrid'
  cards: Array<{
    icon: MediaDTO | null
    title: string
    description: string | null
    href: string | null
  }>
}

type StatsBlockDTO = {
  blockType: 'stats'
  items: Array<{
    value: string            // "8M +"
    label: string
  }>
}

type TestimonialBlockDTO = {
  blockType: 'testimonial'
  quote: string
  author: string
  affiliation: string | null
  avatar: MediaDTO | null
}

type CtaBannerBlockDTO = {
  blockType: 'ctaBanner'
  heading: string
  subheading: string | null
  buttonLabel: string
  buttonHref: string
  backgroundImage: MediaDTO | null
}

type PostListBlockDTO = {
  blockType: 'postList'
  category: string | null   // Category slug（关系字段，栏目可后台增删）
  limit: number
  heading: string | null
}

type ContactFormBlockDTO = {
  blockType: 'contactForm'
  heading: string
  description: string | null
  buttonLabel: string
}
```

### 5.2 Pages 集合字段变化

现有 `title`（单一 text）和 `content`（blocks）改为双语组结构：

```
title_zh / title_en        — text, required
slug                       — text, unique（不分语言，唯一标识）
content_zh                 — blocks（全套 block 类型）
content_en                 — blocks（全套 block 类型）
seo                        — group
  ↳ zh / en 各一组：title / description / ogImage / canonical / noindex
```

### 5.3 Posts 集合字段

```
title_zh / title_en        — text, required
slug                       — text, unique
category                   — relationship → Categories, required
excerpt_zh / excerpt_en    — text（150 字以内）
coverImage                 — upload → Media
content_zh / content_en    — blocks
seo                        — group（同 Pages）
publishedAt                — date（版本发布时自动填入）
versions: { drafts: true }
```

### 5.4 Navigation Global 字段

```
items                      — array
  ↳ label_zh / label_en   — text
  ↳ href                  — text（相对路径，不含 /zh 或 /en 前缀）
  ↳ external              — checkbox
  ↳ children              — array（同结构，二级菜单）
```

---

## 六、前后端接口清单

所有端点均挂载在 Payload 自定义端点上，遵循现有 DTO 契约模式。

| 方法 | 路径 | 说明 | 缓存 Tag |
|------|------|------|----------|
| GET | `/api/pages/slug/:slug` | 页面详情（现有，扩展 seo + 双语） | `pages`, `page:{id}` |
| GET | `/api/globals/site-settings/dto` | 站点设置（现有，扩展字段） | `site-settings` |
| GET | `/api/globals/navigation/dto` | 导航菜单 | `navigation` |
| GET | `/api/posts/slug/:slug` | 文章详情 | `posts`, `post:{id}` |
| GET | `/api/posts/list?category=&page=&limit=` | 文章分页列表 | `posts`, `posts:category:{slug}` |
| GET | `/api/categories/dto` | 全量分类（含 count） | `categories` |

> 实现偏差：列表端点不使用 `/api/posts` 与 `/api/categories` 根路径，避免覆盖
> Payload 默认 REST 路由（后台 relationship 选择器依赖它）。列表路径 `/list`，
> 分类路径 `/dto`；其它路径与上表一致。

Revalidate 策略（现有 `revalidateWeb` 工具复用）：

| 触发 | 失效 Tag |
|------|---------|
| Page 保存/删除 | `pages`, `page:{id}` |
| Post 保存/删除 | `posts`, `post:{id}`, `posts:category:{category.slug}` |
| Category 保存/删除 | `categories`, `posts:category:{slug}` |
| Navigation 保存 | `navigation` |
| SiteSettings 保存 | `site-settings` |

---

## 七、SEO / GEO 配置

### 7.1 页面级 metadata（Next.js generateMetadata）

每个路由从 DTO 的 `seo[locale]` 字段读取，缺失时用站点级默认值兜底：

```
title          → seo.title ?? `${page.title[locale]} | SpatialVerse`
description    → seo.description ?? settings.siteDescription[locale]
canonical      → seo.canonical ?? 当前 URL
openGraph      → ogImage + title + description
alternates     → hreflang: zh → /zh/..., en → /en/..., x-default → /zh/...
robots         → seo.noindex ? 'noindex' : 'index,follow'
```

### 7.2 JSON-LD 结构化数据

| 页面 | Schema 类型 |
|------|------------|
| 首页 | `Organization` + `WebSite` |
| 文章详情 | `NewsArticle` + `BreadcrumbList` |
| 所有页面 | `BreadcrumbList` |

### 7.3 sitemap.ts 输出格式

```xml
<url>
  <loc>https://spatial-verse.com/zh/news/article-slug</loc>
  <lastmod>2026-12-24</lastmod>
  <xhtml:link rel="alternate" hreflang="zh" href=".../zh/..." />
  <xhtml:link rel="alternate" hreflang="en" href=".../en/..." />
  <xhtml:link rel="alternate" hreflang="x-default" href=".../zh/..." />
</url>
```

### 7.4 robots.ts

```
User-agent: *
Allow: /
User-agent: GPTBot
Allow: /
User-agent: Claude-Web
Allow: /
User-agent: Googlebot
Allow: /
Sitemap: https://spatial-verse.com/sitemap.xml
```

### 7.5 llms.txt（GEO 专用）

```
# SpatialVerse

> 群核科技旗下 Koolab 实验室提供的 3D 室内数据与仿真生态平台。

## 核心产品
- 合成 2D/3D 数据集服务
- 物理仿真环境数据库
- AIGC 训练数据资源

## 应用领域
智能体感知 · AIGC · 机器人仿真 · 产品可视化 · XR

## 联系
- contact@spatial-verse.com
- +1 (213) 465-0013

## 内容链接
- 新闻发布: https://spatial-verse.com/zh/news
- 行业资讯: https://spatial-verse.com/zh/insights
- 最新动态: https://spatial-verse.com/zh/updates
- 关于我们: https://spatial-verse.com/zh/about
```

---

## 八、设计 Token（从原站 CSS 提取，完整）

```css
/* 字体 */
--font-heading: 'Space Grotesk', sans-serif;   /* 标题 700/800/900 */
--font-body:    'Inter', sans-serif;            /* 正文 400/500/600 */

/* 中性色 */
--color-bg:        #f8faff;
--color-surface:   #fdfdfd;
--color-border:    #ececee;
--color-text:      #0f172a;
--color-text-dark: #17181c;
--color-text-muted:#475569;
--color-text-soft: #64748b;

/* 主色 / 强调 */
--color-accent:    #7c3aed;                    /* 紫色 CTA */
--color-accent-2:  #5b54f5;                    /* section label */
--color-cta-grad:  linear-gradient(135deg, #6e5bff, #7c5cff 45%, #5d8aff);
--color-btn-grad:  linear-gradient(135deg, #a855f7, #7c3aed 45%, #4f46e5);

/* 语义色 */
--color-error:     #c62828;
--color-nav-hover: #312e81;

/* 圆角 */
--radius-sm: 8px;
--radius-md: 20px;
--radius-lg: 28px;
--radius-pill: 24px;

/* 阴影 */
--shadow-card:   0 10px 28px rgba(124, 92, 255, 0.18);
--shadow-dialog: 0 24px 48px rgba(15, 23, 42, 0.12);
```

Tailwind 4 CSS 变量配置直接在 `globals.css` 的 `@theme` 层内声明，所有组件引用 token 名而不写死颜色值。

---

## 九、执行阶段与顺序

```
阶段 1   内容模型与类型契约
  1-A  扩展 packages/types/src/index.ts（新增所有 DTO 类型）
  1-B  新增 cms/collections/Categories.ts
  1-C  新增 cms/collections/Posts.ts
  1-D  新增 cms/globals/Navigation.ts
  1-E  扩展 cms/collections/Pages.ts（双语 + seo 字段）
  1-F  扩展 cms/globals/SiteSettings.ts（双语 + 扩展字段）
  1-G  新增所有 cms/blocks/*.ts
  1-H  扩展 cms/endpoints/dto.ts
  1-I  新增 cms/endpoints/posts.ts / categories.ts / navigation.ts
  1-J  更新 cms/payload.config.ts 注册新集合和 global

阶段 2   前端数据层
  2-A  扩展 web/lib/api.ts（新增 getPosts / getPost / getCategories / getNavigation）
  2-B  新增 web/lib/i18n.ts

阶段 3   前端组件与页面
  3-A  新增所有 web/components/blocks/*.tsx
  3-B  新增 web/components/nav/Header.tsx + Footer.tsx
  3-C  新增 web/components/post/*.tsx
  3-D  新增 web/components/seo/JsonLd.tsx
  3-E  重写 web/app/layout.tsx（根布局）
  3-F  新增 web/app/[locale]/layout.tsx（语言 shell）
  3-G  新增 web/app/[locale]/page.tsx（首页）
  3-H  新增 web/app/[locale]/[slug]/page.tsx（通用页面）
  3-I  新增 web/app/[locale]/news / insights / updates 路由组

阶段 4   SEO / GEO
  4-A  各路由加 generateMetadata
  4-B  web/app/sitemap.ts
  4-C  web/app/robots.ts
  4-D  web/app/llms.txt/route.ts
  4-E  JsonLd 组件接入各页面

阶段 5   测试
  5-A  每个端点一个集成测试（cms/tests/int/）
  5-B  契约形状断言脚本（对照 @repo/types 自动校验）
  5-C  Playwright e2e：发布闭环 + sitemap + revalidate 验证
```

---

## 十、文件改动总览

### 新建文件（32 个）

**packages/**
- `packages/types/src/index.ts`（扩展）

**apps/cms/src/**
- `collections/Posts.ts`
- `collections/Categories.ts`
- `globals/Navigation.ts`
- `blocks/VideoBlock.ts`
- `blocks/CardGridBlock.ts`
- `blocks/StatsBlock.ts`
- `blocks/TestimonialBlock.ts`
- `blocks/CtaBannerBlock.ts`
- `blocks/ContactFormBlock.ts`
- `blocks/PostListBlock.ts`
- `endpoints/posts.ts`
- `endpoints/categories.ts`
- `endpoints/navigation.ts`

**apps/web/src/**
- `lib/i18n.ts`
- `components/blocks/VideoBlock.tsx`
- `components/blocks/CardGridBlock.tsx`
- `components/blocks/StatsBlock.tsx`
- `components/blocks/TestimonialBlock.tsx`
- `components/blocks/CtaBannerBlock.tsx`
- `components/blocks/ContactFormBlock.tsx`
- `components/blocks/PostListBlock.tsx`
- `components/nav/Header.tsx`
- `components/nav/Footer.tsx`
- `components/post/PostCard.tsx`
- `components/post/PostMeta.tsx`
- `components/post/RelatedPosts.tsx`
- `components/seo/JsonLd.tsx`
- `app/[locale]/layout.tsx`
- `app/[locale]/page.tsx`
- `app/[locale]/news/page.tsx` + `[slug]/page.tsx`
- `app/[locale]/insights/page.tsx` + `[slug]/page.tsx`
- `app/[locale]/updates/page.tsx` + `[slug]/page.tsx`
- `app/sitemap.ts`
- `app/robots.ts`
- `app/llms.txt/route.ts`

### 改动现有文件（8 个）

- `packages/types/src/index.ts`
- `apps/cms/src/collections/Pages.ts`
- `apps/cms/src/globals/SiteSettings.ts`
- `apps/cms/src/blocks/Hero.ts`（双语字段）
- `apps/cms/src/endpoints/dto.ts`
- `apps/cms/src/payload.config.ts`
- `apps/web/src/lib/api.ts`
- `apps/web/src/app/layout.tsx`
- `apps/web/src/components/blocks/index.tsx`

---

## 十一、约定与规则

1. **契约先行**：每个新端点必须先在 `@repo/types` 定义 DTO 类型，再写 CMS 映射，再写前端消费。类型文件是两端的合同，不允许绕过。
2. **locale 不进 slug**：CMS 里的 slug 是语言无关的唯一标识（如 `about`），语言由路由前缀 `/zh`/`/en` 区分，DTO 返回双语内容，前端按 `locale` 参数选取。
3. **内容按语言分块**：双语内容用 `content_zh` / `content_en` 两组 blocks 存储，block 内的文案是单语字符串；媒体字段（图片、视频）不分语言共用。页级/文章级文案字段（title、excerpt、seo 等）用 `_zh` / `_en` 后缀。
4. **revalidate 粒度**：Post 级别的 tag 格式固定为 `post:{id}`，列表级别为 `posts:category:{slug}`，改动 Post 同时失效两者。
5. **SEO 默认值兜底层次**：`seo[locale].title` → `title[locale] + " | SpatialVerse"` → 站点级 `siteDescription[locale]`，三层，任何一层缺失自动降级。
6. **联系表单**：前端 `ContactFormBlock` 触发弹窗，提交逻辑调用 CMS 的 `/api/contact-submissions` 端点（或直接用第三方服务），本期规划内但表单后端处理可后续迭代。

---

## 十二、阶段 1 实施记录（2026-12-24）

已完成：

- `packages/types/src/index.ts` 扩展：双语类型、SeoDTO、7 个新 block DTO、CategoryDTO、PostDTO / PostSummaryDTO / PostListDTO、MenuItemDTO / NavigationDTO、SiteSettingsDTO。
- CMS 集合：新增 `Posts`、`Categories`；扩展 `Pages`（title_zh/en、content_zh/en、seo_zh/en）与 `SiteSettings`（双语 + logoUrl / email / phone / socialLinks / footerCopyright）。
- 新增 global：`Navigation`（items + 二级 children，中英标签）。
- 新增 blocks：`VideoBlock`、`CardGridBlock`、`StatsBlock`、`TestimonialBlock`、`CtaBannerBlock`、`ContactFormBlock`、`PostListBlock`；`blocks/index.ts` 汇总为 `contentBlocks`。
- 新增端点：`GET /api/posts/slug/:slug`、`GET /api/posts/list?category=&page=&limit=`、`GET /api/categories/dto`、`GET /api/globals/navigation/dto`；`dto.ts` 增加 `toSeoDTO` / `toPostDTO` / `toPostSummaryDTO` / `toCategoryDTO` / `toNavigationDTO`。
- 新增 migration `20261224_083405_stage1_content_model`（已在空库上验证可跑通）。
- 测试：更新既有 Pages/DTO 测试；新增 `content-model.int.spec.ts` 覆盖新 block 映射、posts 端点、分类计数、导航 DTO。
- web 最小适配（阶段 2/3 前的过渡）：`lib/i18n.ts` 的 `defaultLocale='zh'` 用于现有路由；新 block 渲染器暂为 null（阶段 3 实现）；`EMPTY_SITE_SETTINGS` 补齐新字段。

遗留：block 专属前端组件、`[locale]` 路由、列表页/详情页、SEO/GEO 输出、preview 支持 posts，均属阶段 2–4。

---

## 十三、阶段 2 实施记录（2026-12-24）

已完成：

- `apps/web/src/lib/api.ts`：新增 `getPost(slug)`、`getPosts({ category?, page?, limit? })`、`getCategories()`、`getNavigation()`、`getDraftPost(slug, cookie)`；全部走 `'use cache'` + `cacheLife('max')` + `cacheTag`，失败时降级为空数据（`EMPTY_POST_LIST` / `EMPTY_NAVIGATION`）。
- 缓存 Tag 对齐 CMS hooks：`posts`、`post:{slug}`（读）→ 拿回数据后再打 `post:{id}`、`posts:category:{slug}`；`categories`、`navigation`、`site-settings` 沿用。
- `apps/web/src/lib/i18n.ts`：`locales`、`defaultLocale`、`localeLabels`、`hreflang`、`isLocale`、`otherLocale`、`localePath(locale, path)`（自动加 `/zh` `/en` 前缀，外链/已带前缀不变）、`splitLocalePath(pathname)`。
- `apps/web/src/app/api/revalidate/route.ts`：`revalidateTag(tag, 'max')` 改为 `revalidateTag(tag, { expire: 0 })`。Next 16 的 `max` 是 stale-while-revalidate（实测发布后第一次刷新还是旧内容），Route Handler 场景下用 `{ expire: 0 }` 才能在下次请求立即读到新数据。
- 冒烟验证（临时页 + 临时脚本，验证后已删除）：create post/category/navigation → 页面马上看到；delete → 页面马上消失（改动前后对比了 `'max'` 与 `{ expire: 0 }` 的行为差异）。

阶段 2 仅数据层，未新增页面/组件（阶段 3）。

---

## 十四、阶段 3 实施记录（2026-12-24）

已完成：

- 新 block 组件：`VideoBlock`（upload `<video>` / embed `<iframe>`）、`CardGridBlock`（图标+标题+描述+链接）、`StatsBlock`、`TestimonialBlock`、`CtaBannerBlock`、`ContactFormBlock`（+ `components/contact/ContactDialog.tsx` 客户端弹窗，展示 CMS 里的 email / phone）、`PostListBlock`（async，按 category 拉 `getPosts` 渲染 `PostCard`）。`blocks/index.tsx` 的 `Blocks` / `BlockRenderer` 增加 `locale` 参数，所有调用点已更新。
- `components/nav/`：`Header`（Navigation 菜单 + 二级 hover 下拉 + 移动端 `<details>` 菜单 + 语言切换）、`Footer`（SiteSettings 的 siteName/description/social/contacts/copyright）、`LanguageSwitcher`（client，`usePathname` + `localePath` 生成对应语言页面地址，Suspense 包裹）。
- `components/post/`：`PostCard`、`PostMeta`、`Pagination`、`PostIndex`、`PostDetail`、`RelatedPosts`；`components/seo/JsonLd.tsx`（仅组件，接入留到阶段 4）。
- 路由：`app/[locale]/layout.tsx`（root layout：html lang=hreflang、Space Grotesk + Inter、Header/Footer）、`app/[locale]/page.tsx`（home）、`app/[locale]/[...slug]/page.tsx`（通用页）、`news|insights|updates` 的 `page.tsx` + `[slug]/page.tsx`（共 6 个）、`app/[locale]/preview/page.tsx`、`app/[locale]/not-found.tsx`。删除旧的 `app/layout.tsx` / `app/page.tsx` / `app/[slug]` / `app/preview`。
- `next.config.ts` 增加 redirect：`/` → `/zh`（307）。`globals.css` 落地 PLAN §8 设计 token（颜色/字体/圆角/阴影）；字体由 next/font 引入 Space Grotesk + Inter。
- `lib/ui.ts`（Chrome 文案字典 zh/en：阅读全文/暂无内容/上一页/相关阅读等）与 `lib/format.ts`（Intl 日期）。CMS `Pages.preview` / `Posts.preview` 的地址改为 `/zh/preview?...`。

实现口径与偏差：

- 根布局按 Next 16 i18n 指南放到 `app/[locale]/layout.tsx`（不再有 `app/layout.tsx`），`/` 由 next.config redirect 处理。
- 通用页路由用 catch-all `app/[locale]/[...slug]/page.tsx`（不是 `[slug]`），才能支持 `solutions/ai-agent` 这类两段式 slug；CMS 里 Page.slug 存完整路径（如 `solutions/ai-agent`）。`getPage()` 的 `encodeURIComponent` 已验证能通过 `/api/pages/slug/solutions%2Fai-agent` 取到。
- `preview` 挪到 `/[locale]/preview`；preview 通过 `type=post` 区分 post/page，用 `getDraftPost` / `getDraftPage` + 现有 CMS cookie。
- 所有带动态 params（或 searchParams）的页面加了 `export const instant = false`（blocking route），去掉原来的 Suspense 包裹：否则 ① dev 会报 "runtime data … during prerendering"；② `notFound()` 发生在流式开始之后会返回 HTTP 200（仅 noindex）。改后 `/zh/insights/<news 的 slug>`、不存在的 slug 都是真正的 404。
- `Footer` 的版权 fallback 不用 `new Date()`（prerender 期 unstable value 报错），改成 `© siteName`，正常文案走 CMS 的 footerCopyright。
- Header 的 `logoUrl` 用原生 `<img>`（CMS 可填任意 CDN 域名，next/image 需逐个 allowlist），加 eslint-disable。

验证：

- `pnpm typecheck`、`pnpm lint` 通过；`pnpm --filter @repo/web build` 成功（`/zh`、`/en` 静态，列表页 dynamic，详情/通用页 PPR + blocking）。
- 临时样例数据（3 分类、4 页面含 `solutions/ai-agent`、4 篇文章、导航、站点设置）+ 15 条路径断言全部 PASS：首页/通用页/三段栏目列表/详情/语言切换链接/EN 内容/不存在 404/分类错配 404/`/`→`/zh`。验证后样例数据与站点设置已清空。

---

## 十五、阶段 4 实施记录（2026-12-24）

已完成（4-A ~ 4-E）：

- `lib/seo.ts`：`siteURL()`（`NEXT_PUBLIC_SITE_URL`，默认 http://localhost:3001）、`absoluteURL`、`canonicalURL`、`localizedAlternates`（zh-CN / en / x-default）、`buildMetadata()` 统一兜底：`seo.title`（存在时用 `{absolute}`，不走模板）→ 内容标题（走 layout 的 `%s | 站点名` 模板）；`seo.description` → 显式描述 → 站点描述；`seo.ogImage` → 封面图；canonical 用 `seo.canonical` 或当前 URL；`alternates.languages` 三语；`robots` 由 noindex 决定；另输出 openGraph（website/article，文章带 publishedTime/modifiedTime）和 twitter card。
- `[locale]/layout.tsx` 增加 `generateMetadata`：`metadataBase`、`title.default` / `title.template`、站点 description、openGraph 站点信息。
- 所有路由加 `generateMetadata`：首页、通用页、三个列表页（用 Category name/description）、三个详情页（post.seo、excerpt、coverImage、article dates）、preview 用静态 metadata `robots: noindex, nofollow`。
- `lib/schema.ts`：`organizationJsonLd` / `webSiteJsonLd` / `breadcrumbJsonLd` / `newsArticleJsonLd`，并接入页面：首页（Organization + WebSite + BreadcrumbList）、通用页 / 列表页（BreadcrumbList）、文章详情（NewsArticle + BreadcrumbList）。
- sitemap 数据：`packages/types` 新增 `LocalizedBoolean`、`SitemapPageEntryDTO`、`SitemapPostEntryDTO`、`SitemapDataDTO`；CMS 新增根端点 `GET /api/sitemap-data`（`payload.config.endpoints`，只返回已发布、anonymous 可见内容，带 `noindex` 两语标记）；web 新增 `getSitemapData()`（cacheTag pages/posts/categories）。
- `app/sitemap.ts`：每个 slug 每语言一条 `<url>` + `xhtml:link` hreflang（zh-CN/en/x-default），`lastmod` 用 updatedAt；某语言 `noindex` 的 URL 不进该语言 sitemap（alternates 只列已包含语言）。
- `app/robots.ts`：`*` allow，disallow `/api/`、`/zh/preview`、`/en/preview`；放行 AI 爬虫 GPTBot / OAI-SearchBot / ChatGPT-User / ClaudeBot / Claude-Web / PerplexityBot / Google-Extended / CCBot；`Sitemap:` 指向 sitemap。
- `app/llms.txt/route.ts`：从 CMS 动态生成（站点名/双语描述、栏目及中英 URL、最新 20 篇文章、导航树、联系方式/社交），`text/plain; charset=utf-8`。GEO 入口。
- 环境变量：`.env.example` 与 `.env.local` 增加 `NEXT_PUBLIC_SITE_URL`（生产设为正式域名）。

验证（临时样例数据，验证后已清空）：

- `typecheck` / `lint` / `next build` 通过；build 路由表显示 `/llms.txt`、`/robots.txt`、`/sitemap.xml` 静态（带 cache tag 失效），页面 PPR/dynamic 不变。
- 首页：`<title>首页 SEO 标题</title>`，description/canonical/alternates(3)/og/robots 正确；JSON-LD 含 Organization、WebSite、BreadcrumbList。
- 详情页：seo title 覆盖生效、og:type article、NewsArticle + BreadcrumbList（3 级）正确；无 seo.title 的文章标题走 `内容标题 | SpatialVerse` 模板。
- `seo.canonical` 覆盖生效（/zh/solutions → example.com/…）；`seo_zh.noindex` 页面输出 `robots: noindex, nofollow`，同页 en 仍 index。
- sitemap：11 条 URL、每条 3 个 hreflang，noindex 的 zh URL 被排除（只保留 en + x-default）。
- llms.txt 输出栏目/文章/导航/联系（双语绝对 URL）；robots 含全部 AI 爬虫与 Sitemap 行；清空数据后 sitemap 空、llms.txt 回退为站点名。

---

## 十六、阶段 5 实施记录（2026-12-24）

### 5-A 端点集成测试

- 新增 `tests/int/sitemap.int.spec.ts`（3 tests）：`GET /api/sitemap-data` 只返回已发布 Page/Post（草稿不泄漏）、每个条目带 `updatedAt`、`noindex` 双语标记按 seo 字段透传、post 带 `category` slug。
- 既有：`dto.int.spec.ts`（pages 端点 / site-settings 映射）、`content-model.int.spec.ts`（posts 详情+列表、categories、navigation）、`pages.int.spec.ts`（草稿/权限）。至此 7 个 DTO 端点都有集成测试覆盖。
- `pnpm --filter @repo/cms test:int` → **30 tests passed**（5 files）。

### 5-B 契约形状断言

- 新增 `tests/int/contract.int.spec.ts`（8 tests）：逐一调用 7 个端点，递归断言响应 key 集合（PageDTO / PostDTO / PostSummaryDTO / PostListDTO / CategoryDTO / SeoDTO / MediaDTO / MenuItemDTO / NavigationDTO / SiteSettingsDTO / SocialLinksDTO / SitemapDataDTO / 8 种 block 的 key）。
- key 数组用 `expectTypeOf<(typeof KEYS)[number]>().toEqualTypeOf<keyof XxxDTO>()` 与 `@repo/types` **编译期绑定**：类型加字段而断言没更新 → tsc 失败；端点多/少字段 → 运行时断言失败。
- 新增脚本：`pnpm --filter @repo/cms test:contract`。

### 5-C Playwright 发布闭环

- `playwright.config.ts`：`webServer` 从单个改为数组——CMS（`pnpm dev`, 3000）与 Web（`pnpm --filter @repo/web dev`, 3001）；给两个 server 注入同一 `REVALIDATE_SECRET`（CI 没有 .env 时回退 `e2e-revalidate-secret`）、`WEB_URL`、`NEXT_PUBLIC_SITE_URL`。
- 新增 `tests/e2e/publishing.e2e.spec.ts`（6 tests，serial）：
  1. 草稿文章不公开（列表不含、详情 404、sitemap 不含）
  2. 发布（`_status: published`）→ `/zh/news` 列表出现 → 详情 h1 + SEO `<title>` + JSON-LD NewsArticle → sitemap 含 zh/en URL
  3. 改标题 → revalidate 生效 → 列表/详情立即显示新标题
  4. 删除 → 列表消失、详情 404、sitemap 移除
  5. 空栏目（无文章）→ 显示「暂无内容」空态
  6. 不存在的 slug → HTTP 404
- `pnpm --filter @repo/cms test:e2e` → **9 passed**（新增 6 + 原有 admin 3）。
- 本机 Playwright 浏览器装在 `/tmp/pw-browsers`（沙箱不允许写 `~/Library/Caches`）：`PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers pnpm --filter @repo/cms test:e2e`。

### 其他

- README「内容 DTO API」章节更新为当前 7 个端点、路由约定、SEO/GEO 与测试说明。
- 未覆盖：CMS 不可达时 web 的降级（`api.ts` 已有 try/catch → 空数据）没有 e2e（需要停掉 CMS 才能模拟）；缺图片/缺字段由「无 coverImage 的文章可正常渲染」间接覆盖。

---

## 十七、阶段 6 实施记录 — 按线上新版重做首页（2026-12-24）

### 背景 / 为什么重做

阶段 1–5 依据的是用户给的 `SpatialVerse 群核空间智能平台.html`（旧版：COOHOM CLOUD、「AI数据解决方案先行者」）。线上站已改版为「空间智能引擎 / SpatialVerse / 物理数据引擎」。
线上页面是 JS 渲染的：curl / web_fetch / 另存 HTML 拿到的 SSR 源都是旧内容；只有真实浏览器执行后才是新版。
→ 用 Playwright Chromium 在 1440×1000 视口下抓取（`/tmp/sv-live/`：home.html、home-text.txt、滚动分屏截图、computed style、资源 URL），并抓了 4 个导航目标页（Solutions/AIGC、CoreCompetency/Data、CoreCompetency/Paper、About）。

### 新版内容（全部来自抓取）

- header：logo（CDN png）、导航 解决方案 / 示例数据集 / 研究与洞察 / 关于我们、中文/EN、联系我们按钮；footer 四列 + LinkedIn / Hugging Face + contact@spatial-verse.com + © 群核科技 · 浙ICP备12022366号。
- hero：label「空间智能引擎」、h1「SpatialVerse」、subheading、长 description、两个 CTA（了解更多 / 下载示例数据集）、hero 视觉图。
- stats：480M+ 3D资产 / 500M+ 3D场景 / 300K+ 日均 2D 渲染量 / 10K+ 客户与用户数。
- 解决方案：label/heading/描述/查看我们的解决方案 + 5 个 tile（世界重建、SimReady资产、2D合成图像、数据采集、模型测评，含图标与描述）。
- 研究与洞察：label「研究」、描述、10 条论文（年份+venue、标题、配图）。
- CTA：「与我们合作，探索空间智能」+ 描述 + 联系我们（mailto）+ 背景图。

### 契约 / 模型变更（结构，不塞内容）

- `HeroBlockDTO` 增加 `label`、`description`、`primaryCta`/`secondaryCta`（新 `CtaLinkDTO`）；对应 CMS `Hero` 加同名字段（CTA 是 group）。
- `CardGridBlockDTO` 增加 `label`、`heading`、`description`、`linkLabel`、`linkHref`；CMS `CardGridBlock` 加字段（`link` group）。
- 新增 `ResearchItemDTO`（`venue` 可空——线上「InteriorGS」条目只有年份）+ `ResearchListBlockDTO`，`BlockDTO` 并集加入；新增 CMS `ResearchListBlock`，注册进 `contentBlocks`；`dto.ts` 增加映射。
- `SocialLinksDTO` 增加 `huggingface`；`SiteSettings` 加对应字段；llms.txt / schema sameAs / footer 同步。
- 新 migration `20261224_100856_stage6_new_home_blocks`，已在空库验证（74 tables）。
- 测试同步：hero/cardGrid block 的 key 断言、socialLinks key、researchList 及 research item key 断言和 fixture。

### 前端

- `HeroBlock` 重写为新版布局（label / 大标题 / subheading / description / 两个 CTA / 右侧 hero 图，渐变圆角卡片）；需要 `locale`，`Blocks` 传入。
- `CardGridBlock` 增加区块头（label/heading/description/链接），卡片改为大图标 + 标题 + 说明 + 了解更多。
- 新增 `ResearchListBlock`（横向滚动论文卡：年份 venue 徽标、图、标题）。
- Header 增加「联系我们」CTA（`mailto:` settings.email）；Footer 改为导航列 + 联系列；localeLabels 英文缩写 EN；`localePath` 对 `mailto:` 等 scheme 链接不再加 locale 前缀。

### Seed 数据（内容和代码分离）

- `apps/cms/scripts/seed-home-data.json`：抓取内容快照（纯数据）。
- `apps/cms/scripts/seed-home.ts`：读快照 → 下载图片进 Media（按文件名幂等）→ 重建 home page 的 5 个 block（中英）→ 创建 4 个导航目标页 → 三个信息发布栏目 → navigation → site settings。`pnpm --filter @repo/cms seed:home`。
- 已实际 seed 开发库（media 15 张、home、4 个目标页、3 栏目、navigation、site settings）。
- 注意：`/zh`、`/en` 首页现在有内容；`/zh/news|insights|updates` 有栏目空态。

### 验证

- `/zh`、`/en`、4 个导航目标页、3 个栏目页全部 200；EN 首页有英文 hero。
- 1440 宽全页截图对比：新版结构与文案一致（hero / stats 带 / 解决方案 tiles / 研究与洞察滚动卡 / CTA / 页脚）。
- `pnpm typecheck`、`lint`、CMS int 30、e2e 9、`next build` 全过（e2e 因共享数据库把 workers 固定为 1，消除 admin 列表 e2e 的并发 flake）。
- 未做：原站的滚动驱动 hero 3D 动效、orbit 磁贴动画、新闻轮播（线上当时为空）——目前是静态等效布局。

---

## 十八、阶段 6 修正：导航被测试清空、信息发布内容补齐（2026-12-24）

### 根因 1：集成测试把 seed 的导航清掉了

`content-model.int.spec.ts` / `contract.int.spec.ts` 的 `afterAll` 用 `updateGlobal({ slug:'navigation', data:{ items: [] } })` 把导航重置为空数组——seed 后一跑 `pnpm test:int`，顶部 4 个导航（解决方案 / 示例数据集 / 研究与洞察 / 关于我们）就没了。
**修复**：两个 spec 在 `beforeAll` 捕获 `previousNavigationItems = findGlobal('navigation').items`，`afterAll` 恢复原值（类型用 `Navigation['items']`）。已实测：跑完 test:int，导航仍为 5 项（含「新闻与动态」）。

### 根因 2：信息发布模块没接上导航、没有内容

- 导航新增第 5 项「新闻与动态 / News & Insights」，children = 新闻发布(/news) / 行业资讯(/insights) / 最新动态(/updates)；header hover 下拉、footer 里都能看到。
- seed 6 篇示例文章（news 2、insights 2、updates 2）：bilingual 标题/摘要、封面图、真实内容（richText 段落）、publishedAt；详情页 200，sitemap 含其 URL，llms.txt 的 Latest content 列表含它们。
- 首页在研究与洞察之后、CTA 之前加 `postList` block（category=updates, limit=3, heading 最新动态）。
- 补 4 个导航目标页的正文：
  - 解决方案页：hero + 5 个 solution cards + CTA
  - 示例数据集页：hero + 10 个 dataset cards（含 tag · 描述）+ CTA
  - 研究与洞察页：hero + researchList（10 篇）+ CTA
  - 关于我们页：hero + 3 段 richText（抓取的原文）+ 4 个核心竞争力 cards + CTA
- seed 顺序调整：先建 categories 拿 id，再建 pages（postList 需引用 updates 的 id），最后建 posts。
- e2e 空态用例改为按实际文章数断言（updates 现在有文章就断言 article 可见，无文章才断言「暂无内容」），e2e 9 个全过。

### 验证

- `/zh` 首页导航 5 项都在；`/zh/news|insights|updates` 各 2 篇；详情页 200；sitemap.xml 含 `spatialverse-platform-launch`（8 处 locale/hreflang）；llms.txt 含文章。
- 4 个导航目标页 200，正文已渲染（截图核对）。
- `pnpm typecheck` 通过；`test:int` 30 passed 且之后导航仍在；`test:e2e` 9 passed。

---

## 十九、SEO/GEO 基线快照初始化（2026-12-25）

- 新增 `docs/seo/`：`sitemap.initial.xml`（22 条 url）、`llms.initial.txt`（36 行）、`robots.initial.txt`（初始基线，仅评审用，站点不读它）+ `README.md`（运行时产物清单、数据流、扩展方法、上线 checklist、回归保护）。
- 新增 `apps/web/scripts/seo-snapshot.mjs` + `pnpm --filter @repo/web seo:snapshot [baseURL]`：对运行中的站点抓 `/sitemap.xml`、`/llms.txt`、`/robots.txt` 覆盖基线，上线前 `git diff docs/seo/` 审阅。
- e2e 增强：发布后 `llms.txt` 含文章标题、sitemap 有 xhtml hreflang；删除后 llms 移除；新增 robots.txt 断言（Sitemap 行、GPTBot/ClaudeBot、preview disallow）。e2e 10 passed。
- 运行时仍是动态生成（sitemap.ts / robots.ts / llms.txt route），基线文件不是数据源；改动 CMS 自动失效并更新。

---

## 二十、修复 JSON-LD 数组导致的浏览器 TypeError（2026-12-25）

- 现象：前台浏览器 console 报 `undefined is not an object (evaluating 'r["@context"].toLowerCase')`。
- 排查：我们源码与 Next 都没有 `@context.toLowerCase()` 逻辑；干净 Playwright（无扩展）0 pageerror → 是浏览器扩展的 JSON-LD reader 在遍历 script。诱因：`JsonLd` 把多个 schema 放进同一个 `<script>` 成为 JSON 数组，扩展按单对象读 `@context` 得到 undefined。
- 修复：`components/seo/JsonLd.tsx` 改为「每个 schema 对象一个 `<script type="application/ld+json">`」（数组仍合法，但这样兼容性更好）。首页现在是 3 个 script（Organization / WebSite / BreadcrumbList），文章页 2 个（NewsArticle / BreadcrumbList），列表页 1 个。
- 验证：Playwright 读 script 数量/类型正确、0 pageerror；typecheck、lint、e2e 10 passed。

---

## 二十二、动效 POC：count-up / reveal / Hero 滚动序列（2026-12-25）

对照线上原站的动态效果，先做「1 + 2」两项（不涉及 DTO / 数据契约）：

- 新增 `components/motion/CountUp.tsx`：解析 `480M+` 的数字与后缀，IntersectionObserver 进入视口后从 0 数到目标值（rAF ease-out），SSR 输出最终值；`prefers-reduced-motion` 直接显示最终值。
- 新增 `components/motion/Reveal.tsx`：首屏已可见元素不动；首屏以下在 hydration 后先 armed（opacity 0 / translateY 24px）再由 IntersectionObserver 淡入（可 delay）；SSR HTML 默认可读，无 JS 不隐藏。
- `StatsBlock` 用 CountUp + Reveal；`CardGridBlock` / `ResearchListBlock` / `PostListBlock` 的标题块与内容块包 Reveal。
- `HeroBlock` 重写为 `'use client'`：200vh 滚动舞台 + sticky 100vh；滚动进度 p → `perspective(1800px) translateX rotateX(4deg) rotateY(-35deg) scale(0.75)`（easeOutCubic，p≈0.05→0.5），intro（label/h1/subheading）opacity 1→0，`hero-reveal`（h2 + description + CTAs）opacity 0→1（p≈0.3→0.6）。移动端 (<768px) 与 `prefers-reduced-motion` 走静态布局（无 200vh）。
- **排查到的关键坑**：用 `127.0.0.1:3001` 打开时 client 组件完全没 hydrate（点击 Link 是整页刷新，effect 不跑）。Next 16 dev 的跨源 dev 资源策略把 127.0.0.1 的 `_next/hmr` 挡了（日志 `Blocked cross-origin request … from "127.0.0.1"`）。`localhost:3001` 正常；已在 next.config 加 `allowedDevOrigins: ['127.0.0.1']`，两种访问都 hydrate。
- 验证（Playwright，localhost）：scroll 0→800，visual 从 identity → rotateY -35° / scale 0.75；reveal opacity 0→1；stats 滚动时 285M+ → 480M+；e2e 10 passed；build 通过。
- 尚未做：solution orbit 环（3）、研究与洞察轮播按钮（4）。

---

## 二十三、动效 POC 续：orbit 环（3）与轮播按钮（4）（2026-12-25）

- 契约：`CardGridBlockDTO` 增加 `layout: 'grid' | 'orbit'`；CMS `CardGridBlock` 加 select 字段（默认 grid）；dto 映射（缺省按 grid）；新 migration `20261225_055616_stage7_orbit_layout`；contract test 的 cardGrid key 列表加 layout。
- seed：首页 solutions 用 `layout: 'orbit'`（解决方案目标页仍是 grid）。
- 新增 `components/motion/OrbitCards.tsx`（client）：5 张卡按椭圆（rx ≤420 / ry ≤170）排布，滚动进度 → 角度（每帧 lerp 收敛），`translate(x,y) translate(-50%,-50%) scale(...)` + opacity/z-index 随深度变化；中心显示 block.linkLabel + 「了解更多 →」；<768px 回退为普通 grid；prefers-reduced-motion 不旋转。
- `ResearchListBlock` 变 client：加 `trackRef` + 上右两个圆按钮（aria-label Previous / Next）→ `scrollBy(clientWidth*0.7, smooth)`；实测 scrollLeft 0→720→0。
- 验证（Playwright，localhost）：orbit 项目 transform 随 scroll 1400→1800 变化；e2e 10 passed；typecheck / build 通过。

---

## 二十四、审阅修复（2026-12-25）

- `WEB_URL` 三处重复 → 新增 `apps/cms/src/utilities/web-url.ts`（`getWebURL()` / `hasWebURL()`），Pages/Posts 的 preview 与 `revalidate.ts` 共用；revalidate 仍只在 WEB_URL 配置时发请求。
- `CardGridBlock` 重排缩进；`layout === 'orbit'` 时不再渲染标题区的 link（避免与 orbit 圆心文案重复），grid 不变。
- 顺带修 seed 的字段名 bug：cardGrid / researchList 写的是顶层 `linkLabel/linkHref`，CMS 实际字段是 `link: { label, href }` group → 之前被丢弃。改为 `link` 后重 seed，DTO 的 linkLabel 非空，orbit 圆心「查看我们的解决方案」/科研区块链接才真正显示。
- `cacheLife('max')` → `CONTENT_CACHE_LIFE { stale: 300, revalidate: 3600, expire: 86400 }`：webhook 丢失时的自愈兜底（1 小时后后台刷新，1 天无请求则重建）。
- 验证：typecheck、lint（cms 3 个既有 warning 未新增）、int 30、e2e 10、web build 全过。
