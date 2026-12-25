# SEO / GEO 运维说明（sitemap / llms / robots）

> 2026-12-25 初始化。此目录是「可对比的基线快照 + 操作说明」，不是运行时数据源。

## 1. 运行时产物（全部从 CMS 动态生成）

| 路径 | 实现 | 说明 |
| --- | --- | --- |
| `/sitemap.xml` | `apps/web/src/app/sitemap.ts` | 已发布 Pages + Posts，各语言一条 `<url>` + `xhtml:link hreflang`（zh-CN / en / x-default）+ `lastmod`；**某语言 `noindex` 的 URL 不进该语言 sitemap** |
| `/robots.txt` | `apps/web/src/app/robots.ts` | 允许抓取；disallow `/api/`、`/zh/preview`、`/en/preview`；放行 GPTBot / OAI-SearchBot / ChatGPT-User / ClaudeBot / Claude-Web / PerplexityBot / Google-Extended / CCBot；`Sitemap:` 指向正式域名 |
| `/llms.txt` | `apps/web/src/app/llms.txt/route.ts` | GEO 入口：站点名 + 双语简介、栏目、最新 20 篇、导航树、联系方式（全是 CMS 数据） |
| 页面 `<head>` | 各路由 `generateMetadata` + `apps/web/src/lib/seo.ts` | title / description / canonical / hreflang / og / twitter / robots |
| JSON-LD | `apps/web/src/lib/schema.ts` + `components/seo/JsonLd.tsx` | 首页 Organization + WebSite + BreadcrumbList；文章 NewsArticle + BreadcrumbList；列表/通用页 BreadcrumbList |

数据源：CMS 根端点 `GET /api/sitemap-data`（`apps/cms/src/endpoints/sitemap.ts`），返回已发布 slug / updatedAt / 双语 noindex。

## 2. 基线快照

| 文件 | 内容 |
| --- | --- |
| `sitemap.initial.xml` | 初始化当天 `/sitemap.xml` 的输出（22 条 url） |
| `llms.initial.txt` | 初始化当天 `/llms.txt`（36 行） |
| `robots.initial.txt` | 初始化当天 `/robots.txt` |

这些文件只是给评审 / diff 用的基线，**站点不会读取它们**。重新生成（先 `pnpm dev`）：

```bash
pnpm --filter @repo/web seo:snapshot                   # 默认 http://localhost:3001
pnpm --filter @repo/web seo:snapshot https://spatial-verse.com   # 也可以指 staging/prod
```

上线前跑一次并 `git diff docs/seo/`：能一眼看出 URL 结构、hreflang、noindex 是否符合预期。

## 3. 内容变化如何自动进入 sitemap / llms

- CMS 的 afterChange / afterDelete hooks 调 `revalidateWeb([...tags])`，web 的 `/api/revalidate` 用 `revalidateTag(tag, { expire: 0 })` 立即失效。
- `getSitemapData()` 的 cacheTag = `pages` / `posts` / `categories`；`getPosts()` = `posts` + `posts:category:{slug}`；site settings / navigation 各带自己的 tag。
- 因此：后台发布 / 改 slug / 取消发布 / 删除 → 下一次请求的 sitemap、llms.txt、页面 metadata 都是新的（无需重新构建）。
- 只有 status=published 的内容会出现在 sitemap（匿名 `overrideAccess: false` 已过滤 draft）。

## 4. 扩展时怎么改（可持续开发）

1. **新增一种有 URL 的内容**（比如 case）：
   - `packages/types` 加 DTO（若走 `/api/sitemap-data`，给它加 entry 字段）；
   - `apps/cms/src/endpoints/sitemap.ts` 查它的已发布 slug + updatedAt + noindex；
   - `apps/web/src/lib/api.ts` 的 `getSitemapData()` 返回它；
   - `apps/web/src/app/sitemap.ts` 把 slug 拼成 path；
   - 路由里 `generateMetadata` 调 `buildMetadata(...)`。
2. **新增语言**：改 `apps/web/src/lib/i18n.ts` 的 `locales`，`lib/seo.ts` 的 `localizedAlternates`，`sitemap.ts` 的 `HREFLANG` 映射。
3. **新增可配 SEO 的集合**：复用 `apps/cms/src/fields/seo.ts` 的 `seoFields` 加 `seo_zh` / `seo_en` 两个 group；DTO 里映射成 `seo.{zh,en}`。
4. **新 block**：只影响 `buildMetadata` 之外的正文/DTO，不需改 sitemap（页面级 SEO 就够）。
5. **后台可配字段**：Pages/Posts → `SEO（中文）/ SEO (English)`（title、description、ogImage、canonical、noindex）；Site Settings → siteName/siteDescription（兜底）；Categories → name/description。

## 5. 上线前 checklist

- [ ] `NEXT_PUBLIC_SITE_URL=https://<正式域名>`（现在就填，否则 canonical / sitemap 里全是 `http://localhost:3001`）
- [ ] 跑 `pnpm --filter @repo/web seo:snapshot https://<域名>`，diff 检查 `docs/seo/`
- [ ] 打开 `/robots.txt` 确认 Sitemap 域名；打开 `/sitemap.xml` 确认 `<loc>` 与 `hreflang`
- [ ] 给自动化（Search Console / Bing Webmaster / 百度站长）提交 `https://<域名>/sitemap.xml`
- [ ] 抽查一个文章页：`<title>`、canonical、hreflang、JSON-LD（view-source 搜 `application/ld+json`）
- [ ] 测试环境不要被收录（Basic Auth 或测试环境设置 noindex）；`noindex` 的页面/语言不会进 sitemap
- [ ] 上线后：Search Console「已发现 → 已编入索引」；日志里看 GPTBot / ClaudeBot 是否抓取

## 6. 回归保护

- `tests/e2e/publishing.e2e.spec.ts`：发布 → sitemap 出现该 URL；改标题 revalidate 后列表/详情更新；删除后 sitemap 移除（还覆盖 robots/llms 的基础断言）。
- `tests/int/sitemap.int.spec.ts`：sitemap-data 只包含已发布内容、noindex 双语标记透传、post 带 category slug。
- `tests/int/contract.int.spec.ts`：`SitemapDataDTO` / `SeoDTO` 的 key 与 `@repo/types` 编译期绑定。
