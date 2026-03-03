import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeInRight, Layout } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useHabits } from "@/context/HabitContext";
import { Colors, HABIT_COLORS } from "@/constants/colors";
import { getHabitStreak, Habit } from "@/lib/database";

export function HabitIconDisplay({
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
    run: { set: "MaterialCommunityIcons", name: "run" },
    yoga: { set: "MaterialCommunityIcons", name: "yoga" },
    sleep: { set: "Ionicons", name: "bed-outline" },
    coffee: { set: "MaterialCommunityIcons", name: "coffee-outline" },
    music: { set: "Ionicons", name: "musical-notes-outline" },
    paint: { set: "Ionicons", name: "color-palette-outline" },
    pill: { set: "MaterialCommunityIcons", name: "pill" },
    weight: { set: "MaterialCommunityIcons", name: "weight-lifter" },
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

function HabitCard({
  habit,
  isCompleted,
  streak,
  onToggle,
  onEdit,
  onDelete,
  index,
}: {
  habit: Habit;
  isCompleted: boolean;
  streak: number;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  index: number;
}) {
  const { colors } = useTheme();

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(habit.name, "What would you like to do?", [
      { text: "Edit", onPress: onEdit },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Alert.alert("Delete Habit", `Delete "${habit.name}"? This cannot be undone.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: onDelete },
          ]);
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const freqLabel =
    habit.frequency === "daily"
      ? "Every day"
      : habit.frequency === "weekly"
      ? "Weekly"
      : `Every ${habit.frequency_interval} days`;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60).springify()}
      layout={Layout.springify()}
    >
      <Pressable
        onPress={onToggle}
        onLongPress={handleLongPress}
        style={[styles.habitCard, { backgroundColor: colors.surface }]}
      >
        <View style={[styles.colorBar, { backgroundColor: habit.color }]} />
        <View style={[styles.iconContainer, { backgroundColor: habit.color + "20" }]}>
          <HabitIconDisplay icon={habit.icon} color={habit.color} size={22} />
        </View>
        <View style={styles.habitInfo}>
          <Text style={[styles.habitName, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            {habit.name}
          </Text>
          <View style={styles.habitMeta}>
            <Ionicons name="repeat-outline" size={11} color={colors.textTertiary} />
            <Text style={[styles.habitFreq, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              {freqLabel}
            </Text>
            {streak > 0 && (
              <>
                <Text style={[styles.dot, { color: colors.textTertiary }]}>·</Text>
                <Ionicons name="flame" size={11} color="#FF6F00" />
                <Text style={[styles.habitFreq, { color: "#FF6F00", fontFamily: "Nunito_700Bold" }]}>
                  {streak}d
                </Text>
              </>
            )}
          </View>
        </View>
        <Pressable onPress={onEdit} style={styles.editBtn}>
          <Ionicons name="pencil-outline" size={15} color={colors.textTertiary} />
        </Pressable>
        <View
          style={[
            styles.checkButton,
            {
              backgroundColor: isCompleted ? habit.color : "transparent",
              borderColor: isCompleted ? habit.color : colors.border,
            },
          ]}
        >
          {isCompleted && <Ionicons name="checkmark" size={16} color="#fff" />}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function HabitsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { habits, isCompletedToday, toggleCompletion, removeHabit, refreshHabits, isLoading } =
    useHabits();
  const [streaks, setStreaks] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);

  const loadStreaks = useCallback(async () => {
    const streakMap: Record<string, number> = {};
    for (const habit of habits) {
      streakMap[habit.id] = await getHabitStreak(habit.id);
    }
    setStreaks(streakMap);
  }, [habits]);

  useEffect(() => {
    loadStreaks();
  }, [loadStreaks]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshHabits();
    setRefreshing(false);
  }, [refreshHabits]);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  const completedHabits = habits.filter((h) => isCompletedToday(h.id));
  const pendingHabits = habits.filter((h) => !isCompletedToday(h.id));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPadding + 12, backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          My Habits
        </Text>
        <Pressable
          onPress={() => router.push("/habit/new")}
          style={[styles.addBtn, { backgroundColor: Colors.primary }]}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      {/* Stats Strip */}
      {habits.length > 0 && (
        <Animated.View entering={FadeInDown.delay(0)}>
          <View style={[styles.statsStrip, { backgroundColor: colors.surface }]}>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: Colors.primary, fontFamily: "Nunito_800ExtraBold" }]}>
                {habits.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Total
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: "#4CAF50", fontFamily: "Nunito_800ExtraBold" }]}>
                {completedHabits.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Done Today
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: "#FF6F00", fontFamily: "Nunito_800ExtraBold" }]}>
                {Math.max(...Object.values(streaks), 0)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Best Streak
              </Text>
            </View>
          </View>
        </Animated.View>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPadding + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              Loading...
            </Text>
          </View>
        ) : habits.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={56} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              No habits yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              Tap the + button to create your first habit
            </Text>
            <Pressable
              onPress={() => router.push("/habit/new")}
              style={[styles.emptyBtn, { backgroundColor: Colors.primary }]}
            >
              <Text style={[styles.emptyBtnText, { fontFamily: "Nunito_700Bold" }]}>
                Create Habit
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {pendingHabits.length > 0 && (
              <>
                <Text style={[styles.groupLabel, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
                  Remaining ({pendingHabits.length})
                </Text>
                {pendingHabits.map((habit, i) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    isCompleted={false}
                    streak={streaks[habit.id] ?? 0}
                    onToggle={() => {
                      toggleCompletion(habit.id);
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }}
                    onEdit={() => router.push({ pathname: "/habit/[id]", params: { id: habit.id } })}
                    onDelete={() => removeHabit(habit.id)}
                    index={i}
                  />
                ))}
              </>
            )}

            {completedHabits.length > 0 && (
              <>
                <Text
                  style={[
                    styles.groupLabel,
                    { color: "#4CAF50", fontFamily: "Nunito_600SemiBold", marginTop: pendingHabits.length > 0 ? 16 : 0 },
                  ]}
                >
                  Completed ({completedHabits.length})
                </Text>
                {completedHabits.map((habit, i) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    isCompleted={true}
                    streak={streaks[habit.id] ?? 0}
                    onToggle={() => {
                      toggleCompletion(habit.id);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    onEdit={() => router.push({ pathname: "/habit/[id]", params: { id: habit.id } })}
                    onDelete={() => removeHabit(habit.id)}
                    index={i}
                  />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 28 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  statsStrip: {
    flexDirection: "row",
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
  },
  stat: { flex: 1, alignItems: "center", paddingVertical: 14 },
  statNum: { fontSize: 22 },
  statLabel: { fontSize: 11, marginTop: 2 },
  statDivider: { width: 1 },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  groupLabel: { fontSize: 13, marginBottom: 8, marginLeft: 4 },
  habitCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    marginBottom: 10,
    overflow: "hidden",
    padding: 14,
    gap: 12,
  },
  colorBar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  habitInfo: { flex: 1 },
  habitName: { fontSize: 15, marginBottom: 3 },
  habitMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  habitFreq: { fontSize: 12 },
  dot: { fontSize: 12 },
  editBtn: { padding: 8 },
  checkButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: { fontSize: 20 },
  emptyText: { fontSize: 15, textAlign: "center", paddingHorizontal: 32 },
  emptyBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  emptyBtnText: { color: "#fff", fontSize: 15 },
});
