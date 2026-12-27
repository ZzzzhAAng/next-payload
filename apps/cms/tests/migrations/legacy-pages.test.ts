import { type MigrateUpArgs, sql } from '@payloadcms/db-postgres'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import {
  createLocalReq,
  getPayload,
  handleEndpoints,
  type Payload,
  readMigrationFiles,
} from 'payload'
import sharp from 'sharp'

import { migrations } from '../../src/migrations/index'

const [initial, stage1, stage6, stage7, repair] = migrations
const upgrades = [stage1, stage6, stage7, repair]
let payload: Payload

before(async () => {
  const url = process.env.MIGRATION_TEST_DATABASE_URL
  assert.ok(
    url && new URL(url).pathname.endsWith('_migration_test'),
    'Use a dedicated empty *_migration_test database',
  )
  process.env.DATABASE_URL = url
  process.env.PAYLOAD_MIGRATING = 'true'
  process.env.PAYLOAD_DROP_DATABASE = 'false'
  process.env.WEB_URL = ''
  const { default: config } = await import('../../src/payload.config')
  payload = await getPayload({ config })
  const { rows } = await payload.db.pool.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
  )
  assert.equal(rows.length, 0, 'Refusing to run migration fixtures on an existing schema')
  const files = await readMigrationFiles({ payload })
  assert.equal(files[0].name, initial.name)
  await payload.db.migrate({ migrations: files.slice(0, 1) })
})

after(async () => {
  if (payload) {
    await payload.destroy()
    await payload.db.pool.end()
  }
})

// Start each SQL scenario at the initial schema. Roll back DDL as well as
// fixtures. Only the final test commits the upgrade to exercise the Local API.
async function scenario(run: (args: MigrateUpArgs) => Promise<void>) {
  const req = await createLocalReq({}, payload)
  const rollback = new Error('scenario complete')
  await assert.rejects(
    payload.db.drizzle.transaction(async (db) => {
      await run({ db, payload, req })
      throw rollback
    }),
    (error) => error === rollback,
  )
}

test('an empty installation and a settings-only upgrade preserve the required site names', async () => {
  for (const hasSettings of [false, true]) {
    await scenario(async (args) => {
      const { db } = args
      if (hasSettings) await db.execute(sql`INSERT INTO site_settings (site_name) VALUES ('旧站')`)
      for (const migration of upgrades) await migration.up(args)
      assert.deepEqual(
        (await db.execute(sql`SELECT sitename_zh, sitename_en FROM site_settings`)).rows,
        hasSettings ? [{ sitename_zh: '旧站', sitename_en: '旧站' }] : [],
      )
      for (const migration of [...upgrades].reverse()) await migration.down(args)
      assert.deepEqual(
        (await db.execute(sql`SELECT site_name FROM site_settings`)).rows,
        hasSettings ? [{ site_name: '旧站' }] : [],
      )
    })
  }
})

test('pages and versions round-trip without settings, including null draft titles', async () => {
  await scenario(async (args) => {
    const { db } = args
    await db.execute(sql`
      INSERT INTO pages (id, slug, title, _status) VALUES (1, 'home', '首页', 'published'), (2, 'draft', NULL, 'draft');
      INSERT INTO _pages_v (id, parent_id, version_title) VALUES (3, 1, '旧标题'), (4, 2, NULL);
      INSERT INTO pages_blocks_hero (_parent_id, _order, _path, id) VALUES (1, 1, 'content', 'hero');
      INSERT INTO _pages_v_blocks_hero (_parent_id, _order, _path, _uuid) VALUES (3, 1, 'version.content', 'hero');
    `)
    for (const migration of upgrades) await migration.up(args)
    const titles = await db.execute(
      sql`SELECT title_zh, title_en, seo_en_noindex FROM pages ORDER BY id`,
    )
    assert.deepEqual(titles.rows, [
      { title_zh: '首页', title_en: '首页', seo_en_noindex: true },
      { title_zh: null, title_en: null, seo_en_noindex: true },
    ])
    for (const migration of [...upgrades].reverse()) await migration.down(args)
    assert.deepEqual((await db.execute(sql`SELECT title FROM pages ORDER BY id`)).rows, [
      { title: '首页' },
      { title: null },
    ])
    assert.deepEqual((await db.execute(sql`SELECT version_title FROM _pages_v ORDER BY id`)).rows, [
      { version_title: '旧标题' },
      { version_title: null },
    ])
    assert.equal(
      (await db.execute(sql`SELECT _path FROM pages_blocks_hero`)).rows[0]._path,
      'content',
    )
    assert.equal(
      (await db.execute(sql`SELECT _path FROM _pages_v_blocks_hero`)).rows[0]._path,
      'version.content',
    )
  })
})

