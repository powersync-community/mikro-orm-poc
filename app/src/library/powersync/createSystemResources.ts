import { CLIENT_MIGRATIONS, runClientMigrations } from '@/library/mikro-orm/clientMigrations';
import { CLIENT_ENTITIES } from '@/library/mikro-orm/entities';
import { AppSchema } from '@/library/powersync/AppSchema';
import { Migrator } from '@mikro-orm/migrations';
import { PowerSyncSqliteMikroORM, definePowerSyncSqliteConfig } from '@powersync/mikro-orm';
import { PowerSyncDatabase, WASQLiteOpenFactory } from '@powersync/web';
import Logger from 'js-logger';

export type SystemResources = {
  orm: PowerSyncSqliteMikroORM;
  powerSync: PowerSyncDatabase;
};

export async function createSystemResources(): Promise<SystemResources> {
  const adapter = new WASQLiteOpenFactory({
    dbFilename: 'example-v5.db',
    logger: Logger
  }).openDB();

  const orm = (await PowerSyncSqliteMikroORM.init(
    definePowerSyncSqliteConfig({
      powerSync: { database: adapter },
      entities: CLIENT_ENTITIES,
      extensions: [Migrator],
      migrations: {
        allOrNothing: false,
        migrationsList: CLIENT_MIGRATIONS,
        snapshot: false,
        transactional: false
      }
    })
  )) as PowerSyncSqliteMikroORM;

  await runClientMigrations(orm);
  await adapter.refreshSchema();

  const powerSync = new PowerSyncDatabase({
    database: adapter,
    schema: AppSchema,
    logger: Logger
  });

  // For console testing purposes
  (window as any)._powersync = powerSync;

  return { orm, powerSync };
}
