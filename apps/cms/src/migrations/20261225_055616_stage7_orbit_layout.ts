import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_card_grid_layout" AS ENUM('grid', 'orbit');
  CREATE TYPE "public"."enum__pages_v_blocks_card_grid_layout" AS ENUM('grid', 'orbit');
  CREATE TYPE "public"."enum_posts_blocks_card_grid_layout" AS ENUM('grid', 'orbit');
  CREATE TYPE "public"."enum__posts_v_blocks_card_grid_layout" AS ENUM('grid', 'orbit');
  ALTER TABLE "pages_blocks_card_grid" ADD COLUMN "layout" "enum_pages_blocks_card_grid_layout" DEFAULT 'grid';
  ALTER TABLE "_pages_v_blocks_card_grid" ADD COLUMN "layout" "enum__pages_v_blocks_card_grid_layout" DEFAULT 'grid';
  ALTER TABLE "posts_blocks_card_grid" ADD COLUMN "layout" "enum_posts_blocks_card_grid_layout" DEFAULT 'grid';
  ALTER TABLE "_posts_v_blocks_card_grid" ADD COLUMN "layout" "enum__posts_v_blocks_card_grid_layout" DEFAULT 'grid';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_card_grid" DROP COLUMN "layout";
  ALTER TABLE "_pages_v_blocks_card_grid" DROP COLUMN "layout";
  ALTER TABLE "posts_blocks_card_grid" DROP COLUMN "layout";
  ALTER TABLE "_posts_v_blocks_card_grid" DROP COLUMN "layout";
  DROP TYPE "public"."enum_pages_blocks_card_grid_layout";
  DROP TYPE "public"."enum__pages_v_blocks_card_grid_layout";
  DROP TYPE "public"."enum_posts_blocks_card_grid_layout";
  DROP TYPE "public"."enum__posts_v_blocks_card_grid_layout";`)
}
