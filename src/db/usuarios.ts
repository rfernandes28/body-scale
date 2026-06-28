import { useSQLiteContext } from 'expo-sqlite';

export type NivelActividad = 'SEDENTARIO' | 'LEVE' | 'MODERADO' | 'INTENSO' | 'EXTREMO';

export interface Usuario {
  id: number;
  nombre: string;
  fecha_nacimiento: string;
  genero: 'M' | 'F';
  altura_cm: number;
  nivel_actividad: NivelActividad;
  created_at: string;
}

export type NuevoUsuario = Omit<Usuario, 'id' | 'created_at'>;

export function useUsuariosDB() {
  const db = useSQLiteContext();

  const obtenerTodos = (): Promise<Usuario[]> =>
    db.getAllAsync<Usuario>('SELECT * FROM usuarios ORDER BY nombre ASC');

  const obtenerPorId = (id: number): Promise<Usuario | null> =>
    db.getFirstAsync<Usuario>('SELECT * FROM usuarios WHERE id = ?', [id]);

  const crear = async (u: NuevoUsuario): Promise<number> => {
    const r = await db.runAsync(
      `INSERT INTO usuarios (nombre, fecha_nacimiento, genero, altura_cm, nivel_actividad)
       VALUES (?, ?, ?, ?, ?)`,
      [u.nombre, u.fecha_nacimiento, u.genero, u.altura_cm, u.nivel_actividad],
    );
    return r.lastInsertRowId;
  };

  const actualizar = async (id: number, u: Partial<NuevoUsuario>): Promise<void> => {
    const campos = Object.keys(u).map(k => `${k} = ?`).join(', ');
    await db.runAsync(`UPDATE usuarios SET ${campos} WHERE id = ?`, [...Object.values(u), id]);
  };

  const eliminar = (id: number): Promise<void> =>
    db.runAsync('DELETE FROM usuarios WHERE id = ?', [id]).then(() => undefined);

  return { obtenerTodos, obtenerPorId, crear, actualizar, eliminar };
}
