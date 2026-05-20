import { bootstrap } from '../src/app.js';
import { initORM } from '../src/db.js';
import config from '../src/mikro-orm.config.js';
import { TestSeeder } from '../src/seeders/TestSeeder.js';

export async function initTestApp(port: number) {
  const testDbName = process.env.POSTGRES_TEST_DB
    ?? `${process.env.POSTGRES_DB ?? 'powersync_mikro_orm'}_test`;

  // this will create all the ORM services and cache them
  const { orm } = initORM({
    ...config,
    // no need for debug information, it would only pollute the logs
    debug: false,
    ...(process.env.TEST_DATABASE_URL
      ? { clientUrl: process.env.TEST_DATABASE_URL }
      : { dbName: testDbName }),
  });

  // recreate the schema so tests start from a clean PostgreSQL database
  await orm.schema.refreshDatabase();
  await orm.seeder.seed(TestSeeder);

  const { app } = await bootstrap(port, false);

  return app;
}
