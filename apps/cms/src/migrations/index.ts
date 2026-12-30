import * as migration_20261223_182827_initial from './20261223_182827_initial';
import * as migration_20261229_063705_articles_and_site from './20261229_063705_articles_and_site';

export const migrations = [
  {
    up: migration_20261223_182827_initial.up,
    down: migration_20261223_182827_initial.down,
    name: '20261223_182827_initial',
  },
  {
    up: migration_20261229_063705_articles_and_site.up,
    down: migration_20261229_063705_articles_and_site.down,
    name: '20261229_063705_articles_and_site'
  },
];
