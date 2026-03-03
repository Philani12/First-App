import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import {
  getAllHabits,
  getCompletionsForDate,
  toggleHabitCompletion,
  createHabit,
  updateHabit,
  deleteHabit,
  getHabitStreak,
  Habit,
  HabitCompletion,
  getTodayString,
} from "@/lib/database";

interface HabitContextValue {
  habits: Habit[];
  todayCompletions: HabitCompletion[];
  isLoading: boolean;
  refreshHabits: () => Promise<void>;
  toggleCompletion: (habitId: string) => Promise<void>;
  addHabit: (habit: Omit<Habit, "id" | "created_at" | "is_active" | "sort_order">) => Promise<void>;
  editHabit: (id: string, updates: Partial<Habit>) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  getStreak: (habitId: string) => Promise<number>;
  isCompletedToday: (habitId: string) => boolean;
  todayProgress: number;
}

const HabitContext = createContext<HabitContextValue | null>(null);

export function HabitProvider({ children }: { children: ReactNode }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [todayCompletions, setTodayCompletions] = useState<HabitCompletion[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [habitData, completionData] = await Promise.all([
        getAllHabits(),
        getCompletionsForDate(getTodayString()),
      ]);
      setHabits(habitData);
      setTodayCompletions(completionData);
    } catch (err) {
      console.error("Failed to load habit data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshHabits = useCallback(async () => {
    await loadData();
  }, [loadData]);

  const toggleCompletion = useCallback(async (habitId: string) => {
    await toggleHabitCompletion(habitId, getTodayString());
    const updated = await getCompletionsForDate(getTodayString());
    setTodayCompletions(updated);
  }, []);

  const addHabit = useCallback(
    async (habit: Omit<Habit, "id" | "created_at" | "is_active" | "sort_order">) => {
      await createHabit(habit);
      await loadData();
    },
    [loadData]
  );

  const editHabit = useCallback(
    async (id: string, updates: Partial<Habit>) => {
      await updateHabit(id, updates);
      await loadData();
    },
    [loadData]
  );

  const removeHabit = useCallback(
    async (id: string) => {
      await deleteHabit(id);
      await loadData();
    },
    [loadData]
  );

  const getStreak = useCallback(async (habitId: string) => {
    return getHabitStreak(habitId);
  }, []);

  const isCompletedToday = useCallback(
    (habitId: string) => {
      return todayCompletions.some((c) => c.habit_id === habitId);
    },
    [todayCompletions]
  );

  const todayProgress = useMemo(() => {
    if (habits.length === 0) return 0;
    return Math.round((todayCompletions.length / habits.length) * 100);
  }, [habits.length, todayCompletions.length]);

  const value = useMemo(
    () => ({
      habits,
      todayCompletions,
      isLoading,
      refreshHabits,
      toggleCompletion,
      addHabit,
      editHabit,
      removeHabit,
      getStreak,
      isCompletedToday,
      todayProgress,
    }),
    [
      habits,
      todayCompletions,
      isLoading,
      refreshHabits,
      toggleCompletion,
      addHabit,
      editHabit,
      removeHabit,
      getStreak,
      isCompletedToday,
      todayProgress,
    ]
  );

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
}

export function useHabits() {
  const ctx = useContext(HabitContext);
  if (!ctx) throw new Error("useHabits must be used within HabitProvider");
  return ctx;
}
