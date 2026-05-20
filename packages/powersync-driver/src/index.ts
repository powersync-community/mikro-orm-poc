export * from '@mikro-orm/sql';
export * from './compatibleQuery.js';
export * from './PowerSyncSqliteDriver.js';
export {
  definePowerSyncSqliteConfig,
  PowerSyncSqliteMikroORM
} from './PowerSyncSqliteDriver.js';

import { type AbstractSqlDriver, SqlEntityManager } from '@mikro-orm/sql';
import type { PowerSyncSqliteDriver } from './PowerSyncSqliteDriver.js';

export type EntityManager<Driver extends AbstractSqlDriver = PowerSyncSqliteDriver> = SqlEntityManager<Driver>;
export const EntityManager = SqlEntityManager;
