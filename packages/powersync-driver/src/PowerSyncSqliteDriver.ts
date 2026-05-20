import {
  defineConfig,
  type Configuration,
  type Constructor,
  type Dictionary,
  type Options
} from '@mikro-orm/core';
import { AbstractSqlDriver, BaseSqliteConnection, SqlitePlatform, SqlMikroORM } from '@mikro-orm/sql';
import type { AbstractPowerSyncDatabase, DBAdapter } from '@powersync/common';
import { PowerSyncDialect } from '@powersync/kysely-driver';
import type { Dialect } from 'kysely';

export type PowerSyncDatabaseLike = {
  database: DBAdapter
}

export type PowerSyncSqliteDriverOptions = Omit<Partial<Options<PowerSyncSqliteDriver>>, 'driver' | 'driverOptions'> & {
  powerSync: PowerSyncDatabaseLike;
}

export function definePowerSyncSqliteConfig(
  options: PowerSyncSqliteDriverOptions,
): Partial<Options<PowerSyncSqliteDriver>> {
  // Convenience entrypoint for experiments that already own a PowerSync database
  // instance and only need MikroORM wired to it.
  return defineConfig({
    driver: PowerSyncSqliteDriver,
    dbName: options.powerSync.database.name,
    implicitTransactions: false,
    ...options,
    // MikroORM deep-merges config values with clone.js. Passing the live
    // database target directly would clone it and strip runtime state.
    driverOptions: () => ({powerSync: options.powerSync})
  } as Partial<Options<PowerSyncSqliteDriver>>);
}

export class PowerSyncSqliteConnection extends BaseSqliteConnection {

  override createKyselyDialect(options: Dictionary & PowerSyncSqliteDriverOptions): Dialect {
    const {powerSync} = options
    if (!powerSync) {
      throw new Error('PowerSyncSqliteDriver requires a PowerSync database or DBAdapter target via driverOptions.database.');
    }

    // This is the actual driver handoff: MikroORM still uses its SQLite platform,
    // but Kysely executes through the PowerSync-compatible database adapter
    // instead of better-sqlite3.
    return new PowerSyncDialect(
      // TODO, it would be great if our Kysely driver accepted a DBAdapter here instead
      // Reason for this is we'd like to instantiate MikroORM with a DBAdapter to perform migrations 
      // before configuring the PowerSyncDatabase.
      {db: powerSync.database as unknown as AbstractPowerSyncDatabase}
    ) as unknown as Dialect; // The cast here is due to potential Kysely version mismatches.
  }
}


// The ORM-facing driver intentionally keeps SqlitePlatform. The experiment is
// about swapping the SQL execution layer, not changing MikroORM's SQLite rules.
export class PowerSyncSqliteDriver extends AbstractSqlDriver<PowerSyncSqliteConnection> {
  constructor(config: Configuration) {
    super(config, new SqlitePlatform(), PowerSyncSqliteConnection, ['kysely', '@powersync/common']);
  }

  /** @inheritDoc */
  override getORMClass(): Constructor<PowerSyncSqliteMikroORM> {
    return PowerSyncSqliteMikroORM;
  }
}

export class PowerSyncSqliteMikroORM extends SqlMikroORM<PowerSyncSqliteDriver> {
  constructor(options: PowerSyncSqliteDriverOptions) {
    super(
      defineConfig({
        driver: PowerSyncSqliteDriver,
        implicitTransactions: false,
        ...options
      } as Partial<Options<PowerSyncSqliteDriver>>) as Partial<Options<PowerSyncSqliteDriver>>
    );
  }
}
