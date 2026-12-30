import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categories" ADD COLUMN "archived" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DO $guard$
  BEGIN
    IF EXISTS (SELECT 1 FROM categories WHERE archived) THEN
      RAISE EXCEPTION 'Unarchive categories before rolling back to avoid making them public.';
    END IF;
  END; $guard$;
  ALTER TABLE "categories" DROP COLUMN "archived";`)
}
