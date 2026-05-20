import { CLIENT_ENTITIES } from '@/library/mikro-orm/entities';
import { runClientMigrations } from '@/library/mikro-orm/clientMigrations';
import { AppSchema } from '@/library/powersync/AppSchema';
import {
  PowerSyncSqliteMikroORM,
  definePowerSyncSqliteConfig,
} from '@powersync/mikro-orm';
import { PowerSyncDatabase, WASQLiteOpenFactory } from '@powersync/web';
import Logger from 'js-logger';

export type SystemResources = {
  orm: PowerSyncSqliteMikroORM;
  powerSync: PowerSyncDatabase;
};

export async function createSystemResources(): Promise<SystemResources> {
  const adapter = new WASQLiteOpenFactory({
    dbFilename: 'example-v4.db',
    logger: Logger,
  }).openDB();

  const orm = (await PowerSyncSqliteMikroORM.init(
    definePowerSyncSqliteConfig(
      { database: adapter },
      {
        dbName: ':memory:',
        entities: CLIENT_ENTITIES,
      },
    ) as never,
  )) as PowerSyncSqliteMikroORM;

  await runClientMigrations(orm, adapter);
  await adapter.refreshSchema();

  const powerSync = new PowerSyncDatabase({
    database: adapter,
    schema: AppSchema,
    logger: Logger,
  });

  // For console testing purposes
  (window as any)._powersync = powerSync;

  return { orm, powerSync };
}
