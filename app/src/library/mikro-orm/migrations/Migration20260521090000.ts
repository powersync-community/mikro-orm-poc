import { Migration } from '@mikro-orm/migrations';
import { AppSchema } from '@/library/powersync/AppSchema';
import { Schema } from '@powersync/web';

const RAW_TABLE_WRITE_OPERATIONS = ['INSERT', 'UPDATE', 'DELETE'] as const;

export class Migration20260521090000 extends Migration {
  override isTransactional(): boolean {
    return false;
  }

  override up(): void {
    for (const rawTable of AppSchema.rawTables) {
      const tableJson = JSON.stringify(Schema.rawTableToJson(rawTable));

      for (const writeOperation of RAW_TABLE_WRITE_OPERATIONS) {
        const triggerName = `ps_raw_${rawTable.name}_${writeOperation.toLowerCase()}`;

        this.addSql(`DROP TRIGGER IF EXISTS ${quoteIdentifier(triggerName)}`);
        this.addSql(
          `SELECT powersync_create_raw_table_crud_trigger(${quoteString(tableJson)}, ${quoteString(triggerName)}, ${quoteString(writeOperation)})`,
        );
      }
    }
  }

  override down(): void {
    for (const rawTable of AppSchema.rawTables) {
      for (const writeOperation of RAW_TABLE_WRITE_OPERATIONS) {
        const triggerName = `ps_raw_${rawTable.name}_${writeOperation.toLowerCase()}`;

        this.addSql(`DROP TRIGGER IF EXISTS ${quoteIdentifier(triggerName)}`);
      }
    }
  }
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function quoteString(value: string) {
  return `'${value.replaceAll("'", "''")}'`;
}
