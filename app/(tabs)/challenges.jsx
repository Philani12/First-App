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
  const daysCompleted = enrollment.daysCompleted ?? 0;
  const pct = Math.round((daysCompleted / challenge.duration_days) * 100);
  const stage = getStage(daysCompleted);

  const today = new Date();
  const startDate = new Date(enrollment.start_date + "T00:00:00");
  const diffMs = today.getTime() - startDate.getTime();
  const dayNumber = Math.min(Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1, 30);

  return (
    <Pressable onPress={onPress} style={[styles.activeCard, { backgroundColor: colors.surface }]}>
      <View style={[styles.activeCardHeader, { backgroundColor: challenge.color }]}>
        <ChallengeIcon icon={challenge.icon} color="#fff" size={28} />
        <View style={styles.activeCardHeaderText}>
          <Text style={[styles.activeCardTitle, { fontFamily: "Nunito_700Bold" }]} numberOfLines={1}>
            {challenge.title}
          </Text>
          <Text style={[styles.activeCardDay, { fontFamily: "Nunito_400Regular" }]}>
            Day {dayNumber} of {challenge.duration_days}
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
          style={[styles.progressFill, { width: `${pct}%`, backgroundColor: challenge.color }]}
        />
      </View>
      <Text style={[styles.activeDaysText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
        {daysCompleted}/{challenge.duration_days} days completed
      </Text>
    </Pressable>
  );
}

function ChallengeCard({ challenge, isEnrolled, onEnroll, onPress, index }) {
  const { colors } = useTheme();
  const categoryColors = {
    fitness: "#E53935",
    health: "#43A047",
    learning: "#8E24AA",
    mind: "#5E35B1",
    sleep: "#1565C0",
    nutrition: "#FB8C00",
    productivity: "#00897B",
  };
  const catColor = categoryColors[challenge.category] ?? Colors.primary;

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <Pressable onPress={onPress} style={[styles.challengeCard, { backgroundColor: colors.surface }]}>
        <View style={[styles.challengeIcon, { backgroundColor: challenge.color + "20" }]}>
          <ChallengeIcon icon={challenge.icon} color={challenge.color} size={26} />
        </View>
        <View style={styles.challengeInfo}>
          <Text style={[styles.challengeTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            {challenge.title}
          </Text>
          <View style={[styles.categoryBadge, { backgroundColor: catColor + "20" }]}>
            <Text style={[styles.categoryText, { color: catColor, fontFamily: "Nunito_600SemiBold" }]}>
              {challenge.category}
            </Text>
          </View>
          <Text
            style={[styles.challengeDesc, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}
            numberOfLines={2}
          >
            {challenge.description}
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
            style={[styles.joinBtn, { backgroundColor: challenge.color }]}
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

  const loadData = useCallback(async () => {
    const [challengeData, enrollmentData] = await Promise.all([
      getAllChallenges(),
      getChallengeEnrollments(),
    ]);
    setChallenges(challengeData);
    setEnrollments(enrollmentData);
    setLoading(false);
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
    const already = enrollments.some((e) => e.challenge_id === challengeId);
    if (already) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await enrollInChallenge(challengeId);
    await loadData();
    setActiveTab("active");
  };

  const isEnrolled = (challengeId) =>
    enrollments.some((e) => e.challenge_id === challengeId);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  const activeEnrollments = enrollments.map((e) => ({
    enrollment: e,
    challenge: challenges.find((c) => c.id === e.challenge_id),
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
            Active {enrollments.length > 0 ? `(${enrollments.length})` : ""}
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
            {challenges.map((challenge, i) => (
              <ChallengeCard
                key={challenge.id}
                challenge={challenge}
                isEnrolled={isEnrolled(challenge.id)}
                onEnroll={() => handleEnroll(challenge.id)}
                onPress={() => {
                  const enrollment = enrollments.find((e) => e.challenge_id === challenge.id);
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

// ... styles remain identical to your input ...