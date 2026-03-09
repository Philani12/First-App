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

    CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      due_date TEXT DEFAULT NULL,
      priority INTEGER NOT NULL DEFAULT 1,
      category TEXT DEFAULT 'daily',
      habit_id TEXT DEFAULT NULL,
      completed_at INTEGER DEFAULT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      target_value REAL NOT NULL DEFAULT 100,
      current_value REAL NOT NULL DEFAULT 0,
      unit TEXT DEFAULT '',
      due_date TEXT DEFAULT NULL,
      category TEXT DEFAULT 'personal',
      color TEXT NOT NULL DEFAULT '#E53935',
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY,
      duration_minutes INTEGER NOT NULL DEFAULT 25,
      break_duration_minutes INTEGER NOT NULL DEFAULT 5,
      session_type TEXT NOT NULL DEFAULT 'work',
      started_at INTEGER DEFAULT NULL,
      completed_at INTEGER DEFAULT NULL,
      is_completed INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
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

export async function updateHabit(id, updates = {}) {
  const database = await getDatabase();
  if (!id || !updates || typeof updates !== "object") return;

  const allowedFields = [
    "name",
    "icon",
    "color",
    "frequency",
    "frequency_days",
    "frequency_interval",
    "reminder_time",
    "notes",
    "category",
    "sort_order",
    "is_active",
  ];

  const entries = Object.entries(updates).filter(
    ([key, value]) => allowedFields.includes(key) && value !== undefined
  );

  if (entries.length === 0) return;

  const setSql = entries.map(([key]) => `${key} = ?`).join(", ");
  const values = entries.map(([, value]) => value);
  await database.runAsync(`UPDATE habits SET ${setSql} WHERE id = ?`, [...values, id]);
}

export async function deleteHabit(id) {
  const database = await getDatabase();
  if (!id) return;
  // Soft delete to preserve completion history for stats.
  await database.runAsync("UPDATE habits SET is_active = 0 WHERE id = ?", [id]);
}

export async function getCompletionsForDate(date) {
  const database = await getDatabase();
  if (!date) return [];
  return database.getAllAsync(
    "SELECT * FROM habit_completions WHERE completed_date = ?",
    [date]
  );
}

export async function toggleHabitCompletion(habitId, date) {
  const database = await getDatabase();
  if (!habitId || !date) return false;

  const habit = await database.getFirstAsync(
    "SELECT id FROM habits WHERE id = ? AND is_active = 1",
    [habitId]
  );
  if (!habit?.id) return false;

  const existing = await database.getFirstAsync(
    "SELECT * FROM habit_completions WHERE habit_id = ? AND completed_date = ?",
    [habitId, date]
  );

  if (existing) {
    await database.runAsync(
      "DELETE FROM habit_completions WHERE habit_id = ? AND completed_date = ?",
      [habitId, date]
    );
    return false;
  }

  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  await database.runAsync(
    "INSERT INTO habit_completions (id, habit_id, completed_date, completed_at, notes) VALUES (?, ?, ?, ?, '')",
    [id, habitId, date, Date.now()]
  );
  return true;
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

export async function getWeeklyCompletions() {
  const database = await getDatabase();
  const today = new Date(getTodayString());
  const start = new Date(today);
  start.setDate(today.getDate() - 6);

  const startStr = start.toISOString().split("T")[0];
  const todayStr = today.toISOString().split("T")[0];

  const rows = await database.getAllAsync(
    `SELECT completed_date AS date, COUNT(*) AS count
     FROM habit_completions
     WHERE completed_date BETWEEN ? AND ?
     GROUP BY completed_date`,
    [startStr, todayStr]
  );

  const byDate = new Map(rows.map((r) => [r.date, Number(r.count) || 0]));
  const series = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().split("T")[0];
    series.push({ date: key, count: byDate.get(key) ?? 0 });
  }
  return series;
}

