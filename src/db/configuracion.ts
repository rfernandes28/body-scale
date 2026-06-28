import { useSQLiteContext } from 'expo-sqlite';

export function useConfiguracionDB() {
  const db = useSQLiteContext();

  const get = async (clave: string): Promise<string | null> => {
    const row = await db.getFirstAsync<{ valor: string }>(
      'SELECT valor FROM configuracion WHERE clave = ?',
      [clave],
    );
    return row?.valor ?? null;
  };

  const set = async (clave: string, valor: string): Promise<void> => {
    await db.runAsync(
      'INSERT OR REPLACE INTO configuracion (clave, valor) VALUES (?, ?)',
      [clave, valor],
    );
  };

  return { get, set };
}
