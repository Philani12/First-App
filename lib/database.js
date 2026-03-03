import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("habitflow.db");
  await initializeDatabase(db);
  return db;
}

export async function initializeDatabase(
  database: SQLite.SQLiteDatabase
): Promise<void> {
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
      priority INTEGER DEFAULT 1,
      category TEXT DEFAULT 'daily',
      habit_id TEXT DEFAULT NULL,
      created_at INTEGER NOT NULL,
      completed_at INTEGER DEFAULT NULL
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
      color TEXT DEFAULT '#E53935',
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY,
      duration_minutes INTEGER NOT NULL,
      break_duration_minutes INTEGER NOT NULL DEFAULT 5,
      session_type TEXT NOT NULL DEFAULT 'work',
      started_at INTEGER NOT NULL,
      completed_at INTEGER DEFAULT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  await seedBuiltinChallenges(database);
  await seedPresetHabits(database);
}

async function seedBuiltinChallenges(
  database: SQLite.SQLiteDatabase
): Promise<void> {
  const existing = await database.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM challenges WHERE is_builtin = 1"
  );
  if (existing && existing.count > 0) return;

  const challenges = [
    {
      id: "builtin_fitness_30",
      title: "30-Day Fitness Boost",
      description:
        "Build a consistent exercise habit with daily workouts that progress from beginner to advanced.",
      category: "fitness",
      icon: "fitness",
      color: "#E53935",
      daily_tips: JSON.stringify([
        "Start with a 10-minute warm-up before any workout",
        "Focus on form over speed today",
        "Try 20 squats and 15 push-ups",
        "Take a brisk 20-minute walk",
        "Rest and stretch today — recovery matters",
        "Try 3 sets of 10 jumping jacks",
        "End of week 1! You're building momentum",
        "Add 5 more reps to yesterday's exercise",
        "Focus on your core with planks today",
        "Try a new exercise you've never done before",
        "You're one third done! Keep going",
        "Partner up with someone for accountability",
        "Increase workout duration by 5 minutes",
        "Active rest: yoga or light stretching",
        "Halfway there! Take a proud moment",
        "Push through resistance — it builds character",
        "Your body is adapting and growing stronger",
        "Try interval training for 20 minutes",
        "Fuel your workout with good nutrition today",
        "Challenge a friend to beat your record",
        "You're in the final stretch now!",
        "Explore a new physical activity today",
        "Focus on breathing technique in your workout",
        "Two more weeks — you've got this",
        "Notice the improvements from day 1",
        "Increase intensity to your personal max",
        "Rest and reflect on your journey",
        "Three days left — make them count",
        "Push for your personal best today",
        "Day 30! You've transformed your fitness habit!",
      ]),
    },
    {
      id: "builtin_hydration_30",
      title: "Hydration Challenge",
      description:
        "Develop the habit of drinking 8 glasses of water daily for better energy and health.",
      category: "health",
      icon: "water",
      color: "#1E88E5",
      daily_tips: JSON.stringify([
        "Start the day with a full glass of water",
        "Carry a reusable water bottle everywhere",
        "Drink a glass before every meal",
        "Set phone reminders every 2 hours",
        "Add lemon or cucumber for flavor variety",
        "Track your intake with a tally today",
        "One week complete — great hydration habit!",
        "Drink a glass as soon as you wake up",
        "Replace one sugary drink with water",
        "Notice how your skin feels more hydrated",
        "Drink water before and after exercise",
        "Herbal tea counts toward your daily goal",
        "Two weeks in — keep the momentum!",
        "Stay hydrated in hot or cold weather",
        "Notice improved energy levels today",
        "Eat water-rich foods like cucumber and melon",
        "Halfway through — you're a hydration pro!",
        "Challenge yourself to reach goal by noon",
        "Notice better concentration with good hydration",
        "Share your hydration success with friends",
        "Drink water while cooking or preparing meals",
        "Adjust intake for your activity level today",
        "Track total ounces consumed this week",
        "Final week — nearly a lifelong habit!",
        "Celebrate your consistent hydration streak",
        "Notice how natural this habit has become",
        "Three days to go — you're almost there!",
        "Drink mindfully, appreciating each sip",
        "Tomorrow is the last day — incredible!",
        "Day 30! Hydration is now your superpower!",
      ]),
    },
    {
      id: "builtin_reading_30",
      title: "30-Day Reading Journey",
      description:
        "Read at least 20 minutes every day and transform into a consistent reader.",
      category: "learning",
      icon: "book",
      color: "#8E24AA",
      daily_tips: JSON.stringify([
        "Choose a book that excites you today",
        "Find your ideal reading spot and time",
        "Put your phone away during reading time",
        "Take notes on key ideas as you read",
        "Read during your commute or lunch break",
        "Share what you're reading with someone",
        "One week in — you're building a reader's mind!",
        "Try reading a different genre today",
        "Highlight or underline meaningful passages",
        "Discuss what you've read with a friend",
        "Extend your reading time by 5 minutes",
        "Notice how reading calms your mind",
        "Two weeks done — your focus is strengthening!",
        "Recommend your book to someone today",
        "Try reading aloud for a different experience",
        "Write a brief summary of today's chapter",
        "Halfway through — reading is becoming natural!",
        "Explore a topic you know nothing about",
        "Re-read your favorite passage from the week",
        "Set a reading goal for the next book",
        "Notice how much you've learned this month",
        "Connect ideas from different books you've read",
        "Try an audiobook for variety today",
        "Final week — you're almost a dedicated reader!",
        "Share your reading list with others",
        "Identify the most impactful idea you've read",
        "Three more days — incredible consistency!",
        "Read something inspiring before sleep tonight",
        "Almost there — one more session tomorrow!",
        "Day 30! You're officially a reader — congratulations!",
      ]),
    },
    {
      id: "builtin_meditation_30",
      title: "Mindfulness Meditation",
      description:
        "Build a daily meditation practice starting from 5 minutes and growing to 20.",
      category: "mind",
      icon: "brain",
      color: "#5E35B1",
      daily_tips: JSON.stringify([
        "Start with 5 minutes of simple breathing",
        "Find a quiet, comfortable spot to meditate",
        "Focus only on your breath for 5 minutes",
        "Try a body scan meditation today",
        "Let thoughts pass like clouds — don't chase them",
        "Increase to 8 minutes today",
        "One week — your mind is getting clearer!",
        "Try a gratitude meditation",
        "Meditate before checking your phone",
        "Notice emotions without judgment today",
        "Increase to 10 minutes",
        "Try a loving-kindness meditation",
        "Two weeks in — you're finding inner stillness!",
        "Meditate in nature if possible today",
        "Focus on sounds around you for 10 minutes",
        "Try walking meditation",
        "Halfway! Your stress levels are decreasing",
        "Increase to 15 minutes today",
        "Practice mindful eating as meditation",
        "Notice how meditation affects your mood",
        "Try a visualization meditation",
        "Increase to 18 minutes today",
        "Meditate with soft music or silence",
        "Final week — mindfulness is your new normal!",
        "Increase to 20 minutes today",
        "Teach someone else a basic breathing technique",
        "Three more days of dedicated practice!",
        "Meditate on your growth this month",
        "One more day — you've transformed your mind!",
        "Day 30! You've built a powerful mindfulness practice!",
      ]),
    },
    {
      id: "builtin_sleep_30",
      title: "Better Sleep in 30 Days",
      description:
        "Establish a consistent sleep schedule and bedtime routine for restorative rest.",
      category: "sleep",
      icon: "moon",
      color: "#1565C0",
      daily_tips: JSON.stringify([
        "Set a consistent bedtime for this month",
        "Avoid screens 1 hour before bed",
        "Create a calming bedtime routine",
        "Keep your room cool and dark",
        "Avoid caffeine after 2 PM today",
        "Try deep breathing before sleep",
        "One week — your body clock is resetting!",
        "Write in a journal before bed tonight",
        "Take a warm bath or shower before sleep",
        "Practice gentle stretching before bed",
        "Notice your energy levels improving",
        "Keep a consistent wake time even on weekends",
        "Two weeks in — sleep quality improving!",
        "Create a worry list before bed to clear your mind",
        "Make your bedroom a sleep-only sanctuary",
        "Try a sleep meditation tonight",
        "Halfway — your body is finding its rhythm!",
        "Reflect on dreams you remember today",
        "Adjust room temperature for optimal sleep",
        "Track your sleep quality this week",
        "Try a sleep supplement like magnesium if needed",
        "Notice how consistent sleep improves your mood",
        "Share your sleep improvement with someone",
        "Final week — sleep is now a priority!",
        "Write about your ideal morning routine",
        "Notice reduced fatigue and increased focus",
        "Three days to go — incredible dedication!",
        "Prepare everything the night before for tomorrow",
        "Almost there — one more night!",
        "Day 30! You've unlocked the power of great sleep!",
      ]),
    },
    {
      id: "builtin_gratitude_30",
      title: "Gratitude Practice",
      description:
        "Write three things you are grateful for every day for a more positive mindset.",
      category: "mind",
      icon: "heart",
      color: "#D81B60",
      daily_tips: JSON.stringify([
        "Write 3 things you're grateful for right now",
        "Be specific — not 'family' but 'Mom's laugh'",
        "Find gratitude in a difficult moment today",
        "Tell someone what you appreciate about them",
        "Write about a challenge that made you stronger",
        "Be grateful for your body and what it can do",
        "One week — your perspective is shifting!",
        "Write about a beautiful thing you saw today",
        "Express gratitude for something you often take for granted",
        "Share a gratitude note with a friend or family member",
        "Be thankful for a lesson failure taught you",
        "Find three unexpected things to be grateful for",
        "Two weeks — gratitude is becoming second nature!",
        "Write about a mentor who shaped who you are",
        "Be grateful for a comfortable and safe space",
        "Notice how gratitude shifts your morning mood",
        "Halfway — your happiness baseline is rising!",
        "Be thankful for your unique talents and gifts",
        "Write about a book or idea that changed your life",
        "Find gratitude in the smallest detail of today",
        "Be grateful for every step of your journey",
        "Write a thank-you message to your past self",
        "Express gratitude for technology that connects you",
        "Final week — gratitude is a lifelong superpower!",
        "Write about a friendship that brings you joy",
        "Be grateful for today exactly as it is",
        "Three more days of cultivating abundance!",
        "Write about your favorite memory from this month",
        "Be grateful for every breath and heartbeat",
        "Day 30! You've rewired your brain for joy!",
      ]),
    },
    {
      id: "builtin_nosugar_30",
      title: "Sugar-Free Challenge",
      description:
        "Cut out added sugars for 30 days and reset your taste buds and energy levels.",
      category: "nutrition",
      icon: "leaf",
      color: "#43A047",
      daily_tips: JSON.stringify([
        "Read food labels for hidden sugar today",
        "Replace sugary snacks with fruit",
        "Make a list of sugar-free alternatives you enjoy",
        "Drink herbal tea instead of sweet beverages",
        "Notice how your cravings feel — they will pass",
        "Prepare sugar-free meals in advance this week",
        "One week! Your taste buds are recalibrating!",
        "Add cinnamon for natural sweetness",
        "Notice reduced afternoon energy crashes",
        "Try dates or dried fruit as a treat",
        "Cook a completely sugar-free meal from scratch",
        "Notice your skin may be clearing up",
        "Two weeks — cravings are becoming manageable!",
        "Enjoy naturally sweet vegetables like sweet potato",
        "Notice improved mood and stable energy",
        "Explore sugar-free recipes online today",
        "Halfway — your relationship with sugar is changing!",
        "Share a sugar-free recipe with a friend",
        "Notice your reduced dependency on sweets",
        "Try making a sugar-free dessert today",
        "Your taste buds can now detect natural sweetness",
        "Notice improved sleep linked to less sugar",
        "Final week — you've broken the sugar addiction!",
        "Share your success story with others",
        "Notice how much better you feel overall",
        "Try one advanced sugar-free recipe today",
        "Three days left — incredible willpower!",
        "Reflect on what you've gained without sugar",
        "Tomorrow is the final day — amazing job!",
        "Day 30! You've transformed your nutrition habits!",
      ]),
    },
    {
      id: "builtin_walking_30",
      title: "10,000 Steps Daily",
      description:
        "Walk 10,000 steps every day for 30 days to boost your energy and cardiovascular health.",
      category: "fitness",
      icon: "walk",
      color: "#FB8C00",
      daily_tips: JSON.stringify([
        "Take the stairs instead of the elevator today",
        "Park further away to add extra steps",
        "Walk during phone calls instead of sitting",
        "Plan a dedicated 30-minute walk today",
        "Invite a friend or colleague for a walking meeting",
        "Explore a new neighborhood on your walk",
        "One week! Your stamina is already improving!",
        "Walk to a nearby errand instead of driving",
        "Try a nature trail or park today",
        "Walk briskly to raise your heart rate",
        "Notice how walking clears your mind",
        "Challenge yourself to walk before breakfast",
        "Two weeks — walking feels effortless now!",
        "Listen to a podcast or audiobook while walking",
        "Take a longer route home today",
        "Walk during your lunch break today",
        "Halfway! You've covered incredible distance!",
        "Try interval walking — slow then fast",
        "Notice the health benefits accumulating",
        "Walk with a different person each day this week",
        "Explore a new area you've never walked through",
        "Challenge yourself to hit 12,000 steps today",
        "Reflect on how walking has changed your mood",
        "Final week — walking is your new superpower!",
        "Plan a scenic walk you've been wanting to do",
        "Notice your improved posture and energy",
        "Three days left — you're an incredible walker!",
        "Take a victory walk and appreciate your progress",
        "Last day tomorrow — one more great walk!",
        "Day 30! 10,000 steps is now your baseline!",
      ]),
    },
    {
      id: "builtin_journaling_30",
      title: "Daily Journaling",
      description:
        "Write in your journal every day to process emotions and boost self-awareness.",
      category: "mind",
      icon: "edit",
      color: "#00897B",
      daily_tips: JSON.stringify([
        "Write about how you feel right now — uncensored",
        "Describe your perfect day in detail",
        "Write about your biggest fear and how to face it",
        "List your top 5 values in life",
        "Write about a relationship that matters to you",
        "Describe a moment when you felt truly proud",
        "One week — your self-awareness is growing!",
        "Write about what you want to change in your life",
        "Describe your ideal version of yourself",
        "Write about a mistake and what you learned",
        "List your strengths and how to use them more",
        "Write a letter to your future self",
        "Two weeks — journaling is your therapy!",
        "Describe a moment that changed who you are",
        "Write about your long-term dreams and ambitions",
        "Reflect on a challenge you overcame",
        "Halfway — you're gaining remarkable clarity!",
        "Write about someone who inspires you",
        "Describe your perfect morning routine",
        "Write about a belief you've recently changed",
        "List the habits that serve you and those that don't",
        "Write about what you need more of in your life",
        "Describe a conversation you wish you could have",
        "Final week — journaling has become your anchor!",
        "Write a love letter to yourself",
        "Reflect on the person you were 30 days ago",
        "Three days left — almost a journaling master!",
        "Write about the most important thing you've learned",
        "Describe how your life has changed this month",
        "Day 30! You've built a powerful reflective practice!",
      ]),
    },
    {
      id: "builtin_noscreen_30",
      title: "Digital Detox",
      description:
        "Reduce screen time by 1 hour each day and reclaim your time and attention.",
      category: "productivity",
      icon: "phone-off",
      color: "#546E7A",
      daily_tips: JSON.stringify([
        "Turn off all non-essential notifications today",
        "Don't check your phone for the first 30 minutes of the day",
        "Delete one social media app for today",
        "Replace 1 hour of scrolling with a real-world activity",
        "Set app time limits on your most-used apps",
        "Have a phone-free dinner tonight",
        "One week — your attention span is recovering!",
        "Try a screen-free morning routine",
        "Read a physical book instead of your screen",
        "Take a walk without your phone",
        "Notice how much more time you have",
        "Connect with someone face-to-face instead of online",
        "Two weeks — you're reclaiming your time!",
        "Set 3 dedicated email checking times — no more",
        "Leave your phone in another room during meals",
        "Replace screen time with a creative hobby",
        "Halfway — your focus and sleep are improving!",
        "Try a full day with social media off",
        "Notice how screen reduction affects your mood",
        "Have a technology-free evening tonight",
        "Track your screen time — celebrate the reduction",
        "Share your digital detox journey with others",
        "Try replacing news scrolling with a podcast walk",
        "Final week — digital mindfulness is your new norm!",
        "Notice improved presence and relationships",
        "Reflect on what you did with your reclaimed time",
        "Three more days — you've changed your relationship with tech!",
        "Plan how you'll maintain this habit after day 30",
        "Last day tomorrow — you've done something remarkable!",
        "Day 30! You've taken control of your digital life!",
      ]),
    },
  ];

  for (const challenge of challenges) {
    await database.runAsync(
      `INSERT OR IGNORE INTO challenges 
        (id, title, description, category, icon, color, duration_days, is_builtin, daily_tips, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 30, 1, ?, ?)`,
      [
        challenge.id,
        challenge.title,
        challenge.description,
        challenge.category,
        challenge.icon,
        challenge.color,
        challenge.daily_tips,
        Date.now(),
      ]
    );
  }
}

