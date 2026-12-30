import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { createLocalReq, getPayload } from 'payload'
import { migrations } from '../../src/migrations'
import { isolatedDatabase } from './stack'

test('upgrade an old database, restore a page revision, and remove only English blocks on rollback', async () => {
  await using cleanup = new AsyncDisposableStack()
  Object.assign(process.env, {
    DATABASE_URL: await isolatedDatabase(cleanup),
    PAYLOAD_DROP_DATABASE: 'false',
    PAYLOAD_SECRET: randomUUID(),
    WEB_URL: '',
    REVALIDATE_SECRET: '',
  })
  const { default: config } = await import('../../src/payload.config.js')
  const payload = await getPayload({ config })
  cleanup.defer(() => payload.db.pool.end())
  cleanup.defer(() => payload.destroy())

  const { pool } = payload.db
  const bilingual = migrations.findIndex((m) => m.name === '20261230_070114_bilingual')
  assert.ok(bilingual > 0)
  const args = { payload, db: payload.db.drizzle, req: await createLocalReq({}, payload) }
  for (const migration of migrations.slice(0, bilingual)) await migration.up(args)
  // Use only columns that existed before the upgrade, independent of the current Payload schema.
  await pool.query(`
    INSERT INTO categories (title,slug,sort_order) VALUES ('既有栏目','old',0);
    INSERT INTO media (alt,filename,mime_type) VALUES ('原图','old.png','image/png');
    INSERT INTO site_settings (site_name,logo_id) VALUES ('旧站点',1);
    INSERT INTO pages (title,slug,_status) VALUES ('已发布','original','published');
    INSERT INTO pages_blocks_hero (_parent_id,_path,_order,id,heading) VALUES (1,'content',1,'a','原文');
    INSERT INTO pages_blocks_media_block (_parent_id,_path,_order,id,media_id) VALUES (1,'content',2,'b',1);
    INSERT INTO _pages_v (parent_id,version_slug,version_title,version__status,latest)
      VALUES (1,'original','旧版本','published',false),(1,'EN','新草稿','draft',true);
    UPDATE _pages_v SET version_created_at=now(), version_updated_at=now();
    INSERT INTO _pages_v_blocks_hero (_parent_id,_path,_order,_uuid,heading)
      SELECT id,'version.content',1,'a','历史正文' FROM _pages_v;
    INSERT INTO _pages_v_blocks_media_block (_parent_id,_path,_order,_uuid,media_id)
      SELECT id,'version.content',2,'b',1 FROM _pages_v;
  `)
  await assert.rejects(migrations[bilingual].up(args), (error: Error) => {
    assert.match(String(error.cause ?? error), /Rename pages and latest drafts/)
    return true
  })
  await pool.query("UPDATE _pages_v SET version_slug='original' WHERE latest")
  await migrations[bilingual].up(args)
  const archive = migrations.find((m) => m.name === '20261230_081428_category_archive')!
  await archive.up(args)
  const category = () => payload.findByID({ collection: 'categories', id: 1 })
  assert.equal((await category()).archived, false)
  await payload.update({ collection: 'categories', id: 1, data: { archived: true } })
  await assert.rejects(archive.down(args), (error: Error) => {
    assert.match(String(error.cause ?? error), /Unarchive categories/)
    return true
  })
  assert.equal((await category()).archived, true)
  await payload.update({ collection: 'categories', id: 1, data: { archived: false } })
  await archive.down(args)
  assert.deepEqual((await pool.query('SELECT title,slug FROM categories')).rows, [
    { title: '既有栏目', slug: 'old' },
  ])
  const read = (draft = false) => payload.findByID({ collection: 'pages', id: 1, draft, depth: 0 })
  assert.equal((await read()).title, '已发布')
  assert.equal((await read(true)).title, '新草稿')
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  assert.equal(settings.siteName, '旧站点')
  assert.equal(settings.logo, 1)
  await payload.restoreVersion({ collection: 'pages', id: '1' })
  const original = await read()
  assert.equal(original.title, '旧版本')
  assert.deepEqual(
    original.content?.map((block) => block.blockType),
    ['hero', 'mediaBlock'],
  )
  assert.equal(
    original.content?.[0].blockType === 'hero' && original.content[0].heading,
    '历史正文',
  )
  assert.equal(original.content?.[1].blockType === 'mediaBlock' && original.content[1].media, 1)
  await payload.update({
    collection: 'pages',
    id: 1,
    data: {
      _status: 'published',
      slug: 'nested/page',
      titleEn: 'Translated',
      contentEn: [{ blockType: 'hero', heading: 'English' }],
    },
  })
  await assert.rejects(migrations[bilingual].down(args), (error: Error) => {
    assert.match(String(error.cause ?? error), /Rename nested paths/)
    return true
  })
  await payload.update({
    collection: 'pages',
    id: 1,
    data: { slug: 'original', _status: 'published' },
  })
  assert.equal((await read()).contentEn?.length, 1)
  await migrations[bilingual].down(args)
  const rows = async (query: string) => (await pool.query(query)).rows
  assert.deepEqual(await rows('SELECT title FROM pages'), [{ title: '旧版本' }])
  assert.deepEqual(await rows('SELECT _path,heading FROM pages_blocks_hero'), [
    { _path: 'content', heading: '历史正文' },
  ])
  assert.deepEqual(await rows('SELECT DISTINCT _path FROM _pages_v_blocks_hero'), [
    { _path: 'version.content' },
  ])
  assert.deepEqual(await rows('SELECT _order,media_id FROM pages_blocks_media_block'), [
    { _order: 2, media_id: 1 },
  ])
  assert.deepEqual(await rows('SELECT site_name,logo_id FROM site_settings'), [
    { site_name: '旧站点', logo_id: 1 },
  ])
})
