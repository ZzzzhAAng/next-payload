import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pagePath } from '@repo/types/page'
import { linkText } from '../helpers/linkText'
import { stack, visit } from './fixture'

const heading = (heading: string) => [{ blockType: 'hero' as const, heading }]
const slug = 'about/设计 团队'
const en = pagePath(slug, 'en')
const zh = pagePath(slug, 'zh')

async function equalPublicRead(path: string, expected: string) {
  const { cms, page } = stack
  const url = cms + '/api/' + path
  const anonymous = await fetch(url)
  const editor = await page.request.get(url)
  assert.equal(anonymous.status, 200)
  assert.equal(editor.status(), 200)
  const data = await anonymous.json()
  assert.deepEqual(await editor.json(), data)
  assert.equal(data.title, expected)
}

async function attribute(selector: string, name = 'href') {
  return stack.page.locator(selector).getAttribute(name)
}

test('nested routes, translated blocks, language switch, preview and live page use separate representations', async () => {
  const { web, page, payload, cms } = stack
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      siteName: '测试站',
      siteNameEn: 'Studio',
      descriptionEn: 'Design and research',
      navigation: [
        {
          label: '团队',
          labelEn: 'Team',
          href: en.slice(3),
          children: [{ label: '动态', labelEn: 'Updates', href: '/posts' }],
        },
      ],
      footerLinks: [{ label: '合作', labelEn: 'Partner', href: 'https://example.org/work' }],
    },
  })
  const target = await payload.create({
    collection: 'pages',
    data: {
      slug,
      title: '团队',
      titleEn: 'Team',
      content: heading('成员'),
      contentEn: heading('Meet our team'),
      seo: { title: '我们的团队' },
      seoEn: { title: 'Our team', description: 'Meet the team' },
      _status: 'published',
    },
  })
  await payload.create({
    collection: 'pages',
    data: {
      slug: 'home',
      title: '首页',
      titleEn: 'Home',
      content: heading('欢迎'),
      contentEn: [
        ...heading('Welcome'),
        linkText(target.id, '/posts?ref=home#news'),
        { blockType: 'callToAction', heading: 'Read more', href: '/about/team', label: 'Go' },
      ],
      _status: 'published',
    },
  })
  const redirect = await fetch(web + pagePath(slug) + '?ref=a&ref=b', { redirect: 'manual' })
  assert.equal(redirect.status, 308)
  assert.equal(new URL(redirect.headers.get('location')!, web).href, web + zh + '?ref=a&ref=b')
  assert.match(await visit(zh + '?ref=a&ref=b'), /成员/)
  assert.equal(await page.title(), '我们的团队')
  await page.getByRole('link', { name: 'English', exact: true }).click()
  await page.waitForURL(web + en + '?ref=a&ref=b')
  assert.match(await page.locator('main').innerText(), /Meet our team/)
  assert.equal(await page.title(), 'Our team')
  assert.equal(await attribute('html', 'lang'), 'en')
  assert.equal(await attribute('link[rel="canonical"]'), web + en)
  assert.equal(await attribute('link[hreflang="zh-CN"]'), web + zh)
  assert.equal(await attribute('link[hreflang="en"]'), web + en)
  assert.equal(await attribute('link[hreflang="x-default"]'), web + zh)
  assert.equal(await attribute('meta[property="og:locale"]', 'content'), 'en_US')
  assert.equal(await attribute('meta[name="description"]', 'content'), 'Meet the team')
  assert.equal(await attribute('header nav a:text-is("Team")'), en)
  assert.equal(await attribute('footer nav a:text-is("Partner")'), 'https://example.org/work')
  assert.match(await visit('/en'), /Welcome/)
  assert.equal(await page.getByRole('link', { name: 'Target' }).getAttribute('href'), en)
  assert.equal(await attribute('main a:text-is("External")'), '/en/posts?ref=home#news')
  assert.equal(await attribute('main a:has-text("Go")'), '/en/about/team')
  await payload.update({
    collection: 'pages',
    id: target.id,
    draft: true,
    data: {
      titleEn: 'Private version',
      contentEn: heading('Unpublished changes'),
      _status: 'draft',
    },
  })
  const api = 'pages/by-path?slug=' + encodeURIComponent(slug) + '&lang=en'
  await equalPublicRead(api, 'Team')
  assert.equal((await fetch(cms + '/api/' + api + '&lang=zh')).status, 400)
  await visit('/en/preview?slug=missing', 404)
  await visit('/zh/preview?type=post&id=-1', 404)
  assert.equal((await fetch(cms + '/api/' + api + '&draft=true')).status, 404)
  assert.doesNotMatch(await visit(en), /Unpublished/)
  const preview = '/en/preview?slug=' + encodeURIComponent(slug)
  assert.match(await visit(preview), /Unpublished changes/)
  assert.match((await attribute('meta[name=robots]', 'content'))!, /noindex/)
  assert.equal(await page.locator('link[rel=canonical]').count(), 0)
  const anonymousPreview = await fetch(web + preview)
  assert.doesNotMatch(await anonymousPreview.text(), /Unpublished changes/)
  await payload.update({ collection: 'pages', id: target.id, data: { _status: 'published' } })
  assert.match(await visit(en), /Unpublished changes/)
  assert.match(await visit(zh), /成员/)
  await payload.update({
    collection: 'pages',
    id: target.id,
    data: { slug: 'about/new', _status: 'published' },
  })
  for (const old of [en, zh, pagePath(slug)]) {
    assert.equal((await fetch(web + old, { redirect: 'manual' })).status, 404)
  }
  await visit('/en')
  assert.equal(
    await page.getByRole('link', { name: 'Target' }).getAttribute('href'),
    '/en/about/new',
  )
  for (const bad of [
    '/zh/about%2Fnew',
    '/zh/about%252Fnew',
    '/en/zh/about/new',
    '/fr/about/new',
    '/en/preview/invalid',
  ]) {
    await visit(bad, 404)
  }
})