async function seedPresetHabits(
  database: SQLite.SQLiteDatabase
): Promise<void> {
  const key = "presets_seeded";
  const existing = await database.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = ?",
    [key]
  );
  if (existing) return;

  await database.runAsync(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)",
    [key, "1"]
  );
}

// ─── Habits ──────────────────────────────────────────────────────────────────

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  frequency: "daily" | "weekly" | "interval";
  frequency_days: string | null;
  frequency_interval: number;
  reminder_time: string | null;
  notes: string;
  category: string;
  created_at: number;
  is_active: number;
  sort_order: number;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  completed_date: string;
  completed_at: number;
  notes: string;
}

export async function getAllHabits(): Promise<Habit[]> {
  const database = await getDatabase();
  return database.getAllAsync<Habit>(
    "SELECT * FROM habits WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC"
  );
}

export async function createHabit(
  habit: Omit<Habit, "id" | "created_at" | "is_active" | "sort_order">
): Promise<Habit> {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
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
  const created = await database.getFirstAsync<Habit>(
    "SELECT * FROM habits WHERE id = ?",
    [id]
  );
  return created!;
}

export async function updateHabit(
  id: string,
  habit: Partial<Habit>
): Promise<void> {
  const database = await getDatabase();
  const fields = Object.keys(habit)
    .filter((k) => k !== "id")
    .map((k) => `${k} = ?`)
    .join(", ");
  const values = Object.keys(habit)
    .filter((k) => k !== "id")
    .map((k) => (habit as Record<string, unknown>)[k] as string | number | null);
  await database.runAsync(`UPDATE habits SET ${fields} WHERE id = ?`, [
    ...values,
    id,
  ]);
}