test('a failed upgrade rolls back DDL and data together', async () => {
  await scenario(async ({ db, req }) => {
    await db.execute(sql`
      INSERT INTO pages (id, slug, title) VALUES (1, 'draft', '原题');
      INSERT INTO pages_blocks_hero (_parent_id, _order, _path, id) VALUES (1, 1, 'unknown', 'hero');
    `)
    await assert.rejects(
      db.transaction(async (tx) => {
        await stage1.up({ db: tx, payload, req })
      }),
      /Unexpected pages_blocks_hero path/,
    )
    assert.equal((await db.execute(sql`SELECT title FROM pages`)).rows[0].title, '原题')
    assert.equal((await db.execute(sql`SELECT to_regclass('posts') AS name`)).rows[0].name, null)
  })
})

test('downgrade refuses a translated title before removing any columns', async () => {
  await scenario(async (args) => {
    const { db } = args
    await stage1.up(args)
    await db.execute(
      sql`INSERT INTO pages (slug, title_zh, title_en) VALUES ('test', '测试', 'Test')`,
    )
    await assert.rejects(
      db.transaction(async (tx) => stage1.down({ ...args, db: tx })),
      (error: Error) => String(error.cause).includes('Cannot downgrade bilingual data'),
    )
    assert.equal((await db.execute(sql`SELECT title_en FROM pages`)).rows[0].title_en, 'Test')
  })
})

test('repair rejects mixed Chinese content across types and preserves English edits on retry', async () => {
  await scenario(async (args) => {
    const { db } = args
    for (const migration of [stage1, stage6, stage7]) await migration.up(args)
    // Reproduce the state left by the original stage 1, including lost titles.
    await db.execute(sql`
      INSERT INTO pages (id, slug, title_en) VALUES (1, 'legacy', 'Edited'), (2, 'empty', NULL);
      INSERT INTO pages (id, slug, title_zh, title_en) VALUES (3, 'modern', '新', 'New');
      INSERT INTO _pages_v (id, parent_id) VALUES (11, 1);
      INSERT INTO pages_blocks_hero (_parent_id, _order, _path, id) VALUES (1, 1, 'content', 'original');
      INSERT INTO pages_blocks_research_list (_parent_id, _order, _path, id)
        VALUES (1, 1, 'content_en', 'translated');
      INSERT INTO _pages_v_blocks_media_block (_parent_id, _order, _path) VALUES (11, 1, 'version.content');
      INSERT INTO _pages_v_blocks_stats (_parent_id, _order, _path) VALUES (11, 1, 'version.content_zh');
      INSERT INTO payload_migrations (name, batch) VALUES ('20261224_083405_stage1_content_model', 2);
    `)
    await assert.rejects(
      db.transaction(async (tx) => {
        await repair.up({ ...args, db: tx })
      }),
      /Conflicting .*_pages_v IDs: 11/,
    )
    assert.equal(
      (await db.execute(sql`SELECT _path FROM pages_blocks_hero`)).rows[0]._path,
      'content',
    )
    await db.execute(sql`DELETE FROM _pages_v_blocks_stats WHERE _parent_id = 11`)
    await repair.up(args)
    await repair.up(args)
    assert.deepEqual(
      (await db.execute(sql`SELECT title_zh, title_en, seo_en_noindex FROM pages ORDER BY id`))
        .rows,
      [
        { title_zh: null, title_en: 'Edited', seo_en_noindex: false },
        { title_zh: null, title_en: null, seo_en_noindex: true },
        { title_zh: '新', title_en: 'New', seo_en_noindex: false },
      ],
    )
    assert.deepEqual((await db.execute(sql`SELECT id, _path FROM pages_blocks_hero`)).rows, [
      { id: 'original', _path: 'content_zh' },
    ])
    assert.equal(
      (await db.execute(sql`SELECT _path FROM pages_blocks_research_list`)).rows[0]._path,
      'content_en',
    )
    assert.equal(
      (await db.execute(sql`SELECT _path FROM _pages_v_blocks_media_block`)).rows[0]._path,
      'version.content_zh',
    )
    assert.equal(
      (await db.execute(sql`SELECT version_seo_en_noindex FROM _pages_v`)).rows[0]
        .version_seo_en_noindex,
      true,
    )
  })
})

