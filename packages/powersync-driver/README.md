# @powersync/mikro-orm

Experimental MikroORM driver for running MikroORM queries and mutations against a
PowerSync local SQLite database.

This package is part of the PowerSync MikroORM demo and should be treated as an
experiment, not a production-ready driver. The goal is to explore whether
MikroORM can provide an ergonomic entity/query layer on top of a PowerSync client
database.

## What It Does

- Uses MikroORM's SQLite platform for SQL generation and entity mapping.
- Executes reads and writes against an existing PowerSync database instance or
  PowerSync `DBAdapter`.
- Supports local MikroORM queries through `getAll()` and `getOptional()`.
- Supports local MikroORM mutations through `execute()`.
- Provides `definePowerSyncSqliteConfig()` as a convenience wrapper.
- Provides `toCompatibleQuery()` for using MikroORM query builders with
  PowerSync watched query APIs.

## Important Caveats

- This driver expects you to pass either an existing `PowerSyncDatabase`
  instance, a PowerSync `DBAdapter`, or an object shaped like
  `{ database: DBAdapter }`.
- Client-side entities should describe the PowerSync SQLite shape, not the
  backend Postgres entity shape.
- Raw tables are not required, but they let MikroORM own the local table
  definitions and avoid duplicating the client schema in PowerSync table
  declarations. When using raw tables, local table creation can be driven by
  MikroORM schema tooling before PowerSync is instantiated with the same
  adapter.
- `driverOptions` are passed as a factory to avoid MikroORM cloning the live
  PowerSync database instance during config merging.
- Browser apps using MikroORM may need to polyfill Node globals used by some
  transitive dependencies. In this demo we install `buffer` and assign
  `globalThis.Buffer` before the React app starts.
- The driver currently disables implicit MikroORM transactions.
- The Kysely dialect integration exists only as part of MikroORM's SQL driver
  plumbing. Query execution is routed directly through PowerSync.
- This workspace carries a small local patch for `@powersync/kysely-driver` so
  the MikroORM driver can hand it the database adapter shape used in the demo.
  That workaround should be a trivial upstream change in the actual PowerSync
  Kysely driver codebase.

## Installation

In this workspace:

```sh
pnpm add @powersync/mikro-orm
```

For this demo the app consumes the workspace package directly.

## Usage

```ts
import { PowerSyncSqliteMikroORM, definePowerSyncSqliteConfig } from '@powersync/mikro-orm';
import { powerSync } from './powersync';
import { LocalArticle, LocalComment, LocalUser } from './entities';

const orm = await PowerSyncSqliteMikroORM.init(
  definePowerSyncSqliteConfig(powerSync, {
    entities: [LocalArticle, LocalComment, LocalUser],
    dbName: ':memory:'
  })
);

const articles = await orm.em.find(LocalArticle, {}, {
  orderBy: { createdAt: 'desc' }
});
```

For raw-table migrations, open the underlying adapter first, run MikroORM
migrations against it, then construct PowerSync with the same adapter:

Generate entity-derived table migrations with MikroORM's CLI against a
Node-side SQLite config, then manually import those migration classes in the
browser bundle. Keep PowerSync raw-table CRUD trigger setup in a follow-up
manual migration because it is not part of MikroORM entity metadata.

```ts
import { PowerSyncDatabase, WASQLiteOpenFactory } from '@powersync/web';
import { PowerSyncSqliteMikroORM, definePowerSyncSqliteConfig } from '@powersync/mikro-orm';
import { Migrator } from '@mikro-orm/migrations';
import { Migration20260521085846 } from './migrations/Migration20260521085846';
import { Migration20260521090000 } from './migrations/Migration20260521090000';

const adapter = new WASQLiteOpenFactory({ dbFilename: 'app.db' }).openDB();

const orm = await PowerSyncSqliteMikroORM.init(
  definePowerSyncSqliteConfig({
    powerSync: { database: adapter },
    entities: [LocalArticle, LocalComment, LocalUser],
    extensions: [Migrator],
    migrations: {
      migrationsList: [
        { name: 'Migration20260521085846', class: Migration20260521085846 },
        { name: 'Migration20260521090000', class: Migration20260521090000 },
      ],
      snapshot: false,
      transactional: false,
    }
  })
);

await orm.migrator.up();

const powerSync = new PowerSyncDatabase({
  database: adapter,
  schema: AppSchema
});
```

## Watched Queries

Use `toCompatibleQuery()` to pass MikroORM query builders to PowerSync hooks such
as `@powersync/react`'s `useQuery`.

```tsx
import { useQuery } from '@powersync/react';
import { toCompatibleQuery } from '@powersync/mikro-orm';
import { LocalArticle } from './entities';
import { useClientOrm } from './MikroOrmContext';

export function ArticleList() {
  const orm = useClientOrm();
  const query = toCompatibleQuery(
    orm.em
      .fork({ clear: true })
      .createQueryBuilder(LocalArticle)
      .select('*')
      .orderBy({ createdAt: 'desc' })
  );
  const { data: articles, isLoading } = useQuery(query);

  return isLoading ? null : articles.map((article) => <div key={article.id}>{article.title}</div>);
}
```

## Entity Managers and Identity Maps

MikroORM entity managers maintain an identity map: a per-entity-manager cache of
loaded entities keyed by entity type and primary key. Loading the same row twice
through the same entity manager can return the same JavaScript object instance.
That is useful for server-side unit-of-work behavior, but it can be surprising
in a PowerSync client where SQLite changes are driven by sync and watched
queries.

The demo exposes a `ClientEntityManager` type alias for the MikroORM SQL entity
manager backed by the PowerSync SQLite driver. Helpers can accept this type when
they need to build queries or run local mutations.

For watched reads, prefer creating queries from a fresh forked entity manager so
MikroORM's identity map does not reuse stale entity instances across local sync
updates:

```ts
const { data: articles } = useMikroOrmQuery((em) =>
  em.createQueryBuilder(LocalArticle).select('*')
);
```

The demo hook handles the fork internally. For mutations, use a fresh fork as
well:

```ts
const orm = useClientOrm();

await createLocalArticle(orm.em.fork({ clear: true }), input);
```

In short: treat the entity manager as the typed MikroORM gateway to the local
PowerSync SQLite database, and be deliberate about identity-map lifetime on the
client.

## Entity Mapping

Define entities for the SQLite tables created by PowerSync. These may differ
from backend MikroORM entities because PowerSync maps Postgres types to SQLite
types.

For example, UUIDs and timestamps are typically represented as strings in the
local PowerSync database.

## Status

This package is intentionally small and experimental. It is useful for demo and
research work while the API shape is explored.

Future areas to investigate:

- Generating client entities from PowerSync schema metadata.
- Better transaction support.
- More complete test coverage across browser and Node PowerSync clients.
- A cleaner split between MikroORM SQL plumbing and direct PowerSync execution.