export async function deleteHabit(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("UPDATE habits SET is_active = 0 WHERE id = ?", [
    id,
  ]);
}

export async function toggleHabitCompletion(
  habitId: string,
  date: string
): Promise<boolean> {
  const database = await getDatabase();
  const existing = await database.getFirstAsync<HabitCompletion>(
    "SELECT * FROM habit_completions WHERE habit_id = ? AND completed_date = ?",
    [habitId, date]
  );

  if (existing) {
    await database.runAsync(
      "DELETE FROM habit_completions WHERE habit_id = ? AND completed_date = ?",
      [habitId, date]
    );
    return false;
  } else {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    await database.runAsync(
      "INSERT INTO habit_completions (id, habit_id, completed_date, completed_at, notes) VALUES (?, ?, ?, ?, '')",
      [id, habitId, date, Date.now()]
    );
    return true;
  }
}

export async function getCompletionsForDate(
  date: string
): Promise<HabitCompletion[]> {
  const database = await getDatabase();
  return database.getAllAsync<HabitCompletion>(
    "SELECT * FROM habit_completions WHERE completed_date = ?",
    [date]
  );
}

export async function getCompletionsForHabit(
  habitId: string,
  startDate: string,
  endDate: string
): Promise<HabitCompletion[]> {
  const database = await getDatabase();
  return database.getAllAsync<HabitCompletion>(
    "SELECT * FROM habit_completions WHERE habit_id = ? AND completed_date >= ? AND completed_date <= ? ORDER BY completed_date DESC",
    [habitId, startDate, endDate]
  );
}

