import { NavigationPanelContextProvider } from '@/components/navigation/NavigationPanelContext';
import { useAuth } from '@/library/auth/AuthContext';
import { MikroOrmProvider } from '@/library/mikro-orm/MikroOrmContext';
import { createSystemResources, type SystemResources } from '@/library/powersync/createSystemResources';
import { DemoConnector } from '@/library/powersync/DemoConnector';
import { CircularProgress } from '@mui/material';
import { PowerSyncContext } from '@powersync/react';
import { SyncStreamConnectionMethod } from '@powersync/web';
import Logger from 'js-logger';
import React, { Suspense } from 'react';

// Linting thinks this is a hook due to it's name
Logger.useDefaults(); // eslint-disable-line
Logger.setLevel(Logger.DEBUG);

const ConnectorContext = React.createContext<DemoConnector | null>(null);
export const useConnector = () => React.useContext(ConnectorContext);

/** Connects PowerSync once an authenticated backend token is available. */
const AuthAwareSystemProvider = ({ children }: { children: React.ReactNode }) => {
  const { token, isAuthenticated } = useAuth();
  const [connector] = React.useState(() => new DemoConnector());
  const [resources, setResources] = React.useState<SystemResources | null>(null);
  const [startupError, setStartupError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    let nextResources: SystemResources | undefined;

    async function initResources() {
      const createdResources = await createSystemResources();

      if (cancelled) {
        await createdResources.powerSync.close();
        await createdResources.orm.close(true);
        return;
      }

      nextResources = createdResources;
      setResources(createdResources);
    }

    void initResources().catch((error) => {
      if (!cancelled) {
        setStartupError(error instanceof Error ? error : new Error('Failed to start local database'));
      }
    });

    return () => {
      cancelled = true;
      setResources(null);
      void nextResources?.powerSync.close();
      void nextResources?.orm.close(true);
    };
  }, []);

  React.useEffect(() => {
    connector.setAuthToken(token);
  }, [connector, token]);

  React.useEffect(() => {
    if (resources && token && isAuthenticated) {
      resources.powerSync.connect(connector, { connectionMethod: SyncStreamConnectionMethod.HTTP });
    } else {
      resources?.powerSync.disconnect();
    }
  }, [connector, isAuthenticated, resources, token]);

  if (startupError) {
    throw startupError;
  }

  if (!resources) {
    return <CircularProgress />;
  }

  return (
    <Suspense fallback={<CircularProgress />}>
      <ConnectorContext.Provider value={connector}>
        <MikroOrmProvider orm={resources.orm}>
          <PowerSyncContext.Provider value={resources.powerSync}>
            <NavigationPanelContextProvider>{children}</NavigationPanelContextProvider>
          </PowerSyncContext.Provider>
        </MikroOrmProvider>
      </ConnectorContext.Provider>
    </Suspense>
  );
};

/** Provides the demo-wide PowerSync, connector, and navigation contexts. */
export const SystemProvider = ({ children }: { children: React.ReactNode }) => {
  return <AuthAwareSystemProvider>{children}</AuthAwareSystemProvider>;
};

export default SystemProvider;
