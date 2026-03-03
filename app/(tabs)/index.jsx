import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeInDown,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useHabits } from "@/context/HabitContext";
import { Colors, CATEGORY_COLORS } from "@/constants/colors";
import {
  getWeeklyCompletions,
  getAllTodos,
  Todo,
  toggleTodo,
  getAllGoals,
  Goal,
  getTodayString,
} from "@/lib/database";

const PRESET_HABITS = [
  { name: "Drink Water", icon: "water", color: "#1E88E5", category: "health", frequency: "daily" as const },
  { name: "Exercise", icon: "fitness", color: "#E53935", category: "fitness", frequency: "daily" as const },
  { name: "Read", icon: "book", color: "#8E24AA", category: "learning", frequency: "daily" as const },
  { name: "Meditate", icon: "brain", color: "#5E35B1", category: "mind", frequency: "daily" as const },
  { name: "Sleep 8hrs", icon: "moon", color: "#1565C0", category: "sleep", frequency: "daily" as const },
  { name: "Eat Healthy", icon: "leaf", color: "#43A047", category: "nutrition", frequency: "daily" as const },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function getTodayLabel(): string {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const d = new Date();
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
}

function HabitCheckItem({
  habit,
  isCompleted,
  onToggle,
}: {
  habit: { id: string; name: string; icon: string; color: string };
  isCompleted: boolean;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.93, {}, () => {
      scale.value = withSpring(1);
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle();
  };

  return (
    <Animated.View style={animStyle}>
      <Pressable onPress={handlePress} style={[styles.habitItem, { backgroundColor: colors.surface }]}>
        <View style={[styles.habitIcon, { backgroundColor: habit.color + "20" }]}>
          <HabitIconDisplay icon={habit.icon} color={habit.color} size={20} />
        </View>
        <Text style={[styles.habitName, { color: colors.text, fontFamily: "Nunito_600SemiBold" }]}>
          {habit.name}
        </Text>
        <View
          style={[
            styles.checkCircle,
            {
              backgroundColor: isCompleted ? habit.color : "transparent",
              borderColor: isCompleted ? habit.color : colors.border,
            },
          ]}
        >
          {isCompleted && <Ionicons name="checkmark" size={14} color="#fff" />}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function HabitIconDisplay({
  icon,
  color,
  size = 20,
}: {
  icon: string;
  color: string;
  size?: number;
}) {
  const iconMap: Record<string, { set: "Ionicons" | "MaterialCommunityIcons"; name: string }> = {
    water: { set: "Ionicons", name: "water-outline" },
    fitness: { set: "Ionicons", name: "fitness-outline" },
    book: { set: "Ionicons", name: "book-outline" },
    brain: { set: "MaterialCommunityIcons", name: "brain" },
    moon: { set: "Ionicons", name: "moon-outline" },
    leaf: { set: "Ionicons", name: "leaf-outline" },
    heart: { set: "Ionicons", name: "heart-outline" },
    star: { set: "Ionicons", name: "star-outline" },
    walk: { set: "MaterialCommunityIcons", name: "walk" },
    edit: { set: "Ionicons", name: "pencil-outline" },
    "phone-off": { set: "MaterialCommunityIcons", name: "cellphone-off" },
    trophy: { set: "Ionicons", name: "trophy-outline" },
    timer: { set: "Ionicons", name: "timer-outline" },
    musical: { set: "Ionicons", name: "musical-notes-outline" },
    code: { set: "Ionicons", name: "code-slash-outline" },
    language: { set: "MaterialCommunityIcons", name: "translate" },
    nutrition: { set: "MaterialCommunityIcons", name: "food-apple-outline" },
    journal: { set: "Ionicons", name: "journal-outline" },
    smile: { set: "Ionicons", name: "happy-outline" },
    savings: { set: "Ionicons", name: "cash-outline" },
  };

  const iconInfo = iconMap[icon] ?? { set: "Ionicons", name: "star-outline" };

  if (iconInfo.set === "MaterialCommunityIcons") {
    return (
      <MaterialCommunityIcons
        name={iconInfo.name as keyof typeof MaterialCommunityIcons.glyphMap}
        size={size}
        color={color}
      />
    );
  }
  return (
    <Ionicons
      name={iconInfo.name as keyof typeof Ionicons.glyphMap}
      size={size}
      color={color}
    />
  );
}

function ProgressRing({ progress, size = 80, strokeWidth = 8, color = Colors.primary }: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View entering={FadeInDown.delay(200)}>
        <Text style={{ fontSize: 20, fontFamily: "Nunito_800ExtraBold", color }}>
          {progress}%
        </Text>
      </Animated.View>
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { habits, isCompletedToday, toggleCompletion, todayProgress, isLoading, addHabit, habits: allHabits } = useHabits();
  const [weeklyData, setWeeklyData] = useState<{ date: string; count: number }[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadExtraData = useCallback(async () => {
    const [weekly, todoData, goalData] = await Promise.all([
      getWeeklyCompletions(),
      getAllTodos(),
      getAllGoals(),
    ]);
    setWeeklyData(weekly);
    setTodos(todoData.filter((t) => !t.is_completed).slice(0, 3));
    setGoals(goalData.filter((g) => !g.is_completed).slice(0, 2));
  }, []);

  useEffect(() => {
    loadExtraData();
  }, [loadExtraData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadExtraData();
    setRefreshing(false);
  }, [loadExtraData]);

  const handleToggleTodo = async (id: string) => {
    await toggleTodo(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await loadExtraData();
  };

  const addPresetHabit = async (preset: typeof PRESET_HABITS[0]) => {
    const exists = allHabits.some((h) => h.name === preset.name);
    if (!exists) {
      await addHabit({
        name: preset.name,
        icon: preset.icon,
        color: preset.color,
        frequency: preset.frequency,
        frequency_days: null,
        frequency_interval: 1,
        reminder_time: null,
        notes: "",
        category: preset.category,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const maxCount = Math.max(...weeklyData.map((d) => d.count), 1);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPadding + 16, paddingBottom: bottomPadding + 120 },
      ]}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
    >
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0)} style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
            {getGreeting()}
          </Text>
          <Text style={[styles.dateLabel, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
            {getTodayLabel()}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/settings")}
          style={[styles.settingsBtn, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
        </Pressable>
      </Animated.View>

      {/* Progress Card */}
      <Animated.View entering={FadeInDown.delay(60)}>
        <View style={[styles.progressCard, { backgroundColor: Colors.primary }]}>
          <View style={styles.progressLeft}>
            <Text style={[styles.progressTitle, { fontFamily: "Nunito_800ExtraBold" }]}>
              Today's Progress
            </Text>
            <Text style={[styles.progressSub, { fontFamily: "Nunito_400Regular" }]}>
              {habits.length > 0
                ? `${habits.filter((h) => isCompletedToday(h.id)).length} of ${habits.length} habits done`
                : "Add habits to get started"}
            </Text>
            <View style={styles.progressBarBg}>
              <View
                style={[styles.progressBarFill, { width: `${todayProgress}%` }]}
              />
            </View>
          </View>
          <View style={styles.progressRight}>
            <Text style={[styles.progressPercent, { fontFamily: "Nunito_800ExtraBold" }]}>
              {todayProgress}%
            </Text>
          </View>
        </View>
      </Animated.View>

      {/* Weekly Chart */}
      {weeklyData.length > 0 && (
        <Animated.View entering={FadeInDown.delay(100)}>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              This Week
            </Text>
            <View style={styles.chartRow}>
              {weeklyData.map((item, i) => {
                const barHeight = maxCount > 0 ? (item.count / maxCount) * 56 + 4 : 4;
                const dayLabel = ["S","M","T","W","T","F","S"][new Date(item.date + "T00:00:00").getDay()];
                const isToday = item.date === getTodayString();
                return (
                  <View key={item.date} style={styles.barColumn}>
                    <View style={styles.barBg}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: barHeight,
                            backgroundColor: isToday ? Colors.primary : Colors.primary + "55",
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.barLabel,
                        {
                          color: isToday ? Colors.primary : colors.textTertiary,
                          fontFamily: isToday ? "Nunito_700Bold" : "Nunito_400Regular",
                        },
                      ]}
                    >
                      {dayLabel}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </Animated.View>
      )}

      {/* Today's Habits */}
      <Animated.View entering={FadeInDown.delay(140)}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            Habits
          </Text>
          <Pressable onPress={() => router.push("/(tabs)/habits")}>
            <Text style={[styles.seeAll, { color: Colors.primary, fontFamily: "Nunito_600SemiBold" }]}>
              Manage
            </Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={[styles.card, { backgroundColor: colors.surface, height: 80, justifyContent: "center", alignItems: "center" }]}>
            <Text style={{ color: colors.textSecondary, fontFamily: "Nunito_400Regular" }}>Loading...</Text>
          </View>
        ) : habits.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="checkmark-circle-outline" size={36} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
              No habits yet
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textTertiary, fontFamily: "Nunito_400Regular" }]}>
              Add from quick presets below
            </Text>
          </View>
        ) : (
          <View style={styles.habitsList}>
            {habits.slice(0, 6).map((habit) => (
              <HabitCheckItem
                key={habit.id}
                habit={habit}
                isCompleted={isCompletedToday(habit.id)}
                onToggle={() => toggleCompletion(habit.id)}
              />
            ))}
            {habits.length > 6 && (
              <Pressable onPress={() => router.push("/(tabs)/habits")}>
                <Text style={[styles.moreHabits, { color: Colors.primary, fontFamily: "Nunito_600SemiBold" }]}>
                  +{habits.length - 6} more habits
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </Animated.View>

      {/* Quick Presets */}
      {habits.length === 0 && (
        <Animated.View entering={FadeInDown.delay(180)}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold", marginBottom: 12 }]}>
            Quick Start
          </Text>
          <View style={styles.presetsGrid}>
            {PRESET_HABITS.map((preset) => (
              <Pressable
                key={preset.name}
                onPress={() => addPresetHabit(preset)}
                style={[styles.presetChip, { backgroundColor: preset.color + "15", borderColor: preset.color + "40" }]}
              >
                <HabitIconDisplay icon={preset.icon} color={preset.color} size={16} />
                <Text style={[styles.presetText, { color: preset.color, fontFamily: "Nunito_600SemiBold" }]}>
                  {preset.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      )}

      {/* Tasks */}
      {todos.length > 0 && (
        <Animated.View entering={FadeInDown.delay(200)}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              Tasks
            </Text>
            <Pressable onPress={() => router.push("/planner")}>
              <Text style={[styles.seeAll, { color: Colors.primary, fontFamily: "Nunito_600SemiBold" }]}>
                All Tasks
              </Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            {todos.map((todo, idx) => (
              <Pressable
                key={todo.id}
                onPress={() => handleToggleTodo(todo.id)}
                style={[
                  styles.todoRow,
                  idx < todos.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.divider },
                ]}
              >
                <View style={[styles.todoCheck, { borderColor: Colors.primary, backgroundColor: "transparent" }]}>
                  {!!todo.is_completed && (
                    <Ionicons name="checkmark" size={12} color={Colors.primary} />
                  )}
                </View>
                <Text
                  style={[
                    styles.todoText,
                    { color: colors.text, fontFamily: "Nunito_400Regular" },
                    !!todo.is_completed && { textDecorationLine: "line-through", color: colors.textTertiary },
                  ]}
                >
                  {todo.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      )}

      {/* Goals */}
      {goals.length > 0 && (
        <Animated.View entering={FadeInDown.delay(240)}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              Goals
            </Text>
            <Pressable onPress={() => router.push("/planner")}>
              <Text style={[styles.seeAll, { color: Colors.primary, fontFamily: "Nunito_600SemiBold" }]}>
                All Goals
              </Text>
            </Pressable>
          </View>
          {goals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.current_value / goal.target_value) * 100)
            );
            return (
              <View key={goal.id} style={[styles.goalCard, { backgroundColor: colors.surface }]}>
                <View style={styles.goalHeader}>
                  <Text style={[styles.goalTitle, { color: colors.text, fontFamily: "Nunito_600SemiBold" }]}>
                    {goal.title}
                  </Text>
                  <Text style={[styles.goalPct, { color: goal.color, fontFamily: "Nunito_700Bold" }]}>
                    {pct}%
                  </Text>
                </View>
                <View style={[styles.goalBarBg, { backgroundColor: colors.border }]}>
                  <View
                    style={[styles.goalBarFill, { width: `${pct}%`, backgroundColor: goal.color }]}
                  />
                </View>
                <Text style={[styles.goalSub, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  {goal.current_value} / {goal.target_value} {goal.unit}
                </Text>
              </View>
            );
          })}
        </Animated.View>
      )}

      {/* Quick Actions */}
      <Animated.View entering={FadeInDown.delay(280)}>
        <View style={styles.quickActions}>
          <Pressable
            onPress={() => router.push("/habit/new")}
            style={[styles.quickAction, { backgroundColor: Colors.primary }]}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={[styles.quickActionText, { fontFamily: "Nunito_700Bold" }]}>
              New Habit
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/planner")}
            style={[styles.quickAction, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="list-outline" size={20} color={colors.text} />
            <Text style={[styles.quickActionText, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              Planner
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greeting: { fontSize: 14, marginBottom: 2 },
  dateLabel: { fontSize: 22 },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  progressCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  progressLeft: { flex: 1 },
  progressTitle: { fontSize: 16, color: "#fff", marginBottom: 4 },
  progressSub: { fontSize: 13, color: "rgba(255,255,255,0.8)", marginBottom: 12 },
  progressBarBg: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: { height: 6, backgroundColor: "#fff", borderRadius: 3 },
  progressRight: { marginLeft: 16 },
  progressPercent: { fontSize: 32, color: "#fff" },
  card: { borderRadius: 16, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 17, marginBottom: 12 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  seeAll: { fontSize: 14 },
  chartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 72,
  },
  barColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  barBg: {
    width: 28,
    height: 60,
    borderRadius: 6,
    backgroundColor: "#F0F0F0",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: { width: "100%", borderRadius: 6 },
  barLabel: { fontSize: 11, marginTop: 4 },
  habitsList: { gap: 8, marginBottom: 16 },
  habitItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    gap: 12,
  },
  habitIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  habitName: { flex: 1, fontSize: 15 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCard: {
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  emptyText: { fontSize: 16 },
  emptySubtext: { fontSize: 13, textAlign: "center" },
  moreHabits: { textAlign: "center", paddingVertical: 8, fontSize: 14 },
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  presetText: { fontSize: 13 },
  todoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  todoCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  todoText: { flex: 1, fontSize: 14 },
  goalCard: { borderRadius: 16, padding: 16, marginBottom: 10 },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  goalTitle: { fontSize: 15, flex: 1 },
  goalPct: { fontSize: 16 },
  goalBarBg: { height: 6, borderRadius: 3, overflow: "hidden", marginBottom: 6 },
  goalBarFill: { height: 6, borderRadius: 3 },
  goalSub: { fontSize: 12 },
  quickActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  quickAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  quickActionText: { fontSize: 15, color: "#fff" },
});
