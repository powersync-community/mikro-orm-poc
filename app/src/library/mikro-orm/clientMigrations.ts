import type { PowerSyncSqliteMikroORM } from '@powersync/mikro-orm';
import { AppSchema } from '@/library/powersync/AppSchema';
import { Schema, type DBAdapter } from '@powersync/web';

const RAW_TABLE_WRITE_OPERATIONS = ['INSERT', 'UPDATE', 'DELETE'] as const;

export async function runClientMigrations(orm: PowerSyncSqliteMikroORM, database: DBAdapter) {
  await orm.schema.update();
  await createRawTableCrudTriggers(database);
}

async function createRawTableCrudTriggers(database: DBAdapter) {
  for (const rawTable of AppSchema.rawTables) {
    const tableJson = JSON.stringify(Schema.rawTableToJson(rawTable));

    for (const writeOperation of RAW_TABLE_WRITE_OPERATIONS) {
      const triggerName = `ps_raw_${rawTable.name}_${writeOperation.toLowerCase()}`;

      await database.execute(`DROP TRIGGER IF EXISTS ${quoteIdentifier(triggerName)}`);
      await database.execute('SELECT powersync_create_raw_table_crud_trigger(?, ?, ?)', [
        tableJson,
        triggerName,
        writeOperation,
      ]);
    }
  }
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}
