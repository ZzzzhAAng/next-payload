-- Run with psql from a private directory holding exports of the SAME site's
-- pre-stage-1 backup. See the repository README.md for the export queries.
\set ON_ERROR_STOP on
BEGIN;
CREATE TEMP TABLE old_pages (
  id integer PRIMARY KEY, slug varchar, created_at timestamptz NOT NULL, title varchar
) ON COMMIT DROP;
CREATE TEMP TABLE old_versions (
  id integer PRIMARY KEY, parent_id integer, version_slug varchar,
  created_at timestamptz NOT NULL, version_title varchar
) ON COMMIT DROP;
\copy old_pages FROM 'legacy-pages.csv' WITH (FORMAT csv, HEADER MATCH)
\copy old_versions FROM 'legacy-versions.csv' WITH (FORMAT csv, HEADER MATCH)

-- Reject mismatched IDs or a different site's backup before changing any row.
DO $$ BEGIN
  IF EXISTS (
    SELECT FROM pages p JOIN old_pages b USING (id)
    WHERE (p.created_at, p.slug) IS DISTINCT FROM (b.created_at, b.slug)
  ) OR EXISTS (
    SELECT FROM _pages_v v JOIN old_versions b USING (id)
    WHERE (v.created_at, v.parent_id, v.version_slug)
      IS DISTINCT FROM (b.created_at, b.parent_id, b.version_slug)
  ) THEN
    RAISE EXCEPTION 'Page or version identity mismatch. Check the backup and reconcile changes first.';
  END IF;
END $$;

UPDATE pages p SET
  title_zh = coalesce(nullif(p.title_zh, ''), b.title),
  title_en = coalesce(nullif(p.title_en, ''), b.title)
FROM old_pages b
WHERE b.id = p.id AND nullif(b.title, '') IS NOT NULL
  AND (nullif(p.title_zh, '') IS NULL OR nullif(p.title_en, '') IS NULL);

UPDATE _pages_v v SET
  version_title_zh = coalesce(nullif(v.version_title_zh, ''), b.version_title),
  version_title_en = coalesce(nullif(v.version_title_en, ''), b.version_title)
FROM old_versions b
WHERE b.id = v.id AND nullif(b.version_title, '') IS NOT NULL
  AND (nullif(v.version_title_zh, '') IS NULL OR nullif(v.version_title_en, '') IS NULL);
COMMIT;