export async function getHabitStreak(habitId: string): Promise<number> {
  const database = await getDatabase();
  const completions = await database.getAllAsync<{ completed_date: string }>(
    "SELECT completed_date FROM habit_completions WHERE habit_id = ? ORDER BY completed_date DESC",
    [habitId]
  );

  if (completions.length === 0) return 0;

  let streak = 0;
  const today = getTodayString();
  let checkDate = new Date(today);

  for (const completion of completions) {
    const completionDate = completion.completed_date;
    const checkStr = checkDate.toISOString().split("T")[0];
    if (completionDate === checkStr) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export async function getAllTimeStats(): Promise<{
  total_habits: number;
  total_completions: number;
  current_streak: number;
  best_streak: number;
}> {
  const database = await getDatabase();
  const habits = await database.getFirstAsync<{ total_habits: number }>(
    "SELECT COUNT(*) as total_habits FROM habits WHERE is_active = 1"
  );
  const completions = await database.getFirstAsync<{
    total_completions: number;
  }>("SELECT COUNT(*) as total_completions FROM habit_completions");

  return {
    total_habits: habits?.total_habits ?? 0,
    total_completions: completions?.total_completions ?? 0,
    current_streak: 0,
    best_streak: 0,
  };
}

export async function getWeeklyCompletions(): Promise<
  { date: string; count: number }[]
> {
  const database = await getDatabase();
  const today = new Date();
  const results = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const row = await database.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM habit_completions WHERE completed_date = ?",
      [dateStr]
    );
    results.push({ date: dateStr, count: row?.count ?? 0 });
  }
  return results;
}

