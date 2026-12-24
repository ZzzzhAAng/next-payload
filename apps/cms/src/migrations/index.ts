import * as migration_20261223_182827_initial from './20261223_182827_initial';
import * as migration_20261224_083405_stage1_content_model from './20261224_083405_stage1_content_model';

export const migrations = [
  {
    up: migration_20261223_182827_initial.up,
    down: migration_20261223_182827_initial.down,
    name: '20261223_182827_initial',
  },
  {
    up: migration_20261224_083405_stage1_content_model.up,
    down: migration_20261224_083405_stage1_content_model.down,
    name: '20261224_083405_stage1_content_model'
  },
];
