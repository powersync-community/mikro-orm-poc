import React from 'react';
import { useQuery } from '@powersync/react';
import { toCompatibleQuery, type MikroOrmCompatibleQuerySource, type QueryBuilder } from '@powersync/mikro-orm';
import { useClientOrm, type ClientEntityManager } from './MikroOrmContext';

type PowerSyncUseQueryOptions = Parameters<typeof useQuery>[2];
type InferQueryRow<QuerySource> =
  QuerySource extends QueryBuilder<infer EntityType>
    ? EntityType
    : QuerySource extends { execute(...args: never[]): Promise<infer Result> }
    ? Result extends readonly (infer RowType)[]
      ? RowType
      : Result
    : never;

export function useMikroOrmQuery<QuerySource extends MikroOrmCompatibleQuerySource<unknown>>(
  createQuery: (em: ClientEntityManager) => QuerySource,
  deps: React.DependencyList = [],
  options?: PowerSyncUseQueryOptions
) {
  const orm = useClientOrm();
  const query = React.useMemo(
    () =>
      toCompatibleQuery<InferQueryRow<QuerySource>>(
        // Use a fresh identity map for watched queries so PowerSync-driven
        // SQLite changes are not hidden by cached MikroORM entity instances.
        createQuery(orm.em.fork({ clear: true }) as ClientEntityManager) as MikroOrmCompatibleQuerySource<
          InferQueryRow<QuerySource>
        >
      ),
    [orm, ...deps]
  );

  return useQuery<InferQueryRow<QuerySource>>(query, [], options);
}
