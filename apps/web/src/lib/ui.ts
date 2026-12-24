import type { Locale } from '@repo/types'

/** UI chrome strings that are not stored in the CMS. */
export type UiStrings = {
  readMore: string
  learnMore: string
  contact: string
  noPosts: string
  previousPage: string
  nextPage: string
  relatedPosts: string
  home: string
  menu: string
  close: string
  allPosts: string
  emptyHomeTitle: string
  emptyHomeBody: string
  pageNotFoundTitle: string
  pageNotFoundBody: string
  previewUnavailable: string
  previewNotFound: string
  previewLoading: string
  draftPreview: (status: string) => string
}

const zh: UiStrings = {
  readMore: '阅读全文',
  learnMore: '了解更多',
  contact: '联系我们',
  noPosts: '暂无内容',
  previousPage: '上一页',
  nextPage: '下一页',
  relatedPosts: '相关阅读',
  home: '首页',
  menu: '菜单',
  close: '关闭',
  allPosts: '查看全部',
  emptyHomeTitle: '还没有首页内容',
  emptyHomeBody: '请在 Payload Admin 创建并发布 slug 为 home 的页面。',
  pageNotFoundTitle: '页面不存在',
  pageNotFoundBody: '你访问的页面可能已被移动或删除。',
  previewUnavailable: '预览不可用：链接缺少 slug 参数。',
  previewNotFound: '没有找到可预览的内容，或当前账号没有权限。请先登录 CMS 并通过 Admin 的 Preview 按钮打开。',
  previewLoading: '正在加载预览…',
  draftPreview: (status) => `草稿预览（${status}）`,
}

const en: UiStrings = {
  readMore: 'Read more',
  learnMore: 'Learn more',
  contact: 'Contact us',
  noPosts: 'Nothing here yet',
  previousPage: 'Previous',
  nextPage: 'Next',
  relatedPosts: 'Related reading',
  home: 'Home',
  menu: 'Menu',
  close: 'Close',
  allPosts: 'View all',
  emptyHomeTitle: 'No home page content yet',
  emptyHomeBody: 'Create and publish a page with slug "home" in Payload Admin.',
  pageNotFoundTitle: 'Page not found',
  pageNotFoundBody: 'The page you are looking for may have been moved or deleted.',
  previewUnavailable: 'Preview unavailable: the link is missing a slug parameter.',
  previewNotFound:
    'No previewable content was found, or your account is not allowed. Sign in to the CMS and use the Preview button in Admin.',
  previewLoading: 'Loading preview…',
  draftPreview: (status) => `Draft preview (${status})`,
}

const dictionaries: Record<Locale, UiStrings> = { zh, en }

export const uiStrings = (locale: Locale): UiStrings => dictionaries[locale]
