import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  FadeInDown,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { Colors } from "@/constants/colors";
import { saveFocusSession, getFocusStats } from "@/lib/database";

const MODES = [
  { label: "Focus", value: 25, icon: "timer-outline" },
  { label: "Short Break", value: 5, icon: "cafe-outline" },
  { label: "Long Break", value: 15, icon: "bed-outline" },
];

const PRESETS = [
  { work: 25, short: 5, long: 15 },
  { work: 45, short: 10, long: 20 },
  { work: 52, short: 17, long: 25 },
  { work: 90, short: 30, long: 45 },
];

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function CircularTimer({ progress, size, color, children }) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          position: "absolute",
          width: size - strokeWidth * 2,
          height: size - strokeWidth * 2,
          borderRadius: (size - strokeWidth * 2) / 2,
          borderWidth: strokeWidth,
          borderColor: color + "25",
        }}
      />
      <View
        style={{
          position: "absolute",
          width: size - strokeWidth * 2,
          height: size - strokeWidth * 2,
          borderRadius: (size - strokeWidth * 2) / 2,
          borderWidth: strokeWidth,
          borderColor: color,
          borderStyle: "dashed",
          opacity: progress > 0 ? 1 : 0,
        }}
      />
      {children}
    </View>
  );
}

export default function FocusScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const [workDuration, setWorkDuration] = useState(25);
  const [shortBreak, setShortBreak] = useState(5);
  const [longBreak, setLongBreak] = useState(15);
  const [selectedMode, setSelectedMode] = useState(0); // 0=work, 1=short, 2=long
  const [timerState, setTimerState] = useState("idle");
  const [secondsLeft, setSecondsLeft] = useState(workDuration * 60);
  const [sessionCount, setSessionCount] = useState(0);
  const [stats, setStats] = useState({ total_sessions: 0, total_minutes: 0, today_sessions: 0 });
  const [sessionStartTime, setSessionStartTime] = useState(null);

  const intervalRef = useRef(null);

  const totalSeconds =
    selectedMode === 0
      ? workDuration * 60
      : selectedMode === 1
      ? shortBreak * 60
      : longBreak * 60;

  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;

  const pulseScale = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  useEffect(() => {
    getFocusStats().then(setStats);
  }, []);

  useEffect(() => {
    if (timerState === "running") {
      pulseScale.value = withRepeat(
        withTiming(1.02, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulseScale.value = withSpring(1);
    }
  }, [timerState]);

  useEffect(() => {
    if (timerState === "running") {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerState]);

  const handleTimerComplete = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimerState("idle");

    if (selectedMode === 0 && sessionStartTime) {
      const completedSession = {
        duration_minutes: workDuration,
        break_duration_minutes: shortBreak,
        session_type: "work",
        started_at: sessionStartTime,
        completed_at: Date.now(),
        is_completed: 1,
      };
      await saveFocusSession(completedSession);
      setSessionCount((prev) => prev + 1);
      const newStats = await getFocusStats();
      setStats(newStats);
    }

    setSessionStartTime(null);
    setSecondsLeft(totalSeconds);
  }, [selectedMode, sessionStartTime, workDuration, shortBreak, totalSeconds]);

  const handleStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimerState("running");
    setSessionStartTime(Date.now());
  };

  const handlePause = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimerState("paused");
  };

  const handleResume = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimerState("running");
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setTimerState("idle");
    setSessionStartTime(null);
    setSecondsLeft(
      selectedMode === 0
        ? workDuration * 60
        : selectedMode === 1
        ? shortBreak * 60
        : longBreak * 60
    );
  };

  const handleModeChange = (idx) => {
    if (timerState !== "idle") return;
    setSelectedMode(idx);
    const newSec =
      idx === 0 ? workDuration * 60 : idx === 1 ? shortBreak * 60 : longBreak * 60;
    setSecondsLeft(newSec);
  };

  const modeColor =
    selectedMode === 0 ? Colors.primary : selectedMode === 1 ? "#1E88E5" : "#43A047";

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPadding + 12, paddingBottom: bottomPadding + 120 }]}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Animated.View entering={FadeInDown.delay(0)}>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Focus
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60)}>
        <View style={[styles.modeRow, { backgroundColor: colors.surface }]}>
          {MODES.map((mode, i) => (
            <Pressable
              key={mode.label}
              onPress={() => handleModeChange(i)}
              style={[
                styles.modeBtn,
                selectedMode === i && { backgroundColor: modeColor },
              ]}
            >
              <Text
                style={[
                  styles.modeBtnText,
                  { fontFamily: "Nunito_600SemiBold" },
                  selectedMode === i
                    ? { color: "#fff" }
                    : { color: colors.textSecondary },
                ]}
              >
                {mode.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120)} style={styles.timerSection}>
        <Animated.View style={[pulseStyle, styles.timerWrapper]}>
          <View
            style={[
              styles.timerRing,
              {
                borderColor: modeColor + "30",
                backgroundColor: modeColor + "08",
              },
            ]}
          >
            <View
              style={[
                styles.timerInner,
                { backgroundColor: colors.background },
              ]}
            >
              <Text
                style={[
                  styles.timerText,
                  { color: colors.text, fontFamily: "Nunito_800ExtraBold" },
                ]}
              >
                {formatTime(secondsLeft)}
              </Text>
              <Text
                style={[
                  styles.timerLabel,
                  { color: colors.textSecondary, fontFamily: "Nunito_400Regular" },
                ]}
              >
                {MODES[selectedMode].label}
              </Text>
            </View>
          </View>

          {progress > 0 && (
            <View
              style={[
                styles.progressArc,
                {
                  borderColor: modeColor,
                  borderTopColor: progress > 0 ? modeColor : "transparent",
                  borderRightColor: progress > 0.25 ? modeColor : "transparent",
                  borderBottomColor: progress > 0.5 ? modeColor : "transparent",
                  borderLeftColor: progress > 0.75 ? modeColor : "transparent",
                },
              ]}
            />
          )}
        </Animated.View>

        <View style={styles.sessionDots}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.sessionDot,
                {
                  backgroundColor: i < sessionCount % 4 ? modeColor : colors.border,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.sessionText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
          Session {(sessionCount % 4) + 1} of 4
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(180)} style={styles.controls}>
        <Pressable onPress={handleReset} style={[styles.controlBtn, { backgroundColor: colors.surface }]}>
          <Ionicons name="refresh" size={22} color={colors.textSecondary} />
        </Pressable>

        {timerState === "idle" || timerState === "paused" ? (
          <Pressable
            onPress={timerState === "idle" ? handleStart : handleResume}
            style={[styles.playBtn, { backgroundColor: modeColor }]}
          >
            <Ionicons name="play" size={32} color="#fff" />
          </Pressable>
        ) : (
          <Pressable
            onPress={handlePause}
            style={[styles.playBtn, { backgroundColor: modeColor }]}
          >
            <Ionicons name="pause" size={32} color="#fff" />
          </Pressable>
        )}

        <Pressable
          onPress={() => {
            if (timerState !== "idle") return;
            const nextMode = (selectedMode + 1) % 3;
            handleModeChange(nextMode);
          }}
          style={[styles.controlBtn, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="play-skip-forward-outline" size={22} color={colors.textSecondary} />
        </Pressable>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(240)}>
        <View style={[styles.statsCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.statsTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            Focus Stats
          </Text>
          <div style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: modeColor, fontFamily: "Nunito_800ExtraBold" }]}>
                {stats.today_sessions}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Today
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: modeColor, fontFamily: "Nunito_800ExtraBold" }]}>
                {stats.total_sessions}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Total
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: modeColor, fontFamily: "Nunito_800ExtraBold" }]}>
                {stats.total_minutes}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                Minutes
              </Text>
            </View>
          </div>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300)}>
        <Text style={[styles.presetsTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
          Duration Presets
        </Text>
        <View style={styles.presetGrid}>
          {PRESETS.map((preset, i) => (
            <Pressable
              key={i}
              disabled={timerState !== "idle"}
              onPress={() => {
                setWorkDuration(preset.work);
                setShortBreak(preset.short);
                setLongBreak(preset.long);
                setSecondsLeft(
                  selectedMode === 0
                    ? preset.work * 60
                    : selectedMode === 1
                    ? preset.short * 60
                    : preset.long * 60
                );
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                styles.presetChip,
                { backgroundColor: colors.surface },
                workDuration === preset.work && { borderColor: modeColor, borderWidth: 2 },
              ]}
            >
              <Text style={[styles.presetMain, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
                {preset.work}min
              </Text>
              <Text style={[styles.presetSub, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                +{preset.short}m break
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

// ... styles are the same ...