import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  getAllHabits,
  getCompletionsForDate,
  toggleHabitCompletion,
  createHabit,
  updateHabit,
  deleteHabit,
  getHabitStreak,
  getTodayString,
} from "@/lib/database";

const HabitContext = createContext(null);

export function HabitProvider({ children }) {
  const [habits, setHabits] = useState([]);
  const [todayCompletions, setTodayCompletions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeArray = useCallback((value) => (Array.isArray(value) ? value : []), []);

  const loadData = useCallback(async () => {
    try {
      const today = getTodayString();
      const [habitData, completionData] = await Promise.all([
        getAllHabits(),
        getCompletionsForDate(today),
      ]);
      setHabits(normalizeArray(habitData));
      setTodayCompletions(normalizeArray(completionData));
    } catch (err) {
      console.error("Failed to load habit data:", err);
      setHabits([]);
      setTodayCompletions([]);
    } finally {
      setIsLoading(false);
    }
  }, [normalizeArray]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshHabits = useCallback(async () => {
    await loadData();
  }, [loadData]);

  const toggleCompletion = useCallback(async (habitId) => {
    try {
      if (!habitId) return;
      const habitExists = habits.some((h) => h?.id === habitId);
      if (!habitExists) return;
      const today = getTodayString();
      await toggleHabitCompletion(habitId, today);
      const updated = await getCompletionsForDate(today);
      setTodayCompletions(normalizeArray(updated));
    } catch (err) {
      console.error("Failed to toggle completion:", err);
    }
  }, [habits, normalizeArray]);

  const addHabit = useCallback(
    async (habit) => {
      await createHabit(habit);
      await loadData();
    },
    [loadData]
  );

  const editHabit = useCallback(
    async (id, updates) => {
      await updateHabit(id, updates);
      await loadData();
    },
    [loadData]
  );

  const removeHabit = useCallback(
    async (id) => {
      await deleteHabit(id);
      await loadData();
    },
    [loadData]
  );

  const getStreak = useCallback(async (habitId) => {
    return getHabitStreak(habitId);
  }, []);

  const isCompletedToday = useCallback(
    (habitId) => {
      return todayCompletions.some((c) => c?.habit_id === habitId);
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
