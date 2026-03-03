import * as SQLite from "expo-sqlite";

let db = null;

export async function getDatabase() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("habitflow.db");
  await initializeDatabase(db);
  return db;}

export async function initializeDatabase(database) {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'star',
      color TEXT NOT NULL DEFAULT '#E53935',
      frequency TEXT NOT NULL DEFAULT 'daily',
      frequency_days TEXT DEFAULT NULL,
      frequency_interval INTEGER DEFAULT 1,
      reminder_time TEXT DEFAULT NULL,
      notes TEXT DEFAULT '',
      category TEXT DEFAULT 'general',
      created_at INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS habit_completions (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      completed_date TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      notes TEXT DEFAULT '',
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
      UNIQUE(habit_id, completed_date)
    );

    CREATE TABLE IF NOT EXISTS challenges (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      icon TEXT NOT NULL DEFAULT 'trophy',
      color TEXT NOT NULL DEFAULT '#E53935',
      duration_days INTEGER NOT NULL DEFAULT 30,
      is_builtin INTEGER NOT NULL DEFAULT 0,
      daily_tips TEXT DEFAULT '[]',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS challenge_enrollments (
      id TEXT PRIMARY KEY,
      challenge_id TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      enrolled_at INTEGER NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at INTEGER DEFAULT NULL,
      FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS challenge_completions (
      id TEXT PRIMARY KEY,
      enrollment_id TEXT NOT NULL,
      day_number INTEGER NOT NULL,
      completed_date TEXT NOT NULL,
      completed_at INTEGER NOT NULL,
      FOREIGN KEY (enrollment_id) REFERENCES challenge_enrollments(id) ON DELETE CASCADE,
      UNIQUE(enrollment_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );`);

  await seedBuiltinChallenges(database);}

export function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

// ─── HABITS ──────────────────────────────────
export async function getAllHabits() {
  const database = await getDatabase();
  return database.getAllAsync(
    "SELECT * FROM habits WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC");}

export async function createHabit(habit) {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  const now = Date.now();
  
  await database.runAsync(
    `INSERT INTO habits (id, name, icon, color, frequency, frequency_days, frequency_interval, reminder_time, notes, category, created_at, is_active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      habit.name,
      habit.icon,
      habit.color,
      habit.frequency,
      habit.frequency_days,
      habit.frequency_interval,
      habit.reminder_time,
      habit.notes,
      habit.category,
      now,
      now,
    ]
  );
  return id;
}

export async function toggleHabitCompletion(habitId, date) {
  const database = await getDatabase();
  const existing = await database.getFirstAsync(
    "SELECT * FROM habit_completions WHERE habit_id = ? AND completed_date = ?",
    [habitId, date]);

  if (existing) {
    await database.runAsync(
      "DELETE FROM habit_completions WHERE habit_id = ? AND completed_date = ?",
      [habitId, date]);
    return false;
  } else {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
    await database.runAsync(
      "INSERT INTO habit_completions (id, habit_id, completed_date, completed_at, notes) VALUES (?, ?, ?, ?, '')",
      [id, habitId, date, Date.now()]
    );
    return true;
  }
}

export async function getHabitStreak(habitId) {
  const database = await getDatabase();
  const completions = await database.getAllAsync(
    "SELECT completed_date FROM habit_completions WHERE habit_id = ? ORDER BY completed_date DESC",
    [habitId]);

  if (completions.length === 0) return 0;

  let streak = 0;
  let checkDate = new Date(getTodayString());

  for (const completion of completions) {
    const completionStr = completion.completed_date;
    const checkStr = checkDate.toISOString().split("T")[0];

    if (completionStr === checkStr) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }}
  return streak;}

// ─── SETTINGS ──────────────────────────────────

export async function getSetting(key) {
  const database = await getDatabase();
  const result = await database.getFirstAsync(
    "SELECT value FROM app_settings WHERE key = ?",
    [key]);
  return result ? result.value : null;}

export async function setSetting(key, value) {
  const database = await getDatabase();
  await database.runAsync(
    "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
    [key, value]);}

// ─── CHALLENGES (Built-in Seed) ────────────────────

async function seedBuiltinChallenges(database) {
  const existing = await database.getFirstAsync(
    "SELECT COUNT(*) as count FROM challenges WHERE is_builtin = 1");
  if (existing && existing.count > 0) return;

  const challenges = [
    {
      id: "builtin_fitness_30",
      title: "30-Day Fitness Boost",
      description: "Build a consistent exercise habit with daily workouts.",
      category: "fitness",
      icon: "fitness",
      color: "#E53935",
      daily_tips: JSON.stringify(["Start warm", "Focus on form", "Keep going"]),
    },];

  for (const challenge of challenges) {
    await database.runAsync(
      `INSERT OR IGNORE INTO challenges (id, title, description, category, icon, color, duration_days, is_builtin, daily_tips, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 30, 1, ?, ?)`,
      [challenge.id, challenge.title, challenge.description, challenge.category, challenge.icon, challenge.color, challenge.daily_tips, Date.now()]
    );}
}