import { CLIENT_ENTITIES } from './src/library/mikro-orm/entities';
import { defineConfig, NodeSqliteDialect, SqliteDriver } from '@powersync/mikro-orm';
import { Migrator } from '@mikro-orm/migrations';
import { fileURLToPath } from 'node:url';

// This config is for MikroORM's Node-based migration CLI only. The browser app
// still uses the PowerSync SQLite driver at runtime, but the CLI needs a normal
// Node SQLite dialect so it can diff the client entities and generate table DDL.
// Keep snapshots enabled and committed so follow-up migrations diff from the
// previous generated schema instead of treating the in-memory DB as empty.
export default defineConfig({
  baseDir: fileURLToPath(new URL('.', import.meta.url)),
  driver: SqliteDriver,
  dbName: ':memory:',
  driverOptions: new NodeSqliteDialect(':memory:'),
  entities: CLIENT_ENTITIES,
  extensions: [Migrator],
  migrations: {
    path: './src/library/mikro-orm/migrations',
    pathTs: './src/library/mikro-orm/migrations',
    snapshot: true,
  },
});
