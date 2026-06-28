import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useConfiguracionDB } from '@/db/configuracion';

export type ModoTema = 'light' | 'dark' | 'system';

interface TemaContextType {
  modo: ModoTema;
  setModo: (m: ModoTema) => void;
}

const TemaContext = createContext<TemaContextType>({
  modo: 'system',
  setModo: () => {},
});

export function TemaProvider({ children }: { children: ReactNode }) {
  const db = useConfiguracionDB();
  const [modo, setModoState] = useState<ModoTema>('system');

  useEffect(() => {
    db.get('tema').then(v => {
      if (v === 'light' || v === 'dark' || v === 'system') {
        setModoState(v);
      }
    });
  }, []);

  const setModo = useCallback((m: ModoTema) => {
    setModoState(m);
    db.set('tema', m);
  }, [db]);

  return (
    <TemaContext.Provider value={{ modo, setModo }}>
      {children}
    </TemaContext.Provider>
  );
}

export function useTema() {
  return useContext(TemaContext);
}
