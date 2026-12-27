import * as migration_20261223_182827_initial from './20261223_182827_initial';
import * as migration_20261224_083405_stage1_content_model from './20261224_083405_stage1_content_model';
import * as migration_20261224_100856_stage6_new_home_blocks from './20261224_100856_stage6_new_home_blocks';
import * as migration_20261225_055616_stage7_orbit_layout from './20261225_055616_stage7_orbit_layout';
import * as migration_20261228_015000_repair_legacy_pages from './20261228_015000_repair_legacy_pages';

export const migrations = [
  {
    up: migration_20261223_182827_initial.up,
    down: migration_20261223_182827_initial.down,
    name: '20261223_182827_initial',
  },
  {
    up: migration_20261224_083405_stage1_content_model.up,
    down: migration_20261224_083405_stage1_content_model.down,
    name: '20261224_083405_stage1_content_model',
  },
  {
    up: migration_20261224_100856_stage6_new_home_blocks.up,
    down: migration_20261224_100856_stage6_new_home_blocks.down,
    name: '20261224_100856_stage6_new_home_blocks',
  },
  {
    up: migration_20261225_055616_stage7_orbit_layout.up,
    down: migration_20261225_055616_stage7_orbit_layout.down,
    name: '20261225_055616_stage7_orbit_layout'
  },
  {
    up: migration_20261228_015000_repair_legacy_pages.up,
    down: migration_20261228_015000_repair_legacy_pages.down,
    name: '20261228_015000_repair_legacy_pages',
  },
];
