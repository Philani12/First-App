import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { Colors } from "@/constants/colors";
import { getDatabase } from "@/lib/database";

function SettingRow({ icon, label, subtitle, onPress, right }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.settingRow, { backgroundColor: colors.surface }]}>
      <View style={[styles.settingIcon, { backgroundColor: Colors.primary + "20" }]}>
        <Ionicons name={icon} size={18} color={Colors.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: colors.text, fontFamily: "Nunito_600SemiBold" }]}>
          {label}
        </Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, themeMode, setThemeMode } = useTheme();
  const [notifEnabled, setNotifEnabled] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const handleTheme = (mode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setThemeMode(mode); };

  const handleClearData = () => {
    Alert.alert(
      "Clear All Data",
      "This will permanently delete all your habits, completions, challenges, and tasks. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              const db = await getDatabase();
              // Executing raw SQL to reset the app state
              await db.execAsync(`
                DELETE FROM habit_completions;
                DELETE FROM challenge_completions;
                DELETE FROM challenge_enrollments;
                DELETE FROM habits;
                DELETE FROM todos;
                DELETE FROM goals;
                DELETE FROM focus_sessions;
              `);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              Alert.alert("Done", "All data has been cleared.");
              router.back();
            } catch (e) {
              Alert.alert("Error", "Failed to clear data.");}
          },
        },
      ]
    );
  };

  const themeOptions = [
    { mode: "light", label: "Light", icon: "sunny-outline" },
    { mode: "dark", label: "Dark", icon: "moon-outline" },
    { mode: "system", label: "System", icon: "phone-portrait-outline" },];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Settings
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding + 40 }]}
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(0)}>
          <Text style={[styles.section, { color: colors.textSecondary, fontFamily: "Nunito_700Bold" }]}>
            APPEARANCE
          </Text>
          <View style={[styles.themeCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.themeTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
              Theme
            </Text>
            <View style={styles.themeRow}>
              {themeOptions.map((opt) => (
                <Pressable
                  key={opt.mode}
                  onPress={() => handleTheme(opt.mode)}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor:
                        themeMode === opt.mode ? Colors.primary : colors.background,
                    },]}>
                  <Ionicons
                    name={opt.icon}
                    size={20}
                    color={themeMode === opt.mode ? "#fff" : colors.textSecondary}/>
                  <Text
                    style={[
                      styles.themeBtnText,
                      { color: themeMode === opt.mode ? "#fff" : colors.textSecondary, fontFamily: "Nunito_600SemiBold" },]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60)}>
          <Text style={[styles.section, { color: colors.textSecondary, fontFamily: "Nunito_700Bold" }]}>
            NOTIFICATIONS
          </Text>
          <SettingRow
            icon="notifications-outline"
            label="Daily Reminders"
            subtitle="Get reminded to complete your habits"
            onPress={() => setNotifEnabled(!notifEnabled)}
            right={
              <Switch
                value={notifEnabled}
                onValueChange={(v) => {
                  setNotifEnabled(v);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);}}
                trackColor={{ false: colors.border, true: Colors.primary }}
                thumbColor="#fff"/>
            }/>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140)}>
          <Text style={[styles.section, { color: colors.textSecondary, fontFamily: "Nunito_700Bold" }]}>
            DATA
          </Text>
          <Pressable
            onPress={handleClearData}
            style={[styles.dangerBtn, { borderColor: "#FF1744", backgroundColor: "#FF1744" + "10" }]}>
            <Ionicons name="trash-outline" size={18} color="#FF1744" />
            <Text style={[styles.dangerText, { fontFamily: "Nunito_700Bold" }]}>
              Clear All Data
            </Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(180)} style={styles.branding}>
          <View style={[styles.brandIcon, { backgroundColor: Colors.primary }]}>
            <Ionicons name="checkmark-circle" size={28} color="#fff" />
          </View>
          <Text style={[styles.brandName, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
            HabitFlow
          </Text>
          <Text style={[styles.brandTagline, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
            Build better habits, one day at a time.
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeBtn: { padding: 4 },
  headerTitle: { fontSize: 24 },
  content: { paddingHorizontal: 16 },
  section: { fontSize: 11, marginBottom: 10, marginLeft: 4, letterSpacing: 0.8 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    gap: 12,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingContent: { flex: 1 },
  settingLabel: { fontSize: 15 },
  settingSubtitle: { fontSize: 12, marginTop: 2 },
  themeCard: { borderRadius: 16, padding: 16, marginBottom: 16 },
  themeTitle: { fontSize: 15, marginBottom: 12 },
  themeRow: { flexDirection: "row", gap: 8 },
  themeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    gap: 4,
  },
  themeBtnText: { fontSize: 12 },
  dangerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 24,
  },
  dangerText: { color: "#FF1744", fontSize: 15 },
  branding: { alignItems: "center", paddingVertical: 24, gap: 8 },
  brandIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  brandName: { fontSize: 22 },
  brandTagline: { fontSize: 14, textAlign: "center" },
});