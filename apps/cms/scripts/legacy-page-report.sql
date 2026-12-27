-- Potential losses include intentionally untitled drafts. Review against the
-- pre-upgrade backup before restoring. Version IDs are not page IDs.
SELECT 'page' AS kind, id, id AS page_id, slug, _status::text AS status
FROM pages WHERE nullif(title_zh, '') IS NULL OR nullif(title_en, '') IS NULL
UNION ALL
SELECT 'version', id, parent_id, version_slug, version__status::text
FROM _pages_v WHERE nullif(version_title_zh, '') IS NULL OR nullif(version_title_en, '') IS NULL
ORDER BY kind, id;

-- Translation review queue. Editors can also set noindex intentionally.
SELECT id, slug, _status, title_zh, title_en
FROM pages WHERE seo_en_noindex IS TRUE ORDER BY id;
