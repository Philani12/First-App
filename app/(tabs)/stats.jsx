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
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useTheme } from "@/context/ThemeContext";
import { useHabits } from "@/context/HabitContext";
import { Colors } from "@/constants/colors";
import {
  getMonthlyCompletions,
  getWeeklyCompletions,
  getFocusStats,
  getChallengeEnrollments,
  getAllHabits,
  getHabitStreak,
  getTodayString,
} from "@/lib/database";

const BADGE_MILESTONES = [
  { days: 3, label: "3-Day Streak", icon: "flame-outline" as const, color: "#FB8C00" },
  { days: 7, label: "Week Warrior", icon: "trophy-outline" as const, color: "#FDD835" },
  { days: 14, label: "2-Week Champion", icon: "medal-outline" as const, color: "#9E9E9E" },
  { days: 21, label: "21-Day Habit", icon: "ribbon-outline" as const, color: "#FFD700" },
  { days: 30, label: "30-Day Master", icon: "star" as const, color: "#E53935" },
  { days: 60, label: "60-Day Legend", icon: "diamond-outline" as const, color: "#7B1FA2" },
  { days: 100, label: "Centurion", icon: "shield-checkmark-outline" as const, color: "#1565C0" },
];

function HeatmapCell({ count, maxCount, color }: { count: number; maxCount: number; color: string }) {
  const opacity = maxCount > 0 ? 0.15 + (count / maxCount) * 0.85 : 0.08;
  return (
    <View
      style={{
        width: 10,
        height: 10,
        borderRadius: 2,
        backgroundColor: count > 0 ? color : "#E0E0E0",
        opacity: count > 0 ? opacity : 0.4,
        margin: 1,
      }}
    />
  );
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { habits } = useHabits();

  const [monthly, setMonthly] = useState<{ date: string; count: number }[]>([]);
  const [weekly, setWeekly] = useState<{ date: string; count: number }[]>([]);
  const [focusStats, setFocusStats] = useState({ total_sessions: 0, total_minutes: 0, today_sessions: 0 });
  const [challengeCount, setChallengeCount] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [totalCompletions, setTotalCompletions] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<"week" | "month">("week");

  const loadStats = useCallback(async () => {
    const [monthlyData, weeklyData, focus, enrollments, allHabits] = await Promise.all([
      getMonthlyCompletions(),
      getWeeklyCompletions(),
      getFocusStats(),
      getChallengeEnrollments(),
      getAllHabits(),
    ]);

    setMonthly(monthlyData);
    setWeekly(weeklyData);
    setFocusStats(focus);
    setChallengeCount(enrollments.length);

    let total = 0;
    let best = 0;
    let current = 0;

    for (const habit of allHabits) {
      const streak = await getHabitStreak(habit.id);
      if (streak > best) best = streak;
      if (streak > current) current = streak;
    }

    const todayTotal = monthlyData.find((d) => d.date === getTodayString())?.count ?? 0;
    total = monthlyData.reduce((sum, d) => sum + d.count, 0);

    setBestStreak(best);
    setCurrentStreak(current);
    setTotalCompletions(total);
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  }, [loadStats]);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  const displayData = selectedPeriod === "week" ? weekly : monthly;
  const maxCount = Math.max(...displayData.map((d) => d.count), 1);

  const successRate =
    habits.length > 0 && monthly.length > 0
      ? Math.round((totalCompletions / (habits.length * monthly.length)) * 100)
      : 0;

  const earnedBadges = BADGE_MILESTONES.filter((b) => bestStreak >= b.days);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPadding + 12, paddingBottom: bottomPadding + 120 }]}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
    >
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0)}>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Statistics
        </Text>
      </Animated.View>

      {/* Overview Cards */}
      <Animated.View entering={FadeInDown.delay(60)}>
        <View style={styles.overviewGrid}>
          <View style={[styles.overviewCard, { backgroundColor: Colors.primary }]}>
            <Ionicons name="flame" size={22} color="#fff" style={{ marginBottom: 4 }} />
            <Text style={[styles.overviewValue, { fontFamily: "Nunito_800ExtraBold", color: "#fff" }]}>
              {currentStreak}
            </Text>
            <Text style={[styles.overviewLabel, { fontFamily: "Nunito_400Regular", color: "rgba(255,255,255,0.85)" }]}>
              Current Streak
            </Text>
          </View>
          <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="trophy-outline" size={22} color="#FDD835" style={{ marginBottom: 4 }} />
            <Text style={[styles.overviewValue, { fontFamily: "Nunito_800ExtraBold", color: colors.text }]}>
              {bestStreak}
            </Text>
            <Text style={[styles.overviewLabel, { fontFamily: "Nunito_400Regular", color: colors.textSecondary }]}>
              Best Streak
            </Text>
          </View>
          <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="checkmark-circle-outline" size={22} color="#4CAF50" style={{ marginBottom: 4 }} />
            <Text style={[styles.overviewValue, { fontFamily: "Nunito_800ExtraBold", color: colors.text }]}>
              {totalCompletions}
            </Text>
            <Text style={[styles.overviewLabel, { fontFamily: "Nunito_400Regular", color: colors.textSecondary }]}>
              Completions
            </Text>
          </View>
          <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
            <Ionicons name="star-outline" size={22} color="#8E24AA" style={{ marginBottom: 4 }} />
            <Text style={[styles.overviewValue, { fontFamily: "Nunito_800ExtraBold", color: colors.text }]}>
              {successRate}%
            </Text>
            <Text style={[styles.overviewLabel, { fontFamily: "Nunito_400Regular", color: colors.textSecondary }]}>
              Success Rate
            </Text>
          </View>
        </View>
      </Animated.View>

      {/* Bar Chart */}
      <Animated.View entering={FadeInDown.delay(100)}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.chartHeader}>
            <Text style={[styles.cardTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              Completions
            </Text>
            <View style={[styles.periodRow, { backgroundColor: colors.background }]}>
              <Pressable
                onPress={() => setSelectedPeriod("week")}
                style={[styles.periodBtn, selectedPeriod === "week" && { backgroundColor: Colors.primary }]}
              >
                <Text
                  style={[
                    styles.periodText,
                    { fontFamily: "Nunito_600SemiBold" },
                    { color: selectedPeriod === "week" ? "#fff" : colors.textSecondary },
                  ]}
                >
                  Week
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSelectedPeriod("month")}
                style={[styles.periodBtn, selectedPeriod === "month" && { backgroundColor: Colors.primary }]}
              >
                <Text
                  style={[
                    styles.periodText,
                    { fontFamily: "Nunito_600SemiBold" },
                    { color: selectedPeriod === "month" ? "#fff" : colors.textSecondary },
                  ]}
                >
                  Month
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.barChart}>
            {displayData.map((item, i) => {
              const barH = maxCount > 0 ? Math.max((item.count / maxCount) * 100, item.count > 0 ? 8 : 0) : 0;
              const isToday = item.date === getTodayString();
              return (
                <View key={item.date} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: barH,
                          backgroundColor: isToday ? Colors.primary : Colors.primary + "55",
                        },
                      ]}
                    />
                  </View>
                  {selectedPeriod === "week" && (
                    <Text
                      style={[
                        styles.barX,
                        {
                          color: isToday ? Colors.primary : colors.textTertiary,
                          fontFamily: isToday ? "Nunito_700Bold" : "Nunito_400Regular",
                        },
                      ]}
                    >
                      {["S","M","T","W","T","F","S"][new Date(item.date + "T00:00:00").getDay()]}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </Animated.View>

      {/* Heatmap */}
      <Animated.View entering={FadeInDown.delay(140)}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            30-Day Heatmap
          </Text>
          <View style={styles.heatmap}>
            {monthly.map((item, i) => (
              <HeatmapCell
                key={item.date}
                count={item.count}
                maxCount={maxCount}
                color={Colors.primary}
              />
            ))}
          </View>
          <View style={styles.heatmapLegend}>
            <Text style={[styles.legendText, { color: colors.textTertiary, fontFamily: "Nunito_400Regular" }]}>
              Less
            </Text>
            {[0.2, 0.4, 0.6, 0.8, 1].map((o, i) => (
              <View
                key={i}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  backgroundColor: Colors.primary,
                  opacity: o,
                  margin: 1,
                }}
              />
            ))}
            <Text style={[styles.legendText, { color: colors.textTertiary, fontFamily: "Nunito_400Regular" }]}>
              More
            </Text>
          </View>
        </View>
      </Animated.View>

      {/* Focus Stats */}
      <Animated.View entering={FadeInDown.delay(180)}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            Focus Sessions
          </Text>
          <View style={styles.focusStatsRow}>
            <View style={styles.focusStat}>
              <Text style={[styles.focusValue, { color: Colors.primary, fontFamily: "Nunito_800ExtraBold" }]}>
                {focusStats.total_sessions}
              </Text>
              <Text style={[styles.focusLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Sessions
              </Text>
            </View>
            <View style={[styles.focusDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.focusStat}>
              <Text style={[styles.focusValue, { color: Colors.primary, fontFamily: "Nunito_800ExtraBold" }]}>
                {Math.round(focusStats.total_minutes / 60)}h
              </Text>
              <Text style={[styles.focusLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Hours Focused
              </Text>
            </View>
            <View style={[styles.focusDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.focusStat}>
              <Text style={[styles.focusValue, { color: Colors.primary, fontFamily: "Nunito_800ExtraBold" }]}>
                {challengeCount}
              </Text>
              <Text style={[styles.focusLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Challenges
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>

      {/* Badges */}
      <Animated.View entering={FadeInDown.delay(220)}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
          Achievements
        </Text>
        <View style={styles.badgesGrid}>
          {BADGE_MILESTONES.map((badge) => {
            const earned = bestStreak >= badge.days;
            return (
              <View
                key={badge.days}
                style={[
                  styles.badge,
                  {
                    backgroundColor: earned ? badge.color + "20" : colors.surface,
                    borderColor: earned ? badge.color : colors.border,
                    borderWidth: 1.5,
                    opacity: earned ? 1 : 0.5,
                  },
                ]}
              >
                <Ionicons
                  name={badge.icon}
                  size={28}
                  color={earned ? badge.color : colors.textTertiary}
                />
                <Text
                  style={[
                    styles.badgeLabel,
                    {
                      color: earned ? colors.text : colors.textTertiary,
                      fontFamily: "Nunito_600SemiBold",
                    },
                  ]}
                >
                  {badge.label}
                </Text>
                <Text
                  style={[
                    styles.badgeDays,
                    { color: earned ? badge.color : colors.textTertiary, fontFamily: "Nunito_400Regular" },
                  ]}
                >
                  {badge.days} days
                </Text>
              </View>
            );
          })}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16 },
  headerTitle: { fontSize: 28, marginBottom: 20 },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  overviewCard: {
    width: "47.5%",
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
  },
  overviewValue: { fontSize: 32 },
  overviewLabel: { fontSize: 12, textAlign: "center", marginTop: 2 },
  card: { borderRadius: 20, padding: 18, marginBottom: 16 },
  cardTitle: { fontSize: 17, marginBottom: 16 },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  periodRow: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  periodBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  periodText: { fontSize: 12 },
  barChart: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 120,
    gap: 4,
  },
  barCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  barTrack: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-end",
    maxWidth: 24,
  },
  bar: { width: "100%", borderRadius: 4, minHeight: 0 },
  barX: { fontSize: 10, marginTop: 6 },
  heatmap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
    marginBottom: 10,
  },
  heatmapLegend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    justifyContent: "flex-end",
  },
  legendText: { fontSize: 11 },
  focusStatsRow: { flexDirection: "row", alignItems: "center" },
  focusStat: { flex: 1, alignItems: "center" },
  focusValue: { fontSize: 28 },
  focusLabel: { fontSize: 12, marginTop: 4 },
  focusDivider: { width: 1, height: 48 },
  sectionTitle: { fontSize: 17, marginBottom: 14 },
  badgesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  badge: {
    width: "30.5%",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  badgeLabel: { fontSize: 11, textAlign: "center" },
  badgeDays: { fontSize: 10 },
});