test('partial translations are marked noindex until published and never appear as alternate URLs', async () => {
  const { web, payload, page } = stack
  const doc = await payload.create({
    collection: 'pages',
    data: {
      slug: 'help',
      title: '帮助',
      titleEn: 'Support',
      content: heading('中文帮助'),
      _status: 'published',
    },
  })
  assert.match(await visit('/en/help'), /translation pending/)
  assert.match(await page.locator('main').innerText(), /中文帮助/)
  assert.equal(await attribute('link[rel="canonical"]'), web + '/zh/help')
  assert.match((await attribute('meta[name="robots"]', 'content'))!, /noindex/)
  await visit('/zh/help')
  assert.equal(await page.locator('link[hreflang=en]').count(), 0)
  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { contentEn: heading('Get help'), _status: 'published' },
  })
  assert.match(await visit('/en/help'), /Get help/)
  assert.equal(await attribute('link[rel="canonical"]'), web + '/en/help')
  await visit('/zh/help')
  assert.equal(await attribute('link[hreflang=en]'), web + '/en/help')
  await payload.update({
    collection: 'pages',
    id: doc.id,
    data: { seo: { noIndex: true }, _status: 'published' },
  })
  await visit('/en/help')
  assert.equal(await page.locator('link[hreflang="zh-CN"]').count(), 0)
  assert.equal(await page.locator('link[hreflang="x-default"]').count(), 0)
})

test('translated articles, metadata, draft isolation, category paths and withdrawal', async () => {
  const { payload, page, web, cms } = stack
  const category = await payload.create({
    collection: 'categories',
    data: { title: '报道', titleEn: 'Reports', slug: 'press', sortOrder: 0 },
  })
  const text = (value: string) => ({
    root: {
      type: 'root',
      direction: 'ltr' as const,
      format: '' as const,
      indent: 0,
      version: 1,
      children: [
        {
          type: 'paragraph',
          version: 1,
          children: [{ type: 'text', text: value, version: 1, format: 0 }],
        },
      ],
    },
  })
  const post = await payload.create({
    collection: 'posts',
    data: {
      title: '首发',
      titleEn: 'New </script> report',
      slug: 'launch',
      category: category.id,
      sortOrder: 0,
      excerptEn: 'Highlights',
      body: text('原文'),
      bodyEn: text('English article body'),
      seoEn: { title: 'Press release' },
      _status: 'published',
    },
  })
  const path = '/en/posts/press/launch'
  assert.match(await visit('/en/posts/press'), /Highlights/)
  assert.equal(await attribute('main li a'), path)
  assert.match(await visit(path), /English article body/)
  assert.equal(await page.title(), 'Press release')
  assert.equal(await attribute('meta[property="og:type"]', 'content'), 'article')
  assert.equal(await attribute('meta[property="og:url"]', 'content'), web + path)
  assert.equal(await attribute('meta[name="description"]', 'content'), 'Highlights')
  const json = await page.locator('script[type="application/ld+json"]').textContent()
  assert.ok(json && !json.includes('</script>'))
  const graph = JSON.parse(json)['@graph']
  assert.deepEqual(
    graph.map((item: Record<string, string>) => item['@type']),
    ['Organization', 'WebSite', 'BreadcrumbList', 'Article'],
  )
  assert.equal(graph[3].headline, post.titleEn)
  assert.equal(graph[2].itemListElement.at(-2).name, 'Reports')
  await payload.update({
    collection: 'posts',
    id: post.id,
    draft: true,
    data: { titleEn: 'Draft only', bodyEn: text('Private draft'), _status: 'draft' },
  })
  await equalPublicRead('posts/slug/press/launch?lang=en', post.titleEn!)
  assert.match(await visit('/en/preview?type=post&id=' + post.id), /Private draft/)
  assert.doesNotMatch(await visit(path), /Private draft/)
  assert.match(await visit('/zh/posts/press/launch'), /原文/)
  await payload.update({ collection: 'categories', id: category.id, data: { slug: 'reports' } })
  await visit(path, 404)
  await visit('/zh/posts/press/launch', 404)
  assert.match(await visit('/en/posts/reports/launch'), /English article body/)
  assert.match(await visit('/en/posts/reports'), /Reports/)
  await payload.update({ collection: 'posts', id: post.id, data: { _status: 'draft' } })
  for (const lang of ['zh', 'en']) {
    await visit('/' + lang + '/posts/reports/launch', 404)
    assert.equal(
      (await page.request.get(cms + '/api/posts/slug/reports/launch?lang=' + lang)).status(),
      404,
    )
  }
})
