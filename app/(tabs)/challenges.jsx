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
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { Colors } from "@/constants/colors";
import {
  getAllChallenges,
  getChallengeEnrollments,
  enrollInChallenge,
} from "@/lib/database";

function ChallengeIcon({ icon, color, size = 20 }) {
  const iconMap = {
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
        name={info.name}
        size={size}
        color={color}
      />
    );
  }
  return <Ionicons name={info.name} size={size} color={color} />;
}

function getStage(daysCompleted) {
  if (daysCompleted < 10) return { label: "Stage 1: Initiation", color: "#FB8C00" };
  if (daysCompleted < 21) return { label: "Stage 2: Consistency", color: "#1E88E5" };
  return { label: "Stage 3: Maintenance", color: "#43A047" };
}

function ActiveChallengeCard({ enrollment, challenge, onPress }) {
  const { colors } = useTheme();
  const safeEnrollment = enrollment ?? {};
  const safeChallenge = challenge ?? {};
  const daysCompleted = Number(safeEnrollment.daysCompleted) || 0;
  const challengeDuration = Number(safeChallenge.duration_days) || 30;
  const pct = Math.round((daysCompleted / challengeDuration) * 100);
  const stage = getStage(daysCompleted);

  const today = new Date();
  const startDate = safeEnrollment.start_date
    ? new Date(`${safeEnrollment.start_date}T00:00:00`)
    : today;
  const diffMs = today.getTime() - startDate.getTime();
  const dayNumber = Math.min(Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1, 30);

  return (
    <Pressable onPress={onPress} style={[styles.activeCard, { backgroundColor: colors.surface }]}>
      <View style={[styles.activeCardHeader, { backgroundColor: safeChallenge.color ?? Colors.primary }]}> 
        <ChallengeIcon icon={safeChallenge.icon} color="#fff" size={28} />
        <View style={styles.activeCardHeaderText}>
          <Text style={[styles.activeCardTitle, { fontFamily: "Nunito_700Bold" }]} numberOfLines={1}>
            {safeChallenge.title ?? "Challenge"}
          </Text>
          <Text style={[styles.activeCardDay, { fontFamily: "Nunito_400Regular" }]}>
            Day {dayNumber} of {challengeDuration}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
      </View>
      <View style={styles.activeCardBody}>
        <View style={styles.stageRow}>
          <View style={[styles.stageDot, { backgroundColor: stage.color }]} />
          <Text style={[styles.stageLabel, { color: stage.color, fontFamily: "Nunito_600SemiBold" }]}>
            {stage.label}
          </Text>
        </View>
        <Text style={[styles.activeCardPct, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          {pct}%
        </Text>
      </View>
      <View style={[styles.progressBg, { backgroundColor: colors.border }]}> 
        <View
          style={[styles.progressFill, { width: `${pct}%`, backgroundColor: safeChallenge.color ?? Colors.primary }]}
        />
      </View>
      <Text style={[styles.activeDaysText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
        {daysCompleted}/{challengeDuration} days completed
      </Text>
    </Pressable>
  );
}

function ChallengeCard({ challenge, isEnrolled, onEnroll, onPress, index }) {
  const { colors } = useTheme();
  const safeChallenge = challenge ?? {};
  const categoryColors = {
    fitness: "#E53935",
    health: "#43A047",
    learning: "#8E24AA",
    mind: "#5E35B1",
    sleep: "#1565C0",
    nutrition: "#FB8C00",
    productivity: "#00897B",
  };
  const catColor = categoryColors[safeChallenge.category] ?? Colors.primary;

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <Pressable onPress={onPress} style={[styles.challengeCard, { backgroundColor: colors.surface }]}> 
        <View style={[styles.challengeIcon, { backgroundColor: `${safeChallenge.color ?? Colors.primary}20` }]}> 
          <ChallengeIcon icon={safeChallenge.icon} color={safeChallenge.color ?? Colors.primary} size={26} />
        </View>
        <View style={styles.challengeInfo}>
          <Text style={[styles.challengeTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            {safeChallenge.title ?? "Challenge"}
          </Text>
          <View style={[styles.categoryBadge, { backgroundColor: catColor + "20" }]}> 
            <Text style={[styles.categoryText, { color: catColor, fontFamily: "Nunito_600SemiBold" }]}> 
              {safeChallenge.category ?? "general"}
            </Text>
          </View>
          <Text
            style={[styles.challengeDesc, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}
            numberOfLines={2}
          >
            {safeChallenge.description ?? ""}
          </Text>
        </View>
        {isEnrolled ? (
          <View style={[styles.enrolledBadge, { backgroundColor: "#4CAF50" + "20" }]}>
            <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
            <Text style={[styles.enrolledText, { fontFamily: "Nunito_600SemiBold" }]}>Active</Text>
          </View>
        ) : (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onEnroll();
            }}
            style={[styles.joinBtn, { backgroundColor: safeChallenge.color ?? Colors.primary }]}
          >
            <Text style={[styles.joinText, { fontFamily: "Nunito_700Bold" }]}>Join</Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function ChallengesScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [challenges, setChallenges] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const safeChallenges = Array.isArray(challenges) ? challenges : [];
  const safeEnrollments = Array.isArray(enrollments) ? enrollments : [];

  const loadData = useCallback(async () => {
    try {
      const [challengeData, enrollmentData] = await Promise.all([
        getAllChallenges(),
        getChallengeEnrollments(),
      ]);
      setChallenges(Array.isArray(challengeData) ? challengeData : []);
      setEnrollments(Array.isArray(enrollmentData) ? enrollmentData : []);
    } catch (err) {
      console.error("Failed to load challenges:", err);
      setChallenges([]);
      setEnrollments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleEnroll = async (challengeId) => {
    if (!challengeId) return;
    const already = safeEnrollments.some((e) => e?.challenge_id === challengeId);
    if (already) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await enrollInChallenge(challengeId);
    await loadData();
    setActiveTab("active");
  };

  const isEnrolled = (challengeId) =>
    safeEnrollments.some((e) => e?.challenge_id === challengeId);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  const activeEnrollments = safeEnrollments.map((e) => ({
    enrollment: e,
    challenge: safeChallenges.find((c) => c?.id === e?.challenge_id),
  })).filter((x) => x.challenge);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Challenges
        </Text>
      </View>

      <View style={[styles.tabRow, { backgroundColor: colors.surface }]}>
        <Pressable
          onPress={() => setActiveTab("all")}
          style={[styles.tab, activeTab === "all" && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: activeTab === "all" ? "Nunito_700Bold" : "Nunito_400Regular" },
              { color: activeTab === "all" ? Colors.primary : colors.textSecondary },
            ]}
          >
            Browse
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("active")}
          style={[styles.tab, activeTab === "active" && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}
        >
          <Text
            style={[
              styles.tabText,
              { fontFamily: activeTab === "active" ? "Nunito_700Bold" : "Nunito_400Regular" },
              { color: activeTab === "active" ? Colors.primary : colors.textSecondary },
            ]}
          >
            Active {safeEnrollments.length > 0 ? `(${safeEnrollments.length})` : ""}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPadding + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {loading ? (
          <View style={styles.loadingState}>
            <Text style={[styles.loadingText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              Loading...
            </Text>
          </View>
        ) : activeTab === "active" ? (
          activeEnrollments.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="flame-outline" size={56} color={colors.textTertiary} />
              <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
                No active challenges
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Browse and join a challenge to get started
              </Text>
              <Pressable onPress={() => setActiveTab("all")} style={[styles.browseBtn, { backgroundColor: Colors.primary }]}>
                <Text style={[styles.browseBtnText, { fontFamily: "Nunito_700Bold" }]}>
                  Browse Challenges
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.activeList}>
              {activeEnrollments.map(({ enrollment, challenge }) => (
                <ActiveChallengeCard
                  key={enrollment.id}
                  enrollment={enrollment}
                  challenge={challenge}
                  onPress={() =>
                    router.push({ pathname: "/challenge/[id]", params: { id: enrollment.id } })
                  }
                />
              ))}
            </View>
          )
        ) : (
          <>
            <View style={styles.infoCard}>
              <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
              <Text style={[styles.infoText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                3-stage method: Initiation (days 1-10), Consistency (11-21), Maintenance (22-30)
              </Text>
            </View>
            {safeChallenges.map((challenge, i) => (
              <ChallengeCard
                key={challenge?.id || `challenge-${i}`}
                challenge={challenge}
                isEnrolled={isEnrolled(challenge?.id)}
                onEnroll={() => handleEnroll(challenge?.id)}
                onPress={() => {
                  const enrollment = safeEnrollments.find((e) => e?.challenge_id === challenge?.id);
                  if (enrollment) {
                    router.push({ pathname: "/challenge/[id]", params: { id: enrollment.id } });
                  }
                }}
                index={i}
              />
            ))}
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
  },
  headerTitle: { fontSize: 28 },
  tabRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    overflow: "hidden",
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  tabText: { fontSize: 15 },
  list: { paddingHorizontal: 16 },
  activeList: { gap: 16 },
  activeCard: {
    borderRadius: 20,
    overflow: "hidden",
  },
  activeCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  activeCardHeaderText: { flex: 1 },
  activeCardTitle: { fontSize: 16, color: "#fff" },
  activeCardDay: { fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  activeCardBody: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  stageRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  stageDot: { width: 8, height: 8, borderRadius: 4 },
  stageLabel: { fontSize: 13 },
  activeCardPct: { fontSize: 24 },
  progressBg: {
    height: 6,
    marginHorizontal: 16,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: { height: 6, borderRadius: 3 },
  activeDaysText: { fontSize: 12, paddingHorizontal: 16, paddingBottom: 14 },
  challengeCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    marginBottom: 12,
    padding: 14,
    gap: 12,
  },
  challengeIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  challengeInfo: { flex: 1 },
  challengeTitle: { fontSize: 15, marginBottom: 4 },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
  },
  categoryText: { fontSize: 11, textTransform: "capitalize" },
  challengeDesc: { fontSize: 12, lineHeight: 16 },
  enrolledBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  enrolledText: { fontSize: 12, color: "#4CAF50" },
  joinBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  joinText: { color: "#fff", fontSize: 13 },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary + "15",
    marginBottom: 16,
  },
  infoText: { flex: 1, fontSize: 13, lineHeight: 18 },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20 },
  emptyText: { fontSize: 15, textAlign: "center", paddingHorizontal: 32 },
  browseBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14, marginTop: 8 },
  browseBtnText: { color: "#fff", fontSize: 15 },
  loadingState: { alignItems: "center", paddingTop: 80 },
  loadingText: { fontSize: 15 },
});