test('published page, draft preview, media and historical version survive a real migration and retry', async (t) => {
  const pool = payload.db.pool
  const dir = await mkdtemp(join(tmpdir(), 'legacy-media-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const upload = payload.collections.media.config.upload
  assert.ok(upload)
  upload.staticDir = dir
  const image = await sharp({ create: { width: 2, height: 2, channels: 3, background: 'red' } })
    .png()
    .toBuffer()
  await writeFile(join(dir, 'old.png'), image)
  await pool.query(`
    INSERT INTO site_settings (site_name) VALUES ('旧站');
    INSERT INTO media (id, alt, filename, url, mime_type) VALUES (17, 'Legacy image', 'old.png', '/api/media/file/old.png', 'image/png');
    INSERT INTO pages (id, slug, title, _status) VALUES (10, 'home', '已发布', 'published');
    INSERT INTO _pages_v (id, parent_id, version_slug, version_title, version__status, latest, version_created_at, version_updated_at)
      VALUES (21, 10, 'home', '第一版', 'published', false, now(), now()),
             (22, 10, 'home', '草稿', 'draft', true, now(), now());
    INSERT INTO pages_blocks_hero (_parent_id, _path, _order, id, heading, image_id)
      VALUES (10, 'content', 1, 'hero', '欢迎', 17);
    INSERT INTO pages_blocks_rich_text_section (_parent_id, _path, _order, id, rich_text)
      VALUES (10, 'content', 2, 'rich', '{"root":{"type":"root","version":1,"children":[{"type":"paragraph","children":[{"type":"text","text":"原正文","format":0}]}]}}');
    INSERT INTO pages_blocks_media_block (_parent_id, _path, _order, id, media_id, caption)
      VALUES (10, 'content', 3, 'image', 17, '原图');
    INSERT INTO _pages_v_blocks_hero (_parent_id, _path, _order, _uuid, heading, image_id)
      VALUES (21, 'version.content', 1, 'hero', '最初', 17), (22, 'version.content', 1, 'hero', '预览', 17);
    INSERT INTO _pages_v_blocks_rich_text_section (_parent_id, _path, _order, _uuid, rich_text)
      SELECT 21, 'version.content', 2, id, rich_text FROM pages_blocks_rich_text_section;
    INSERT INTO _pages_v_blocks_media_block (_parent_id, _path, _order, _uuid, media_id, caption)
      SELECT 21, 'version.content', 3, id, media_id, caption FROM pages_blocks_media_block;
  `)
  // Compare the stored rows before restoreVersion writes any new versions.
  // Ignore only the path rename and optional hero fields added in stage 6.
  async function blockSnapshot() {
    const rows = []
    for (const prefix of ['pages', '_pages_v']) {
      for (const [kind, fields] of [
        ['hero', 'heading, subheading, image_id'],
        ['rich_text_section', 'rich_text'],
        ['media_block', 'media_id, caption'],
      ]) {
        const columns = prefix === 'pages' ? 'id' : 'id, _uuid'
        const result = await pool.query(
          `SELECT ${columns}, _order, _parent_id, block_name, ${fields}
           FROM ${prefix}_blocks_${kind} ORDER BY id`,
        )
        rows.push(result.rows)
      }
    }
    return rows
  }
  const beforeUpgrade = await blockSnapshot()
  await payload.db.migrate()
  await payload.db.migrate()
  assert.deepEqual(await blockSnapshot(), beforeUpgrade)
  assert.equal((await pool.query('SELECT * FROM payload_migrations')).rowCount, migrations.length)
  assert.deepEqual(
    (
      await pool.query(
        'SELECT id, parent_id, version_title_zh, version__status FROM _pages_v ORDER BY id',
      )
    ).rows,
    [
      { id: 21, parent_id: 10, version_title_zh: '第一版', version__status: 'published' },
      { id: 22, parent_id: 10, version_title_zh: '草稿', version__status: 'draft' },
    ],
  )

  const credentials = { email: 'test@example.com', password: 'migration-test' }
  await payload.create({ collection: 'users', data: credentials })
  const { token } = await payload.login({ collection: 'users', data: credentials })
  assert.ok(token)
  async function readPage(draft: boolean) {
    const request = new Request(`http://localhost/api/pages/slug/home?draft=${draft}`, {
      headers: draft ? { Authorization: `JWT ${token}` } : {},
    })
    const response = await handleEndpoints({ config: payload.config, request })
    assert.equal(response.status, 200)
    return response.json()
  }
  const page = await readPage(false)
  assert.equal(page.id, 10)
  assert.equal(page._status, 'published')
  assert.deepEqual(page.title, { zh: '已发布', en: '已发布' })
  assert.equal(page.seo.en.noindex, true)
  assert.deepEqual(page.content.en, [])
  assert.equal(page.content.zh.length, 3)
  assert.equal(page.content.zh[0].heading, '欢迎')
  assert.match(page.content.zh[0].image.url, /\/api\/media\/file\/old.png$/)
  const file = await handleEndpoints({
    config: payload.config,
    request: new Request(page.content.zh[0].image.url),
  })
  assert.equal(file.status, 200)
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), image)
  assert.match(page.content.zh[1].html, /原正文/)
  assert.equal(page.content.zh[2].media.alt, 'Legacy image')
  const preview = await readPage(true)
  assert.equal(preview._status, 'draft')
  assert.equal(preview.title.zh, '草稿')
  assert.equal(preview.content.zh[0].heading, '预览')

  const restored = await payload.restoreVersion({ collection: 'pages', id: '21', depth: 0 })
  assert.equal(restored.id, 10)
  assert.equal(restored.title_zh, '第一版')
  assert.equal(restored.title_en, '第一版')
  assert.deepEqual(
    restored.content_zh?.map((block) => block.id),
    ['hero', 'rich', 'image'],
  )
  const first = await readPage(false)
  assert.equal(first.content.zh[0].heading, '最初')
  assert.match(first.content.zh[1].html, /原正文/)
  assert.equal(first.content.zh[2].caption, '原图')
})
