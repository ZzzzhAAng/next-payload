import * as migration_20261223_182827_initial from './20261223_182827_initial';
import * as migration_20261229_063705_articles_and_site from './20261229_063705_articles_and_site';
import * as migration_20261230_070114_bilingual from './20261230_070114_bilingual';
import * as migration_20261230_081428_category_archive from './20261230_081428_category_archive';

export const migrations = [
  {
    up: migration_20261223_182827_initial.up,
    down: migration_20261223_182827_initial.down,
    name: '20261223_182827_initial',
  },
  {
    up: migration_20261229_063705_articles_and_site.up,
    down: migration_20261229_063705_articles_and_site.down,
    name: '20261229_063705_articles_and_site',
  },
  {
    up: migration_20261230_070114_bilingual.up,
    down: migration_20261230_070114_bilingual.down,
    name: '20261230_070114_bilingual',
  },
  {
    up: migration_20261230_081428_category_archive.up,
    down: migration_20261230_081428_category_archive.down,
    name: '20261230_081428_category_archive'
  },
];
