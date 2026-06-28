import { type SQLiteDatabase } from 'expo-sqlite';

export async function initDB(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      fecha_nacimiento TEXT NOT NULL,
      genero TEXT NOT NULL CHECK(genero IN ('M', 'F')),
      altura_cm REAL NOT NULL,
      nivel_actividad TEXT NOT NULL DEFAULT 'MODERADO',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS configuracion (
      clave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mediciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
      fecha TEXT NOT NULL,
      peso_kg REAL NOT NULL,
      impedancia_ohm REAL,
      bmi REAL,
      grasa_pct REAL,
      masa_muscular_kg REAL,
      agua_pct REAL,
      masa_osea_kg REAL,
      masa_magra_kg REAL,
      grasa_visceral REAL,
      bmr_kcal REAL,
      tdee_kcal REAL,
      proteina_pct REAL,
      cintura_cm REAL,
      cadera_cm REAL,
      notas TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Migrations for existing databases
  try {
    await db.execAsync('ALTER TABLE mediciones ADD COLUMN proteina_pct REAL');
  } catch {
    // Column already exists
  }
}
