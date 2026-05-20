import { Schema } from '@powersync/web';

export const RAW_TABLE_NAMES = ['user', 'article', 'tag', 'article_tags', 'comment'] as const;

export const AppSchema = new Schema({});

AppSchema.withRawTables(
  Object.fromEntries(
    RAW_TABLE_NAMES.map((tableName) => [
      tableName,
      {
        schema: {
          tableName,
        },
      },
    ]),
  ),
);

export type Database = (typeof AppSchema)['types'];