export async function getMonthlyCompletions(): Promise<
  { date: string; count: number }[]
> {
  const database = await getDatabase();
  const today = new Date();
  const results = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const row = await database.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM habit_completions WHERE completed_date = ?",
      [dateStr]
    );
    results.push({ date: dateStr, count: row?.count ?? 0 });
  }
  return results;
}

// ─── Challenges ───────────────────────────────────────────────────────────────

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  color: string;
  duration_days: number;
  is_builtin: number;
  daily_tips: string;
  created_at: number;
}

export interface ChallengeEnrollment {
  id: string;
  challenge_id: string;
  start_date: string;
  end_date: string;
  enrolled_at: number;
  is_completed: number;
  completed_at: number | null;
  daysCompleted?: number;
}

export async function getAllChallenges(): Promise<Challenge[]> {
  const database = await getDatabase();
  return database.getAllAsync<Challenge>(
    "SELECT * FROM challenges ORDER BY is_builtin DESC, created_at DESC"
  );
}

export async function getChallengeEnrollments(): Promise<
  ChallengeEnrollment[]
> {
  const database = await getDatabase();
  const enrollments = await database.getAllAsync<ChallengeEnrollment>(
    "SELECT * FROM challenge_enrollments WHERE is_completed = 0 ORDER BY enrolled_at DESC"
  );
  for (const e of enrollments) {
    const row = await database.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM challenge_completions WHERE enrollment_id = ?",
      [e.id]
    );
    e.daysCompleted = row?.count ?? 0;
  }
  return enrollments;
}

