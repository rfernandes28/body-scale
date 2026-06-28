import { createContext, useContext, useState, type ReactNode } from 'react';

import { type Usuario } from '@/db/usuarios';

interface UsuarioContextType {
  usuario: Usuario | null;
  setUsuario: (u: Usuario | null) => void;
}

const UsuarioContext = createContext<UsuarioContextType>({
  usuario: null,
  setUsuario: () => {},
});

export function UsuarioProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  return (
    <UsuarioContext.Provider value={{ usuario, setUsuario }}>
      {children}
    </UsuarioContext.Provider>
  );
}

export function useUsuarioActual() {
  return useContext(UsuarioContext);
}
