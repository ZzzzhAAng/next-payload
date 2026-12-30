import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $guard$
  DECLARE
    reserved text[] := ARRAY['zh','en','sitemap.xml','robots.txt','llms.txt'];
  BEGIN
    IF EXISTS (SELECT 1 FROM pages WHERE lower(slug) = ANY(reserved))
      OR EXISTS (SELECT 1 FROM _pages_v WHERE latest AND lower(version_slug) = ANY(reserved)) THEN
      RAISE EXCEPTION 'Rename pages and latest drafts using /zh, /en, /sitemap.xml, /robots.txt or /llms.txt before migrating.';
    END IF;
  END; $guard$;
  ALTER TABLE "pages" ADD COLUMN "title_en" varchar;
  ALTER TABLE "pages" ADD COLUMN "seo_en_title" varchar;
  ALTER TABLE "pages" ADD COLUMN "seo_en_description" varchar;
  ALTER TABLE "pages" ADD COLUMN "seo_en_image_id" integer;
  ALTER TABLE "pages" ADD COLUMN "seo_en_no_index" boolean;
  ALTER TABLE "_pages_v" ADD COLUMN "version_title_en" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_seo_en_title" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_seo_en_description" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_seo_en_image_id" integer;
  ALTER TABLE "_pages_v" ADD COLUMN "version_seo_en_no_index" boolean;
  ALTER TABLE "categories" ADD COLUMN "title_en" varchar;
  ALTER TABLE "posts" ADD COLUMN "title_en" varchar;
  ALTER TABLE "posts" ADD COLUMN "excerpt_en" varchar;
  ALTER TABLE "posts" ADD COLUMN "body_en" jsonb;
  ALTER TABLE "posts" ADD COLUMN "seo_en_title" varchar;
  ALTER TABLE "posts" ADD COLUMN "seo_en_description" varchar;
  ALTER TABLE "posts" ADD COLUMN "seo_en_image_id" integer;
  ALTER TABLE "posts" ADD COLUMN "seo_en_no_index" boolean;
  ALTER TABLE "_posts_v" ADD COLUMN "version_title_en" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_excerpt_en" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_body_en" jsonb;
  ALTER TABLE "_posts_v" ADD COLUMN "version_seo_en_title" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_seo_en_description" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_seo_en_image_id" integer;
  ALTER TABLE "_posts_v" ADD COLUMN "version_seo_en_no_index" boolean;
  ALTER TABLE "site_settings_navigation_children" ADD COLUMN "label_en" varchar;
  ALTER TABLE "site_settings_navigation" ADD COLUMN "label_en" varchar;
  ALTER TABLE "site_settings_footer_links" ADD COLUMN "label_en" varchar;
  ALTER TABLE "site_settings_social_links" ADD COLUMN "label_en" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "site_name_en" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "description_en" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "address_en" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "copyright_en" varchar;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_seo_en_image_id_media_id_fk" FOREIGN KEY ("seo_en_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_seo_en_image_id_media_id_fk" FOREIGN KEY ("version_seo_en_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_seo_en_image_id_media_id_fk" FOREIGN KEY ("seo_en_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_seo_en_image_id_media_id_fk" FOREIGN KEY ("version_seo_en_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_seo_en_seo_en_image_idx" ON "pages" USING btree ("seo_en_image_id");
  CREATE INDEX "_pages_v_version_seo_en_version_seo_en_image_idx" ON "_pages_v" USING btree ("version_seo_en_image_id");
  CREATE INDEX "posts_seo_en_seo_en_image_idx" ON "posts" USING btree ("seo_en_image_id");
  CREATE INDEX "_posts_v_version_seo_en_version_seo_en_image_idx" ON "_posts_v" USING btree ("version_seo_en_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  -- The previous router cannot serve nested paths. Keep the rollback atomic.
  DO $rollback$
  DECLARE
    block_name text;
  BEGIN
    IF EXISTS (SELECT 1 FROM pages WHERE strpos(slug, '/') > 0)
      OR EXISTS (SELECT 1 FROM _pages_v WHERE latest AND strpos(version_slug, '/') > 0) THEN
      RAISE EXCEPTION 'Rename nested paths on pages and latest drafts before rolling back.';
    END IF;
    -- Both languages share block tables. Remove only English rows (nested arrays cascade).
    FOREACH block_name IN ARRAY ARRAY['hero', 'rich_text_section', 'media_block', 'video',
        'card_grid', 'stats', 'call_to_action', 'post_list', 'contact_form', 'faq'] LOOP
      EXECUTE format('DELETE FROM %I WHERE _path = $1', 'pages_blocks_' || block_name) USING 'contentEn';
      EXECUTE format('DELETE FROM %I WHERE _path = $1', '_pages_v_blocks_' || block_name) USING 'version.contentEn';
    END LOOP;
  END; $rollback$;
  ALTER TABLE "pages" DROP CONSTRAINT "pages_seo_en_image_id_media_id_fk";

  ALTER TABLE "_pages_v" DROP CONSTRAINT "_pages_v_version_seo_en_image_id_media_id_fk";

  ALTER TABLE "posts" DROP CONSTRAINT "posts_seo_en_image_id_media_id_fk";

  ALTER TABLE "_posts_v" DROP CONSTRAINT "_posts_v_version_seo_en_image_id_media_id_fk";

  DROP INDEX "pages_seo_en_seo_en_image_idx";
  DROP INDEX "_pages_v_version_seo_en_version_seo_en_image_idx";
  DROP INDEX "posts_seo_en_seo_en_image_idx";
  DROP INDEX "_posts_v_version_seo_en_version_seo_en_image_idx";
  ALTER TABLE "pages" DROP COLUMN "title_en";
  ALTER TABLE "pages" DROP COLUMN "seo_en_title";
  ALTER TABLE "pages" DROP COLUMN "seo_en_description";
  ALTER TABLE "pages" DROP COLUMN "seo_en_image_id";
  ALTER TABLE "pages" DROP COLUMN "seo_en_no_index";
  ALTER TABLE "_pages_v" DROP COLUMN "version_title_en";
  ALTER TABLE "_pages_v" DROP COLUMN "version_seo_en_title";
  ALTER TABLE "_pages_v" DROP COLUMN "version_seo_en_description";
  ALTER TABLE "_pages_v" DROP COLUMN "version_seo_en_image_id";
  ALTER TABLE "_pages_v" DROP COLUMN "version_seo_en_no_index";
  ALTER TABLE "categories" DROP COLUMN "title_en";
  ALTER TABLE "posts" DROP COLUMN "title_en";
  ALTER TABLE "posts" DROP COLUMN "excerpt_en";
  ALTER TABLE "posts" DROP COLUMN "body_en";
  ALTER TABLE "posts" DROP COLUMN "seo_en_title";
  ALTER TABLE "posts" DROP COLUMN "seo_en_description";
  ALTER TABLE "posts" DROP COLUMN "seo_en_image_id";
  ALTER TABLE "posts" DROP COLUMN "seo_en_no_index";
  ALTER TABLE "_posts_v" DROP COLUMN "version_title_en";
  ALTER TABLE "_posts_v" DROP COLUMN "version_excerpt_en";
  ALTER TABLE "_posts_v" DROP COLUMN "version_body_en";
  ALTER TABLE "_posts_v" DROP COLUMN "version_seo_en_title";
  ALTER TABLE "_posts_v" DROP COLUMN "version_seo_en_description";
  ALTER TABLE "_posts_v" DROP COLUMN "version_seo_en_image_id";
  ALTER TABLE "_posts_v" DROP COLUMN "version_seo_en_no_index";
  ALTER TABLE "site_settings_navigation_children" DROP COLUMN "label_en";
  ALTER TABLE "site_settings_navigation" DROP COLUMN "label_en";
  ALTER TABLE "site_settings_footer_links" DROP COLUMN "label_en";
  ALTER TABLE "site_settings_social_links" DROP COLUMN "label_en";
  ALTER TABLE "site_settings" DROP COLUMN "site_name_en";
  ALTER TABLE "site_settings" DROP COLUMN "description_en";
  ALTER TABLE "site_settings" DROP COLUMN "address_en";
  ALTER TABLE "site_settings" DROP COLUMN "copyright_en";`)
}