export async function enrollInChallenge(
  challengeId: string
): Promise<ChallengeEnrollment> {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  const today = getTodayString();
  const endD = new Date();
  endD.setDate(endD.getDate() + 29);
  const endDate = endD.toISOString().split("T")[0];
  await database.runAsync(
    "INSERT INTO challenge_enrollments (id, challenge_id, start_date, end_date, enrolled_at, is_completed) VALUES (?, ?, ?, ?, ?, 0)",
    [id, challengeId, today, endDate, Date.now()]
  );
  return {
    id,
    challenge_id: challengeId,
    start_date: today,
    end_date: endDate,
    enrolled_at: Date.now(),
    is_completed: 0,
    completed_at: null,
    daysCompleted: 0,
  };
}

export async function toggleChallengeDay(
  enrollmentId: string,
  dayNumber: number
): Promise<boolean> {
  const database = await getDatabase();
  const today = getTodayString();
  const existing = await database.getFirstAsync(
    "SELECT id FROM challenge_completions WHERE enrollment_id = ? AND day_number = ?",
    [enrollmentId, dayNumber]
  );
  if (existing) {
    await database.runAsync(
      "DELETE FROM challenge_completions WHERE enrollment_id = ? AND day_number = ?",
      [enrollmentId, dayNumber]
    );
    return false;
  } else {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    await database.runAsync(
      "INSERT INTO challenge_completions (id, enrollment_id, day_number, completed_date, completed_at) VALUES (?, ?, ?, ?, ?)",
      [id, enrollmentId, dayNumber, today, Date.now()]
    );
    return true;
  }
}

export async function getChallengeCompletions(
  enrollmentId: string
): Promise<number[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ day_number: number }>(
    "SELECT day_number FROM challenge_completions WHERE enrollment_id = ? ORDER BY day_number ASC",
    [enrollmentId]
  );
  return rows.map((r) => r.day_number);
}

// ─── Todos ────────────────────────────────────────────────────────────────────

export interface Todo {
  id: string;
  title: string;
  is_completed: number;
  due_date: string | null;
  priority: number;
  category: string;
  habit_id: string | null;
  created_at: number;
  completed_at: number | null;
}

export async function getAllTodos(): Promise<Todo[]> {
  const database = await getDatabase();
  return database.getAllAsync<Todo>(
    "SELECT * FROM todos ORDER BY is_completed ASC, priority DESC, created_at DESC"
  );
}

