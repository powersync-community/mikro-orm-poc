import React from 'react';
import { PowerSyncSqliteMikroORM, type EntityManager } from '@powersync/mikro-orm';

export type ClientOrm = PowerSyncSqliteMikroORM;

const MikroOrmContext = React.createContext<ClientOrm | null>(null);

export function MikroOrmProvider({
  children,
  orm,
}: {
  children: React.ReactNode;
  orm: ClientOrm;
}) {
  return <MikroOrmContext.Provider value={orm}>{children}</MikroOrmContext.Provider>;
}

export function useClientOrm() {
  const orm = React.useContext(MikroOrmContext);
  if (!orm) {
    throw new Error('useClientOrm must be used after MikroORM has initialized');
  }

  return orm;
}

export type ClientEntityManager = EntityManager;
