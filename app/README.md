# PowerSync + MikroORM Articles Demo App

A Vite + React client for the PowerSync MikroORM articles demo. The app signs in through the local Fastify backend, reads synced article data from PowerSync's local SQLite database, and sends article/comment writes to backend API routes backed by MikroORM and PostgreSQL.

## What's Included

- Vite + React with TypeScript
- Material UI for the article interface
- PowerSync React hooks for local SQLite reads and sync status
- PowerSync Web SDK with WA-SQLite local storage
- Backend-authenticated PowerSync connector using the backend JWT and JWKS flow
- PowerSync raw tables created locally from the client-side MikroORM entities

## Local Development

From the repo root:

```bash
pnpm dev:local
```

This starts the local PostgreSQL and PowerSync Docker services, then starts the MikroORM backend and Vite dev server. PowerSync is configured to reach the backend JWKS endpoint through `host.docker.internal`.

The app defaults to local services, so `app/.env.local` is optional. Use `app/.env.template` when overriding service URLs.

## Useful Commands

```bash
pnpm --filter @powersync/mikro-orm-articles-demo dev
pnpm --filter @powersync/mikro-orm-articles-demo build
```

## Client Local Schema

The app uses PowerSync raw tables, so `src/library/powersync/AppSchema.ts` only declares the synced table names. The local SQLite table definitions come from the client-side MikroORM entities in `src/library/mikro-orm/entities.ts`.

On startup, `src/library/powersync/createSystemResources.ts` opens a WA-SQLite `DBAdapter`, passes `{ database: adapter }` to MikroORM, runs the statically registered MikroORM client migrations from `src/library/mikro-orm/clientMigrations.ts`, and only then creates the `PowerSyncDatabase` with that same adapter.

Use MikroORM's CLI config at `mikro-orm.config.ts` to generate table migrations from the client entities:

```bash
pnpm --filter @powersync/mikro-orm-articles-demo migration:create
```

The config uses MikroORM's Node SQLite dialect only for migration tooling. The browser app still uses the PowerSync SQLite driver in `src/library/powersync/createSystemResources.ts`, then manually imports the generated migration classes through `src/library/mikro-orm/clientMigrations.ts`. The generated `.snapshot-*.json` file must be committed with migrations, otherwise the CLI has no previous client schema to diff against and will generate another full table-creation migration.

The current table migration was generated with:

```bash
pnpm --filter @powersync/mikro-orm-articles-demo migration:create -- --initial
```

PowerSync raw-table CRUD triggers are not derived from MikroORM entity metadata, so keep them in explicit follow-up migrations. The current trigger migration was created manually after the table migration and then added to `CLIENT_MIGRATIONS` after the generated table migration. Keep the client entities in sync with the PowerSync sync rules when adding or changing synced columns.

## Environment Variables

| Variable             | Default                 | Description                       |
| -------------------- | ----------------------- | --------------------------------- |
| `VITE_BACKEND_URL`   | `http://localhost:3001` | Local Fastify backend API         |
| `VITE_POWERSYNC_URL` | `http://localhost:8080` | Local PowerSync service endpoint  |

## Data Flow

Article, tag, author, join-table, and comment rows are streamed from PostgreSQL through PowerSync into the browser's local SQLite database. React views use `useQuery` to render from SQLite. Writes are sent to the backend API, persisted through MikroORM, and then replicated back down through PowerSync.

## Learn More

- [PowerSync Documentation](https://docs.powersync.com/)
- [MikroORM Documentation](https://mikro-orm.io/docs)
- [PowerSync Discord](https://discord.gg/powersync)