export async function createTodo(
  todo: Omit<Todo, "id" | "created_at">
): Promise<Todo> {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  const now = Date.now();
  await database.runAsync(
    "INSERT INTO todos (id, title, is_completed, due_date, priority, category, habit_id, created_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      todo.title,
      todo.is_completed,
      todo.due_date,
      todo.priority,
      todo.category,
      todo.habit_id,
      now,
      todo.completed_at,
    ]
  );
  return {
    ...todo,
    id,
    created_at: now,
  };
}

export async function toggleTodo(id: string): Promise<void> {
  const database = await getDatabase();
  const todo = await database.getFirstAsync<{ is_completed: number }>(
    "SELECT is_completed FROM todos WHERE id = ?",
    [id]
  );
  const newVal = todo?.is_completed === 1 ? 0 : 1;
  await database.runAsync(
    "UPDATE todos SET is_completed = ?, completed_at = ? WHERE id = ?",
    [newVal, newVal === 1 ? Date.now() : null, id]
  );
}

export async function deleteTodo(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM todos WHERE id = ?", [id]);
}

// ─── Goals ────────────────────────────────────────────────────────────────────

export interface Goal {
  id: string;
  title: string;
  description: string;
  target_value: number;
  current_value: number;
  unit: string;
  due_date: string | null;
  category: string;
  color: string;
  is_completed: number;
  created_at: number;
}

export async function getAllGoals(): Promise<Goal[]> {
  const database = await getDatabase();
  return database.getAllAsync<Goal>(
    "SELECT * FROM goals ORDER BY is_completed ASC, created_at DESC"
  );
}

export async function createGoal(
  goal: Omit<Goal, "id" | "created_at">
): Promise<Goal> {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  const now = Date.now();
  await database.runAsync(
    "INSERT INTO goals (id, title, description, target_value, current_value, unit, due_date, category, color, is_completed, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      goal.title,
      goal.description,
      goal.target_value,
      goal.current_value,
      goal.unit,
      goal.due_date,
      goal.category,
      goal.color,
      goal.is_completed,
      now,
    ]
  );
  return { ...goal, id, created_at: now };
}

export async function updateGoalProgress(
  id: string,
  value: number
): Promise<void> {
  const database = await getDatabase();
  const goal = await database.getFirstAsync<{ target_value: number }>(
    "SELECT target_value FROM goals WHERE id = ?",
    [id]
  );
  const isCompleted = goal && value >= goal.target_value ? 1 : 0;
  await database.runAsync(
    "UPDATE goals SET current_value = ?, is_completed = ? WHERE id = ?",
    [value, isCompleted, id]
  );
}

export async function deleteGoal(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM goals WHERE id = ?", [id]);
}

// ─── Focus Sessions ───────────────────────────────────────────────────────────

export async function saveFocusSession(session: {
  duration_minutes: number;
  break_duration_minutes: number;
  session_type: string;
  started_at: number;
  completed_at: number | null;
  is_completed: number;
}): Promise<void> {
  const database = await getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  await database.runAsync(
    "INSERT INTO focus_sessions (id, duration_minutes, break_duration_minutes, session_type, started_at, completed_at, is_completed) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      session.duration_minutes,
      session.break_duration_minutes,
      session.session_type,
      session.started_at,
      session.completed_at,
      session.is_completed,
    ]
  );
}

export async function getFocusStats(): Promise<{
  total_sessions: number;
  total_minutes: number;
  today_sessions: number;
}> {
  const database = await getDatabase();
  const total = await database.getFirstAsync<{
    total_sessions: number;
    total_minutes: number;
  }>(
    "SELECT COUNT(*) as total_sessions, COALESCE(SUM(duration_minutes), 0) as total_minutes FROM focus_sessions WHERE is_completed = 1"
  );
  const today = getTodayString();
  const todaySessions = await database.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM focus_sessions WHERE is_completed = 1 AND date(started_at/1000, 'unixepoch') = ?",
    [today]
  );
  return {
    total_sessions: total?.total_sessions ?? 0,
    total_minutes: total?.total_minutes ?? 0,
    today_sessions: todaySessions?.count ?? 0,
  };
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function getSetting(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = ?",
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
    [key, value]
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

export function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function getDayLabel(dateStr: string): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const d = new Date(dateStr + "T00:00:00");
  return days[d.getDay()];
}
