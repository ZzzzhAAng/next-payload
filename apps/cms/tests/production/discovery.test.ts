import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stack, visit } from './fixture'

async function read(file: string) {
  const response = await fetch(stack.web + '/' + file)
  assert.equal(response.status, 200, file)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  return response.text()
}

test('discovery traverses a full excluded batch and 1,001 bilingual articles without leaking drafts', async () => {
  const { payload, web, cms, page } = stack
  const category = await payload.create({
    collection: 'categories',
    data: { title: '新闻', titleEn: 'News', slug: 'news', sortOrder: 0 },
  })
  const pageDoc = await payload.create({
    collection: 'pages',
    data: {
      slug: 'about/team',
      title: '团队',
      titleEn: 'Team',
      _status: 'published',
      content: [{ blockType: 'hero', heading: '中文' }],
      contentEn: [{ blockType: 'hero', heading: 'English' }],
    },
  })
  await payload.create({
    collection: 'pages',
    data: { slug: 'draft', title: 'Draft page', _status: 'draft' },
    draft: true,
  })
  await payload.create({
    collection: 'pages',
    data: {
      slug: 'untranslated',
      title: '仅中文',
      content: [{ blockType: 'hero', heading: '中文' }],
      titleEn: 'Incomplete',
      _status: 'published',
    },
  })
  const body = {
    root: {
      type: 'root',
      direction: 'ltr',
      indent: 0,
      format: '',
      version: 1,
      children: [
        {
          type: 'paragraph',
          version: 1,
          children: [{ type: 'text', version: 1, text: 'Body', format: 0 }],
        },
      ],
    },
  }
  // Use bulk rows only in this disposable stack. Put 100 excluded records first to test cursor progress.
  await payload.db.pool.query(
    `INSERT INTO posts (title,title_en,slug,category_id,body,body_en,_status,seo_no_index,seo_en_no_index,published_at)
     SELECT '文章 '||i,'Article '||i,CASE WHEN i<1 THEN 'excluded-'||abs(i) ELSE 'story-'||i END,
        $1,$2::jsonb,$2::jsonb,CASE WHEN i=1002 THEN 'draft' ELSE 'published' END::enum_posts_status,
        i<1,i<1,now() FROM generate_series(-99,1002) i ORDER BY i`,
    [category.id, JSON.stringify(body)],
  )
  const batch = cms + '/api/discovery?kind=posts'
  assert.equal((await fetch(batch + '&after=0')).status, 400)
  const first = await (await fetch(batch)).json()
  assert.deepEqual(first, { next: 100, entries: [] })
  assert.deepEqual(await (await page.request.get(batch)).json(), first)
  const xml = await read('sitemap.xml')
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
  const posts = urls.filter((url) => url.includes('/posts/'))
  assert.equal(posts.length, 2002)
  assert.equal(new Set(posts).size, 2002)
  assert.equal(urls.length, 2005)
  for (const lang of ['zh', 'en']) {
    assert.ok(urls.includes(`${web}/${lang}/about/team`))
    assert.ok(posts.includes(`${web}/${lang}/posts/news/story-1001`))
  }
  assert.ok(urls.includes(web + '/zh/untranslated'))
  assert.doesNotMatch(xml, /excluded-|story-1002|\/draft|\/en\/untranslated/)
  assert.match(xml, /hreflang="zh-CN"/)
  assert.match(xml, /hreflang="x-default"/)
  const llms = await read('llms.txt')
  assert.equal(llms.split('\n').filter((line) => line.includes('/posts/')).length, 2002)
  assert.match(llms, /Article 1001/)
  assert.doesNotMatch(llms, /excluded-|story-1002|\/draft|\/en\/untranslated/)
  const robots = await read('robots.txt')
  assert.ok(robots.includes('Sitemap: ' + web + '/sitemap.xml'))
  for (const lang of ['zh', 'en']) assert.ok(robots.includes('Disallow: /' + lang + '/preview'))
  assert.match(await visit('/en/posts/news/story-1001'), /Article 1001/)
  await visit('/zh/posts/news/story-1002', 404)

  await payload.update({
    collection: 'pages',
    id: pageDoc.id,
    data: { seoEn: { noIndex: true }, _status: 'published' },
  })
  const changed = await read('sitemap.xml')
  assert.ok(changed.includes(web + '/zh/about/team'))
  assert.ok(!changed.includes(web + '/en/about/team'))
  await payload.update({ collection: 'pages', id: pageDoc.id, data: { _status: 'draft' } })
  assert.doesNotMatch(await read('llms.txt'), /about\/team/)
})
