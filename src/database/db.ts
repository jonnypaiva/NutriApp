import * as SQLite from 'expo-sqlite';

export const initDB = async (db: SQLite.SQLiteDatabase) => {
  try {
    // Create tables
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS user (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        weight REAL,
        objective TEXT,
        calorie_goal INTEGER
      );

      CREATE TABLE IF NOT EXISTS meal (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        day_of_week INTEGER NOT NULL, -- 0 (Sun) to 6 (Sat)
        type TEXT NOT NULL,           -- e.g., "Café da manhã", "Almoço"
        time TEXT NOT NULL,           -- e.g., "08:00"
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS meal_food (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        meal_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,           -- e.g., "g", "ml", "unidade"
        FOREIGN KEY (meal_id) REFERENCES meal (id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS consumption_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,           -- YYYY-MM-DD
        meal_id INTEGER NOT NULL,
        consumed_time TEXT,           -- actual time consumed e.g., "08:15"
        status TEXT NOT NULL,         -- "completed", "skipped"
        FOREIGN KEY (meal_id) REFERENCES meal (id) ON DELETE CASCADE
      );

      CREATE UNIQUE INDEX IF NOT EXISTS unique_consumption 
      ON consumption_log(date, meal_id);
    `);
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};
