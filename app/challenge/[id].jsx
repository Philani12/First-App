import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { Colors } from "@/constants/colors";
import {
  getAllChallenges,
  getChallengeEnrollments,
  getChallengeCompletions,
  toggleChallengeDay,
  Challenge,
  ChallengeEnrollment,
} from "@/lib/database";

function ChallengeIcon({ icon, color, size = 20 }: { icon: string; color: string; size?: number }) {
  const iconMap: Record<string, { set: "Ionicons" | "MaterialCommunityIcons"; name: string }> = {
    fitness: { set: "Ionicons", name: "fitness-outline" },
    water: { set: "Ionicons", name: "water-outline" },
    book: { set: "Ionicons", name: "book-outline" },
    brain: { set: "MaterialCommunityIcons", name: "brain" },
    moon: { set: "Ionicons", name: "moon-outline" },
    heart: { set: "Ionicons", name: "heart-outline" },
    leaf: { set: "Ionicons", name: "leaf-outline" },
    walk: { set: "MaterialCommunityIcons", name: "walk" },
    edit: { set: "Ionicons", name: "pencil-outline" },
    "phone-off": { set: "MaterialCommunityIcons", name: "cellphone-off" },
    trophy: { set: "Ionicons", name: "trophy-outline" },
  };
  const info = iconMap[icon] ?? { set: "Ionicons", name: "trophy-outline" };
  if (info.set === "MaterialCommunityIcons") {
    return (
      <MaterialCommunityIcons
        name={info.name as keyof typeof MaterialCommunityIcons.glyphMap}
        size={size}
        color={color}
      />
    );
  }
  return <Ionicons name={info.name as keyof typeof Ionicons.glyphMap} size={size} color={color} />;
}

function getStage(day: number): { label: string; color: string; emoji: string } {
  if (day <= 10) return { label: "Initiation", color: "#FB8C00", emoji: "🌱" };
  if (day <= 21) return { label: "Consistency", color: "#1E88E5", emoji: "💪" };
  return { label: "Maintenance", color: "#43A047", emoji: "🏆" };
}

