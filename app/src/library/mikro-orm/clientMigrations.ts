import type { PowerSyncSqliteMikroORM } from '@powersync/mikro-orm';
import { Migration20260521085846 } from './migrations/Migration20260521085846';
import { Migration20260521090000 } from './migrations/Migration20260521090000';

// The web app bundle cannot rely on MikroORM's filesystem-based migration
// discovery, so client migrations are imported and listed explicitly here.
export const CLIENT_MIGRATIONS = [
  {
    name: 'Migration20260521085846',
    class: Migration20260521085846,
  },
  {
    name: 'Migration20260521090000',
    class: Migration20260521090000,
  },
];

export async function runClientMigrations(orm: PowerSyncSqliteMikroORM) {
  await orm.migrator.up();
}
