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

export type PowerSyncSqliteDatabaseTarget =
  | AbstractPowerSyncDatabase
  | DBAdapter
  | {
      database: DBAdapter;
    };

export interface PowerSyncSqliteDriverOptions {
  powerSync?: PowerSyncSqliteDatabaseTarget;
  db?: PowerSyncSqliteDatabaseTarget;
  database?: PowerSyncSqliteDatabaseTarget;
}

export type PowerSyncSqliteOptions = Omit<Partial<Options<PowerSyncSqliteDriver>>, 'driver' | 'driverOptions'>;

export function definePowerSyncSqliteConfig(
  database: PowerSyncSqliteDatabaseTarget,
  options: PowerSyncSqliteOptions = {}
): Partial<Options<PowerSyncSqliteDriver>> {
  // Convenience entrypoint for experiments that already own a PowerSync database
  // instance and only need MikroORM wired to it.
  return defineConfig({
    driver: PowerSyncSqliteDriver,
    dbName: ':memory:',
    implicitTransactions: false,
    ...options,
    // MikroORM deep-merges config values with clone.js. Passing the live
    // database target directly would clone it and strip runtime state.
    driverOptions: () => ({ database })
  } as Partial<Options<PowerSyncSqliteDriver>>);
}

export class PowerSyncSqliteConnection extends BaseSqliteConnection {
  #database?: DBAdapter;

  override createKyselyDialect(options: Dictionary & PowerSyncSqliteDriverOptions): Dialect {
    const database = resolveDatabaseTarget(options.powerSync ?? options.db ?? options.database);
    if (!database) {
      throw new Error('PowerSyncSqliteDriver requires a PowerSync database or DBAdapter target via driverOptions.database.');
    }

    this.#database = database;

    // This is the actual driver handoff: MikroORM still uses its SQLite platform,
    // but Kysely executes through the PowerSync-compatible database adapter
    // instead of better-sqlite3.
    return new PowerSyncDialect({ db: database as unknown as AbstractPowerSyncDatabase }) as unknown as Dialect;
  }
}

function resolveDatabaseTarget(target: PowerSyncSqliteDatabaseTarget | undefined): DBAdapter | undefined {
  if (!target) {
    return undefined;
  }

  if ('database' in target) {
    return target.database;
  }

  return target;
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
  constructor(options: PowerSyncSqliteOptions) {
    super(
      defineConfig({
        driver: PowerSyncSqliteDriver,
        implicitTransactions: false,
        ...options
      } as Partial<Options<PowerSyncSqliteDriver>>) as Partial<Options<PowerSyncSqliteDriver>>
    );
  }
}
