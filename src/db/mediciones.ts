import { useSQLiteContext } from 'expo-sqlite';

export interface Medicion {
  id: number;
  usuario_id: number;
  fecha: string;
  peso_kg: number;
  impedancia_ohm: number | null;
  bmi: number | null;
  grasa_pct: number | null;
  masa_muscular_kg: number | null;
  agua_pct: number | null;
  masa_osea_kg: number | null;
  masa_magra_kg: number | null;
  grasa_visceral: number | null;
  bmr_kcal: number | null;
  tdee_kcal: number | null;
  proteina_pct: number | null;
  cintura_cm: number | null;
  cadera_cm: number | null;
  notas: string | null;
  created_at: string;
}

export type NuevaMedicion = Omit<Medicion, 'id' | 'created_at'>;

export function useMedicionesDB() {
  const db = useSQLiteContext();

  const obtenerPorUsuario = (usuarioId: number, limite = 50): Promise<Medicion[]> =>
    db.getAllAsync<Medicion>(
      'SELECT * FROM mediciones WHERE usuario_id = ? ORDER BY fecha DESC LIMIT ?',
      [usuarioId, limite],
    );

  const obtenerUltima = (usuarioId: number): Promise<Medicion | null> =>
    db.getFirstAsync<Medicion>(
      'SELECT * FROM mediciones WHERE usuario_id = ? ORDER BY fecha DESC LIMIT 1',
      [usuarioId],
    );

  const guardar = async (m: NuevaMedicion): Promise<number> => {
    const r = await db.runAsync(
      `INSERT INTO mediciones
       (usuario_id, fecha, peso_kg, impedancia_ohm, bmi, grasa_pct, masa_muscular_kg,
        agua_pct, masa_osea_kg, masa_magra_kg, grasa_visceral, bmr_kcal, tdee_kcal,
        proteina_pct, cintura_cm, cadera_cm, notas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        m.usuario_id, m.fecha, m.peso_kg, m.impedancia_ohm,
        m.bmi, m.grasa_pct, m.masa_muscular_kg,
        m.agua_pct, m.masa_osea_kg, m.masa_magra_kg,
        m.grasa_visceral, m.bmr_kcal, m.tdee_kcal,
        m.proteina_pct, m.cintura_cm, m.cadera_cm, m.notas,
      ],
    );
    return r.lastInsertRowId;
  };

  const eliminar = (id: number): Promise<void> =>
    db.runAsync('DELETE FROM mediciones WHERE id = ?', [id]).then(() => undefined);

  return { obtenerPorUsuario, obtenerUltima, guardar, eliminar };
}
