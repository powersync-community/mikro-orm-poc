import type { CompilableQuery } from '@powersync/common';

export interface MikroOrmCompatibleQuerySource<RowType> {
  toQuery(): {
    sql: string;
    params: readonly unknown[];
  };
  execute(): Promise<RowType | RowType[]>;
}

/**
 * Converts a MikroORM query into a PowerSync `CompilableQuery`.
 *
 * This makes MikroORM query builders compatible with PowerSync watched query
 * APIs, including `@powersync/react`'s `useQuery` hook.
 */
export function toCompatibleQuery<RowType>(
  query: MikroOrmCompatibleQuerySource<RowType>
): CompilableQuery<RowType> {
  return {
    compile: () => {
      const compiled = query.toQuery();

      return {
        sql: compiled.sql,
        parameters: [...compiled.params]
      };
    },
    execute: async () => {
      const result = await query.execute();
      return Array.isArray(result) ? result : [result];
    }
  };
}
