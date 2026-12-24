import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pages_blocks_research_list_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"venue" varchar,
  	"year" varchar,
  	"title" varchar,
  	"image_id" integer,
  	"href" varchar
  );
  
  CREATE TABLE "pages_blocks_research_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"description" varchar,
  	"link_label" varchar,
  	"link_href" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_research_list_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"venue" varchar,
  	"year" varchar,
  	"title" varchar,
  	"image_id" integer,
  	"href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_research_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"description" varchar,
  	"link_label" varchar,
  	"link_href" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_research_list_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"venue" varchar,
  	"year" varchar,
  	"title" varchar,
  	"image_id" integer,
  	"href" varchar
  );
  
  CREATE TABLE "posts_blocks_research_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"description" varchar,
  	"link_label" varchar,
  	"link_href" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_posts_v_blocks_research_list_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"venue" varchar,
  	"year" varchar,
  	"title" varchar,
  	"image_id" integer,
  	"href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_posts_v_blocks_research_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"description" varchar,
  	"link_label" varchar,
  	"link_href" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "label" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "description" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "primary_cta_label" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "primary_cta_href" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "secondary_cta_label" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "secondary_cta_href" varchar;
  ALTER TABLE "pages_blocks_card_grid" ADD COLUMN "label" varchar;
  ALTER TABLE "pages_blocks_card_grid" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_card_grid" ADD COLUMN "description" varchar;
  ALTER TABLE "pages_blocks_card_grid" ADD COLUMN "link_label" varchar;
  ALTER TABLE "pages_blocks_card_grid" ADD COLUMN "link_href" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "label" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "description" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "primary_cta_label" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "primary_cta_href" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "secondary_cta_label" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "secondary_cta_href" varchar;
  ALTER TABLE "_pages_v_blocks_card_grid" ADD COLUMN "label" varchar;
  ALTER TABLE "_pages_v_blocks_card_grid" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_card_grid" ADD COLUMN "description" varchar;
  ALTER TABLE "_pages_v_blocks_card_grid" ADD COLUMN "link_label" varchar;
  ALTER TABLE "_pages_v_blocks_card_grid" ADD COLUMN "link_href" varchar;
  ALTER TABLE "posts_blocks_hero" ADD COLUMN "label" varchar;
  ALTER TABLE "posts_blocks_hero" ADD COLUMN "description" varchar;
  ALTER TABLE "posts_blocks_hero" ADD COLUMN "primary_cta_label" varchar;
  ALTER TABLE "posts_blocks_hero" ADD COLUMN "primary_cta_href" varchar;
  ALTER TABLE "posts_blocks_hero" ADD COLUMN "secondary_cta_label" varchar;
  ALTER TABLE "posts_blocks_hero" ADD COLUMN "secondary_cta_href" varchar;
  ALTER TABLE "posts_blocks_card_grid" ADD COLUMN "label" varchar;
  ALTER TABLE "posts_blocks_card_grid" ADD COLUMN "heading" varchar;
  ALTER TABLE "posts_blocks_card_grid" ADD COLUMN "description" varchar;
  ALTER TABLE "posts_blocks_card_grid" ADD COLUMN "link_label" varchar;
  ALTER TABLE "posts_blocks_card_grid" ADD COLUMN "link_href" varchar;
  ALTER TABLE "_posts_v_blocks_hero" ADD COLUMN "label" varchar;
  ALTER TABLE "_posts_v_blocks_hero" ADD COLUMN "description" varchar;
  ALTER TABLE "_posts_v_blocks_hero" ADD COLUMN "primary_cta_label" varchar;
  ALTER TABLE "_posts_v_blocks_hero" ADD COLUMN "primary_cta_href" varchar;
  ALTER TABLE "_posts_v_blocks_hero" ADD COLUMN "secondary_cta_label" varchar;
  ALTER TABLE "_posts_v_blocks_hero" ADD COLUMN "secondary_cta_href" varchar;
  ALTER TABLE "_posts_v_blocks_card_grid" ADD COLUMN "label" varchar;
  ALTER TABLE "_posts_v_blocks_card_grid" ADD COLUMN "heading" varchar;
  ALTER TABLE "_posts_v_blocks_card_grid" ADD COLUMN "description" varchar;
  ALTER TABLE "_posts_v_blocks_card_grid" ADD COLUMN "link_label" varchar;
  ALTER TABLE "_posts_v_blocks_card_grid" ADD COLUMN "link_href" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_links_huggingface" varchar;
  ALTER TABLE "pages_blocks_research_list_items" ADD CONSTRAINT "pages_blocks_research_list_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_research_list_items" ADD CONSTRAINT "pages_blocks_research_list_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_research_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_research_list" ADD CONSTRAINT "pages_blocks_research_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_research_list_items" ADD CONSTRAINT "_pages_v_blocks_research_list_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_research_list_items" ADD CONSTRAINT "_pages_v_blocks_research_list_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_research_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_research_list" ADD CONSTRAINT "_pages_v_blocks_research_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_research_list_items" ADD CONSTRAINT "posts_blocks_research_list_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_blocks_research_list_items" ADD CONSTRAINT "posts_blocks_research_list_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts_blocks_research_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_research_list" ADD CONSTRAINT "posts_blocks_research_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_blocks_research_list_items" ADD CONSTRAINT "_posts_v_blocks_research_list_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v_blocks_research_list_items" ADD CONSTRAINT "_posts_v_blocks_research_list_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v_blocks_research_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_blocks_research_list" ADD CONSTRAINT "_posts_v_blocks_research_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_research_list_items_order_idx" ON "pages_blocks_research_list_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_research_list_items_parent_id_idx" ON "pages_blocks_research_list_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_research_list_items_image_idx" ON "pages_blocks_research_list_items" USING btree ("image_id");
  CREATE INDEX "pages_blocks_research_list_order_idx" ON "pages_blocks_research_list" USING btree ("_order");
  CREATE INDEX "pages_blocks_research_list_parent_id_idx" ON "pages_blocks_research_list" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_research_list_path_idx" ON "pages_blocks_research_list" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_research_list_items_order_idx" ON "_pages_v_blocks_research_list_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_research_list_items_parent_id_idx" ON "_pages_v_blocks_research_list_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_research_list_items_image_idx" ON "_pages_v_blocks_research_list_items" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_research_list_order_idx" ON "_pages_v_blocks_research_list" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_research_list_parent_id_idx" ON "_pages_v_blocks_research_list" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_research_list_path_idx" ON "_pages_v_blocks_research_list" USING btree ("_path");
  CREATE INDEX "posts_blocks_research_list_items_order_idx" ON "posts_blocks_research_list_items" USING btree ("_order");
  CREATE INDEX "posts_blocks_research_list_items_parent_id_idx" ON "posts_blocks_research_list_items" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_research_list_items_image_idx" ON "posts_blocks_research_list_items" USING btree ("image_id");
  CREATE INDEX "posts_blocks_research_list_order_idx" ON "posts_blocks_research_list" USING btree ("_order");
  CREATE INDEX "posts_blocks_research_list_parent_id_idx" ON "posts_blocks_research_list" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_research_list_path_idx" ON "posts_blocks_research_list" USING btree ("_path");
  CREATE INDEX "_posts_v_blocks_research_list_items_order_idx" ON "_posts_v_blocks_research_list_items" USING btree ("_order");
  CREATE INDEX "_posts_v_blocks_research_list_items_parent_id_idx" ON "_posts_v_blocks_research_list_items" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_blocks_research_list_items_image_idx" ON "_posts_v_blocks_research_list_items" USING btree ("image_id");
  CREATE INDEX "_posts_v_blocks_research_list_order_idx" ON "_posts_v_blocks_research_list" USING btree ("_order");
  CREATE INDEX "_posts_v_blocks_research_list_parent_id_idx" ON "_posts_v_blocks_research_list" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_blocks_research_list_path_idx" ON "_posts_v_blocks_research_list" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_research_list_items" CASCADE;
  DROP TABLE "pages_blocks_research_list" CASCADE;
  DROP TABLE "_pages_v_blocks_research_list_items" CASCADE;
  DROP TABLE "_pages_v_blocks_research_list" CASCADE;
  DROP TABLE "posts_blocks_research_list_items" CASCADE;
  DROP TABLE "posts_blocks_research_list" CASCADE;
  DROP TABLE "_posts_v_blocks_research_list_items" CASCADE;
  DROP TABLE "_posts_v_blocks_research_list" CASCADE;
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "label";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "description";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "primary_cta_label";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "primary_cta_href";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "secondary_cta_label";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "secondary_cta_href";
  ALTER TABLE "pages_blocks_card_grid" DROP COLUMN "label";
  ALTER TABLE "pages_blocks_card_grid" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_card_grid" DROP COLUMN "description";
  ALTER TABLE "pages_blocks_card_grid" DROP COLUMN "link_label";
  ALTER TABLE "pages_blocks_card_grid" DROP COLUMN "link_href";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "label";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "description";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "primary_cta_label";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "primary_cta_href";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "secondary_cta_label";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "secondary_cta_href";
  ALTER TABLE "_pages_v_blocks_card_grid" DROP COLUMN "label";
  ALTER TABLE "_pages_v_blocks_card_grid" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_card_grid" DROP COLUMN "description";
  ALTER TABLE "_pages_v_blocks_card_grid" DROP COLUMN "link_label";
  ALTER TABLE "_pages_v_blocks_card_grid" DROP COLUMN "link_href";
  ALTER TABLE "posts_blocks_hero" DROP COLUMN "label";
  ALTER TABLE "posts_blocks_hero" DROP COLUMN "description";
  ALTER TABLE "posts_blocks_hero" DROP COLUMN "primary_cta_label";
  ALTER TABLE "posts_blocks_hero" DROP COLUMN "primary_cta_href";
  ALTER TABLE "posts_blocks_hero" DROP COLUMN "secondary_cta_label";
  ALTER TABLE "posts_blocks_hero" DROP COLUMN "secondary_cta_href";
  ALTER TABLE "posts_blocks_card_grid" DROP COLUMN "label";
  ALTER TABLE "posts_blocks_card_grid" DROP COLUMN "heading";
  ALTER TABLE "posts_blocks_card_grid" DROP COLUMN "description";
  ALTER TABLE "posts_blocks_card_grid" DROP COLUMN "link_label";
  ALTER TABLE "posts_blocks_card_grid" DROP COLUMN "link_href";
  ALTER TABLE "_posts_v_blocks_hero" DROP COLUMN "label";
  ALTER TABLE "_posts_v_blocks_hero" DROP COLUMN "description";
  ALTER TABLE "_posts_v_blocks_hero" DROP COLUMN "primary_cta_label";
  ALTER TABLE "_posts_v_blocks_hero" DROP COLUMN "primary_cta_href";
  ALTER TABLE "_posts_v_blocks_hero" DROP COLUMN "secondary_cta_label";
  ALTER TABLE "_posts_v_blocks_hero" DROP COLUMN "secondary_cta_href";
  ALTER TABLE "_posts_v_blocks_card_grid" DROP COLUMN "label";
  ALTER TABLE "_posts_v_blocks_card_grid" DROP COLUMN "heading";
  ALTER TABLE "_posts_v_blocks_card_grid" DROP COLUMN "description";
  ALTER TABLE "_posts_v_blocks_card_grid" DROP COLUMN "link_label";
  ALTER TABLE "_posts_v_blocks_card_grid" DROP COLUMN "link_href";
  ALTER TABLE "site_settings" DROP COLUMN "social_links_huggingface";`)
}