export default function ChallengeDetailScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [enrollment, setEnrollment] = useState<ChallengeEnrollment | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [completedDays, setCompletedDays] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const [enrollments, challenges] = await Promise.all([
      getChallengeEnrollments(),
      getAllChallenges(),
    ]);
    const e = enrollments.find((x) => x.id === id);
    if (!e) { setLoading(false); return; }
    const c = challenges.find((x) => x.id === e.challenge_id);
    setEnrollment(e);
    setChallenge(c ?? null);
    const completed = await getChallengeCompletions(id!);
    setCompletedDays(completed);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleDay = async (dayNum: number) => {
    if (!enrollment) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleChallengeDay(enrollment.id, dayNum);
    const updated = await getChallengeCompletions(enrollment.id);
    setCompletedDays(updated);
  };

  const today = new Date();
  const startDate = enrollment ? new Date(enrollment.start_date + "T00:00:00") : new Date();
  const diffMs = today.getTime() - startDate.getTime();
  const currentDay = Math.min(Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1, 30);

  const pct = challenge ? Math.round((completedDays.length / challenge.duration_days) * 100) : 0;
  const stage = getStage(currentDay);

  const tips = challenge ? JSON.parse(challenge.daily_tips || "[]") : [];
  const todayTip = tips[currentDay - 1] ?? "";

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: colors.textSecondary, fontFamily: "Nunito_400Regular" }}>Loading...</Text>
      </View>
    );
  }

  if (!enrollment || !challenge) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: colors.text, fontFamily: "Nunito_400Regular" }}>Challenge not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, fontFamily: "Nunito_600SemiBold", marginTop: 12 }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 12, backgroundColor: challenge.color }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <View style={styles.headerContent}>
          <ChallengeIcon icon={challenge.icon} color="#fff" size={32} />
          <View style={styles.headerText}>
            <Text style={[styles.challengeTitle, { fontFamily: "Nunito_800ExtraBold" }]} numberOfLines={1}>
              {challenge.title}
            </Text>
            <Text style={[styles.challengeDay, { fontFamily: "Nunito_400Regular" }]}>
              Day {currentDay} of {challenge.duration_days}
            </Text>
          </View>
        </View>
        <View style={styles.headerPct}>
          <Text style={[styles.pctText, { fontFamily: "Nunito_800ExtraBold" }]}>{pct}%</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress */}
        <Animated.View entering={FadeInDown.delay(0)}>
          <View style={[styles.progressCard, { backgroundColor: colors.surface }]}>
            <View style={styles.stageRow}>
              <View style={[styles.stageDot, { backgroundColor: stage.color }]} />
              <Text style={[styles.stageText, { color: stage.color, fontFamily: "Nunito_700Bold" }]}>
                Stage: {stage.label}
              </Text>
            </View>
            <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
              <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: challenge.color }]} />
            </View>
            <View style={styles.progressStats}>
              <View style={styles.progressStat}>
                <Text style={[styles.progressNum, { color: challenge.color, fontFamily: "Nunito_800ExtraBold" }]}>
                  {completedDays.length}
                </Text>
                <Text style={[styles.progressLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  Completed
                </Text>
              </View>
              <View style={styles.progressStat}>
                <Text style={[styles.progressNum, { color: challenge.color, fontFamily: "Nunito_800ExtraBold" }]}>
                  {challenge.duration_days - completedDays.length}
                </Text>
                <Text style={[styles.progressLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  Remaining
                </Text>
              </View>
              <View style={styles.progressStat}>
                <Text style={[styles.progressNum, { color: challenge.color, fontFamily: "Nunito_800ExtraBold" }]}>
                  {Math.max(0, challenge.duration_days - currentDay)}
                </Text>
                <Text style={[styles.progressLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  Days Left
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Today's Tip */}
        {todayTip && (
          <Animated.View entering={FadeInDown.delay(60)}>
            <View style={[styles.tipCard, { backgroundColor: challenge.color + "15", borderColor: challenge.color + "40" }]}>
              <Ionicons name="bulb-outline" size={18} color={challenge.color} />
              <View style={styles.tipContent}>
                <Text style={[styles.tipTitle, { color: challenge.color, fontFamily: "Nunito_700Bold" }]}>
                  Day {currentDay} Tip
                </Text>
                <Text style={[styles.tipText, { color: colors.text, fontFamily: "Nunito_400Regular" }]}>
                  {todayTip}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Day Grid */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            Track Your Days
          </Text>
          <View style={styles.dayGrid}>
            {Array.from({ length: 30 }, (_, i) => {
              const day = i + 1;
              const isCompleted = completedDays.includes(day);
              const isPast = day <= currentDay;
              const isToday = day === currentDay;
              const getStageColor = () => {
                if (day <= 10) return "#FB8C00";
                if (day <= 21) return "#1E88E5";
                return "#43A047";
              };

              return (
                <Pressable
                  key={day}
                  onPress={() => isPast ? handleToggleDay(day) : null}
                  disabled={!isPast}
                  style={[
                    styles.dayCell,
                    isCompleted
                      ? { backgroundColor: challenge.color }
                      : isPast
                      ? { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }
                      : { backgroundColor: colors.border + "50" },
                    isToday && !isCompleted && { borderColor: challenge.color, borderWidth: 2 },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayCellText,
                      { fontFamily: "Nunito_700Bold" },
                      isCompleted
                        ? { color: "#fff" }
                        : isPast
                        ? { color: colors.textSecondary }
                        : { color: colors.textTertiary },
                    ]}
                  >
                    {day}
                  </Text>
                  {isCompleted && (
                    <Ionicons name="checkmark" size={8} color="#fff" />
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Stage Legend */}
          <View style={styles.stageLegend}>
            {[
              { label: "Initiation 1–10", color: "#FB8C00" },
              { label: "Consistency 11–21", color: "#1E88E5" },
              { label: "Maintenance 22–30", color: "#43A047" },
            ].map((s) => (
              <View key={s.label} style={styles.stageLegendItem}>
                <View style={[styles.stageLegendDot, { backgroundColor: s.color }]} />
                <Text style={[styles.stageLegendText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Today Check-in */}
        <Animated.View entering={FadeInDown.delay(160)}>
          <Pressable
            onPress={() => handleToggleDay(currentDay)}
            style={[
              styles.checkinBtn,
              {
                backgroundColor: completedDays.includes(currentDay) ? "#4CAF50" : challenge.color,
              },
            ]}
          >
            <Ionicons
              name={completedDays.includes(currentDay) ? "checkmark-circle" : "radio-button-off"}
              size={24}
              color="#fff"
            />
            <Text style={[styles.checkinText, { fontFamily: "Nunito_800ExtraBold" }]}>
              {completedDays.includes(currentDay)
                ? "Day Complete!"
                : `Mark Day ${currentDay} Done`}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Description */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <View style={[styles.descCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.descTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              About This Challenge
            </Text>
            <Text style={[styles.descText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              {challenge.description}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  backBtn: { marginBottom: 12 },
  headerContent: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerText: { flex: 1 },
  challengeTitle: { fontSize: 20, color: "#fff" },
  challengeDay: { fontSize: 14, color: "rgba(255,255,255,0.85)", marginTop: 2 },
  headerPct: { alignItems: "center" },
  pctText: { fontSize: 24, color: "#fff" },
  content: { padding: 16 },
  progressCard: { borderRadius: 20, padding: 18, marginBottom: 16 },
  stageRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  stageDot: { width: 8, height: 8, borderRadius: 4 },
  stageText: { fontSize: 14 },
  progressBg: { height: 8, borderRadius: 4, overflow: "hidden", marginBottom: 16 },
  progressFill: { height: 8, borderRadius: 4 },
  progressStats: { flexDirection: "row" },
  progressStat: { flex: 1, alignItems: "center" },
  progressNum: { fontSize: 24 },
  progressLabel: { fontSize: 12, marginTop: 2 },
  tipCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  tipContent: { flex: 1 },
  tipTitle: { fontSize: 13, marginBottom: 4 },
  tipText: { fontSize: 14, lineHeight: 20 },
  sectionTitle: { fontSize: 17, marginBottom: 14 },
  dayGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 },
  dayCell: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCellText: { fontSize: 13 },
  stageLegend: { gap: 4, marginBottom: 20 },
  stageLegendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  stageLegendDot: { width: 8, height: 8, borderRadius: 4 },
  stageLegendText: { fontSize: 12 },
  checkinBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    marginBottom: 20,
  },
  checkinText: { color: "#fff", fontSize: 18 },
  descCard: { borderRadius: 16, padding: 16 },
  descTitle: { fontSize: 16, marginBottom: 8 },
  descText: { fontSize: 14, lineHeight: 22 },
});