export async function getMonthlyCompletions() {
  const database = await getDatabase();
  const today = new Date(getTodayString());
  const start = new Date(today);
  start.setDate(today.getDate() - 29);

  const startStr = start.toISOString().split("T")[0];
  const todayStr = today.toISOString().split("T")[0];

  const rows = await database.getAllAsync(
    `SELECT completed_date AS date, COUNT(*) AS count
     FROM habit_completions
     WHERE completed_date BETWEEN ? AND ?
     GROUP BY completed_date`,
    [startStr, todayStr]
  );

  const byDate = new Map(rows.map((r) => [r.date, Number(r.count) || 0]));
  const series = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().split("T")[0];
    series.push({ date: key, count: byDate.get(key) ?? 0 });
  }
  return series;
}

// ─── TODOS ───────────────────────────────────

export async function getAllTodos() {
  const database = await getDatabase();
  return database.getAllAsync(
    "SELECT * FROM todos ORDER BY is_completed ASC, created_at DESC"
  );
}

export async function createTodo(todo) {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  const now = Date.now();
  await database.runAsync(
    `INSERT INTO todos
      (id, title, is_completed, due_date, priority, category, habit_id, completed_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      todo?.title ?? "",
      Number(todo?.is_completed) ? 1 : 0,
      todo?.due_date ?? null,
      Number(todo?.priority) || 1,
      todo?.category ?? "daily",
      todo?.habit_id ?? null,
      todo?.completed_at ?? null,
      now,
    ]
  );
  return id;
}

export async function toggleTodo(id) {
  const database = await getDatabase();
  if (!id) return false;
  const row = await database.getFirstAsync(
    "SELECT is_completed FROM todos WHERE id = ?",
    [id]
  );
  if (!row) return false;
  const next = row.is_completed ? 0 : 1;
  await database.runAsync(
    "UPDATE todos SET is_completed = ?, completed_at = ? WHERE id = ?",
    [next, next ? Date.now() : null, id]
  );
  return !!next;
}

export async function deleteTodo(id) {
  const database = await getDatabase();
  if (!id) return;
  await database.runAsync("DELETE FROM todos WHERE id = ?", [id]);
}

// ─── GOALS ───────────────────────────────────

export async function getAllGoals() {
  const database = await getDatabase();
  return database.getAllAsync(
    "SELECT * FROM goals ORDER BY is_completed ASC, created_at DESC"
  );
}

export async function createGoal(goal) {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  const now = Date.now();
  await database.runAsync(
    `INSERT INTO goals
      (id, title, description, target_value, current_value, unit, due_date, category, color, is_completed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      goal?.title ?? "",
      goal?.description ?? "",
      Number(goal?.target_value) || 100,
      Number(goal?.current_value) || 0,
      goal?.unit ?? "",
      goal?.due_date ?? null,
      goal?.category ?? "personal",
      goal?.color ?? "#E53935",
      Number(goal?.is_completed) ? 1 : 0,
      now,
      now,
    ]
  );
  return id;
}

export async function updateGoalProgress(id, value) {
  const database = await getDatabase();
  if (!id) return;
  const row = await database.getFirstAsync(
    "SELECT target_value FROM goals WHERE id = ?",
    [id]
  );
  if (!row) return;
  const target = Number(row.target_value) || 0;
  const current = Number(value) || 0;
  const isCompleted = target > 0 && current >= target ? 1 : 0;
  await database.runAsync(
    "UPDATE goals SET current_value = ?, is_completed = ?, updated_at = ? WHERE id = ?",
    [current, isCompleted, Date.now(), id]
  );
}

export async function deleteGoal(id) {
  const database = await getDatabase();
  if (!id) return;
  await database.runAsync("DELETE FROM goals WHERE id = ?", [id]);
}

// ─── FOCUS ───────────────────────────────────

