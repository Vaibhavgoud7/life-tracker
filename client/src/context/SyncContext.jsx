import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { healthApi, registerSyncListener } from '../services/api';

const SyncContext = createContext(null);

export const SyncProvider = ({ children }) => {
  const [syncState, setSyncState] = useState({
    status: 'syncing', // 'synced' | 'syncing' | 'disconnected' | 'offline' | 'error'
    detail: '',
  });

  const checkHealth = useCallback(async () => {
    try {
      const health = await healthApi.check();
      if (health?.db?.connected) {
        setSyncState({ status: 'synced', detail: 'MongoDB connected' });
      } else {
        setSyncState({
          status: 'disconnected',
          detail: 'Add MONGO_URI to server/.env to persist data',
        });
      }
    } catch {
      setSyncState({
        status: 'offline',
        detail: 'Backend server offline',
      });
    }
  }, []);

  useEffect(() => {
    const unregister = registerSyncListener((next) => {
      setSyncState((prev) => ({ ...prev, ...next }));
    });
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => {
      unregister();
      clearInterval(interval);
    };
  }, [checkHealth]);

  return (
    <SyncContext.Provider value={{ ...syncState, checkHealth }}>
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => useContext(SyncContext);
