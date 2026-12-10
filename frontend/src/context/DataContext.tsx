import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import axios from 'axios';
import { errorMessage } from '../services/api';
import { listManutenzioni } from '../services/maintenanceService';
import { listVeicoli } from '../services/vehicleService';
import type { Manutenzione, Veicolo } from '../types';

interface DataContextValue {
  veicoli: Veicolo[];
  veicolo: Veicolo | undefined;
  selectVeicolo: (id: number) => void;
  manutenzioni: Manutenzione[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [veicoli, setVeicoli] = useState<Veicolo[]>([]);
  const [tutte, setTutte] = useState<Manutenzione[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [v, m] = await Promise.all([listVeicoli(), listManutenzioni()]);
      setVeicoli(v);
      setTutte(m);
      setError(null);
    } catch (e) {
      if (!axios.isCancel(e)) setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const veicolo = veicoli.find((v) => v.id === selectedId) ?? veicoli[0];

  const manutenzioni = useMemo(
    () => (veicolo ? tutte.filter((m) => m.meta.veicolo_id === veicolo.id) : []),
    [tutte, veicolo],
  );

  const value = useMemo(
    () => ({
      veicoli,
      veicolo,
      selectVeicolo: setSelectedId,
      manutenzioni,
      loading,
      error,
      reload,
    }),
    [veicoli, veicolo, manutenzioni, loading, error, reload],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve essere usato dentro DataProvider');
  return ctx;
}