export async function saveFocusSession(session) {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  const now = Date.now();
  await database.runAsync(
    `INSERT INTO focus_sessions
      (id, duration_minutes, break_duration_minutes, session_type, started_at, completed_at, is_completed, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      Number(session?.duration_minutes) || 25,
      Number(session?.break_duration_minutes) || 5,
      session?.session_type ?? "work",
      session?.started_at ?? now,
      session?.completed_at ?? now,
      Number(session?.is_completed) ? 1 : 0,
      now,
    ]
  );
  return id;
}

export async function getFocusStats() {
  const database = await getDatabase();
  const total = await database.getFirstAsync(
    `SELECT
       COALESCE(COUNT(*), 0) AS total_sessions,
       COALESCE(SUM(duration_minutes), 0) AS total_minutes
     FROM focus_sessions
     WHERE is_completed = 1`
  );
  const startOfDay = new Date(getTodayString() + "T00:00:00").getTime();
  const today = await database.getFirstAsync(
    `SELECT COALESCE(COUNT(*), 0) AS today_sessions
     FROM focus_sessions
     WHERE is_completed = 1 AND completed_at >= ?`,
    [startOfDay]
  );
  return {
    total_sessions: Number(total?.total_sessions) || 0,
    total_minutes: Number(total?.total_minutes) || 0,
    today_sessions: Number(today?.today_sessions) || 0,
  };
}

// ─── CHALLENGES ─────────────────────────────

export async function getAllChallenges() {
  const database = await getDatabase();
  return database.getAllAsync(
    "SELECT * FROM challenges ORDER BY is_builtin DESC, created_at ASC"
  );
}

export async function getChallengeEnrollments() {
  const database = await getDatabase();
  return database.getAllAsync(
    `SELECT e.*, COALESCE(COUNT(c.id), 0) AS daysCompleted
     FROM challenge_enrollments e
     LEFT JOIN challenge_completions c ON c.enrollment_id = e.id
     WHERE e.is_completed = 0
     GROUP BY e.id
     ORDER BY e.enrolled_at DESC`
  );
}

export async function enrollInChallenge(challengeId) {
  const database = await getDatabase();
  if (!challengeId) return null;

  const existing = await database.getFirstAsync(
    "SELECT id FROM challenge_enrollments WHERE challenge_id = ? AND is_completed = 0",
    [challengeId]
  );
  if (existing?.id) return existing.id;

  const challenge = await database.getFirstAsync(
    "SELECT duration_days FROM challenges WHERE id = ?",
    [challengeId]
  );
  if (!challenge) return null;

  const durationDays = Number(challenge.duration_days) || 30;
  const start = new Date(getTodayString());
  const end = new Date(start);
  end.setDate(end.getDate() + Math.max(durationDays - 1, 0));

  const enrollmentId = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  await database.runAsync(
    `INSERT INTO challenge_enrollments
      (id, challenge_id, start_date, end_date, enrolled_at, is_completed, completed_at)
     VALUES (?, ?, ?, ?, ?, 0, NULL)`,
    [
      enrollmentId,
      challengeId,
      start.toISOString().split("T")[0],
      end.toISOString().split("T")[0],
      Date.now(),
    ]
  );
  return enrollmentId;
}

export async function getChallengeCompletions(enrollmentId) {
  const database = await getDatabase();
  if (!enrollmentId) return [];
  return database.getAllAsync(
    "SELECT * FROM challenge_completions WHERE enrollment_id = ? ORDER BY day_number ASC",
    [enrollmentId]
  );
}

export async function toggleChallengeDay(enrollmentId, dayNumber) {
  const database = await getDatabase();
  if (!enrollmentId || !Number.isFinite(Number(dayNumber))) return false;

  const parsedDay = Math.max(1, Math.floor(Number(dayNumber)));
  const existing = await database.getFirstAsync(
    "SELECT id FROM challenge_completions WHERE enrollment_id = ? AND day_number = ?",
    [enrollmentId, parsedDay]
  );

  if (existing?.id) {
    await database.runAsync("DELETE FROM challenge_completions WHERE id = ?", [existing.id]);
    return false;
  }

  const enrollment = await database.getFirstAsync(
    "SELECT start_date FROM challenge_enrollments WHERE id = ?",
    [enrollmentId]
  );

  const completionDate = (() => {
    const startStr = enrollment?.start_date;
    if (!startStr) return getTodayString();
    const start = new Date(`${startStr}T00:00:00`);
    if (Number.isNaN(start.getTime())) return getTodayString();
    start.setDate(start.getDate() + (parsedDay - 1));
    return start.toISOString().split("T")[0];
  })();

  const id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
  await database.runAsync(
    `INSERT INTO challenge_completions
      (id, enrollment_id, day_number, completed_date, completed_at)
     VALUES (?, ?, ?, ?, ?)`,
    [id, enrollmentId, parsedDay, completionDate, Date.now()]
  );
  return true;
}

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
