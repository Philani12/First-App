import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useHabits } from "@/context/HabitContext";
import { Colors, HABIT_COLORS } from "@/constants/colors";
import {
  getCompletionsForHabit,
  getHabitStreak,
  HabitCompletion,
  formatDate,
  getTodayString,
} from "@/lib/database";

const ICONS = [
  { id: "water", set: "Ionicons", name: "water-outline" },
  { id: "fitness", set: "Ionicons", name: "fitness-outline" },
  { id: "book", set: "Ionicons", name: "book-outline" },
  { id: "brain", set: "MaterialCommunityIcons", name: "brain" },
  { id: "moon", set: "Ionicons", name: "moon-outline" },
  { id: "leaf", set: "Ionicons", name: "leaf-outline" },
  { id: "heart", set: "Ionicons", name: "heart-outline" },
  { id: "star", set: "Ionicons", name: "star-outline" },
  { id: "walk", set: "MaterialCommunityIcons", name: "walk" },
  { id: "edit", set: "Ionicons", name: "pencil-outline" },
  { id: "trophy", set: "Ionicons", name: "trophy-outline" },
  { id: "timer", set: "Ionicons", name: "timer-outline" },
  { id: "musical", set: "Ionicons", name: "musical-notes-outline" },
  { id: "code", set: "Ionicons", name: "code-slash-outline" },
  { id: "language", set: "MaterialCommunityIcons", name: "translate" },
  { id: "nutrition", set: "MaterialCommunityIcons", name: "food-apple-outline" },
  { id: "journal", set: "Ionicons", name: "journal-outline" },
  { id: "smile", set: "Ionicons", name: "happy-outline" },
  { id: "savings", set: "Ionicons", name: "cash-outline" },
  { id: "yoga", set: "MaterialCommunityIcons", name: "yoga" },
  { id: "sleep", set: "Ionicons", name: "bed-outline" },
  { id: "paint", set: "Ionicons", name: "color-palette-outline" },
  { id: "pill", set: "MaterialCommunityIcons", name: "pill" },
  { id: "weight", set: "MaterialCommunityIcons", name: "weight-lifter" },
] as const;

const CATEGORIES = ["general", "health", "fitness", "mind", "sleep", "nutrition", "learning", "productivity", "social", "finance", "creativity"];

export default function EditHabitScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { habits, editHabit, removeHabit } = useHabits();
  const { id } = useLocalSearchParams<{ id: string }>();

  const habit = habits.find((h) => h.id === id);

  const [name, setName] = useState(habit?.name ?? "");
  const [selectedIcon, setSelectedIcon] = useState(habit?.icon ?? "star");
  const [selectedColor, setSelectedColor] = useState(habit?.color ?? Colors.primary);
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "interval">(habit?.frequency ?? "daily");
  const [notes, setNotes] = useState(habit?.notes ?? "");
  const [category, setCategory] = useState(habit?.category ?? "general");
  const [saving, setSaving] = useState(false);
  const [streak, setStreak] = useState(0);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);

  useEffect(() => {
    if (!id) return;
    getHabitStreak(id).then(setStreak);
    const thirtyAgo = new Date();
    thirtyAgo.setDate(thirtyAgo.getDate() - 29);
    getCompletionsForHabit(
      id,
      formatDate(thirtyAgo),
      getTodayString()
    ).then(setCompletions);
  }, [id]);

  if (!habit) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: colors.text, fontFamily: "Nunito_400Regular" }}>Habit not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, fontFamily: "Nunito_600SemiBold", marginTop: 12 }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Name required", "Please enter a habit name.");
      return;
    }
    setSaving(true);
    try {
      await editHabit(id!, {
        name: name.trim(),
        icon: selectedIcon,
        color: selectedColor,
        frequency,
        notes: notes.trim(),
        category,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      Alert.alert("Error", "Failed to save habit.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Habit", `Delete "${habit.name}"? All completion history will be lost.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await removeHabit(id!);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          router.back();
        },
      },
    ]);
  };

  // Build 30-day calendar
  const today = new Date();
  const days30: { date: string; completed: boolean }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = formatDate(d);
    days30.push({
      date: dateStr,
      completed: completions.some((c) => c.completed_date === dateStr),
    });
  }

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Edit Habit
        </Text>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={[styles.saveBtn, { backgroundColor: Colors.primary, opacity: saving ? 0.6 : 1 }]}
        >
          <Text style={[styles.saveBtnText, { fontFamily: "Nunito_700Bold" }]}>
            {saving ? "..." : "Save"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Stats */}
        <View style={[styles.statsCard, { backgroundColor: selectedColor }]}>
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { fontFamily: "Nunito_800ExtraBold" }]}>{streak}</Text>
              <Text style={[styles.statLabel, { fontFamily: "Nunito_400Regular" }]}>Streak</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { fontFamily: "Nunito_800ExtraBold" }]}>{completions.length}</Text>
              <Text style={[styles.statLabel, { fontFamily: "Nunito_400Regular" }]}>Last 30 Days</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { fontFamily: "Nunito_800ExtraBold" }]}>
                {Math.round((completions.length / 30) * 100)}%
              </Text>
              <Text style={[styles.statLabel, { fontFamily: "Nunito_400Regular" }]}>Rate</Text>
            </View>
          </View>
        </View>

        {/* 30-day calendar */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>30-Day History</Text>
        <View style={[styles.calCard, { backgroundColor: colors.surface }]}>
          <View style={styles.calGrid}>
            {days30.map((day, i) => (
              <View
                key={day.date}
                style={[
                  styles.calCell,
                  { backgroundColor: day.completed ? selectedColor : colors.border },
                  day.date === getTodayString() && { borderWidth: 2, borderColor: selectedColor },
                ]}
              />
            ))}
          </View>
          <View style={styles.calLegend}>
            <View style={[styles.calCell, { backgroundColor: colors.border }]} />
            <Text style={[styles.calLegendText, { color: colors.textTertiary, fontFamily: "Nunito_400Regular" }]}>
              Miss
            </Text>
            <View style={[styles.calCell, { backgroundColor: selectedColor }]} />
            <Text style={[styles.calLegendText, { color: colors.textTertiary, fontFamily: "Nunito_400Regular" }]}>
              Done
            </Text>
          </View>
        </View>

        {/* Name */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text, fontFamily: "Nunito_400Regular" }]}
        />

        {/* Icon */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Icon</Text>
        <View style={styles.iconGrid}>
          {ICONS.map((icon) => (
            <Pressable
              key={icon.id}
              onPress={() => setSelectedIcon(icon.id)}
              style={[
                styles.iconBtn,
                selectedIcon === icon.id
                  ? { backgroundColor: Colors.primary, borderColor: Colors.primary }
                  : { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {icon.set === "MaterialCommunityIcons" ? (
                <MaterialCommunityIcons
                  name={icon.name as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={22}
                  color={selectedIcon === icon.id ? "#fff" : colors.textSecondary}
                />
              ) : (
                <Ionicons
                  name={icon.name as keyof typeof Ionicons.glyphMap}
                  size={22}
                  color={selectedIcon === icon.id ? "#fff" : colors.textSecondary}
                />
              )}
            </Pressable>
          ))}
        </View>

        {/* Color */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Color</Text>
        <View style={styles.colorRow}>
          {HABIT_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setSelectedColor(c)}
              style={[
                styles.colorDot,
                { backgroundColor: c },
                selectedColor === c && styles.colorDotSelected,
              ]}
            >
              {selectedColor === c && <Ionicons name="checkmark" size={14} color="#fff" />}
            </Pressable>
          ))}
        </View>

        {/* Category */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.catChip,
                  category === cat
                    ? { backgroundColor: Colors.primary }
                    : { backgroundColor: colors.surface },
                ]}
              >
                <Text style={[styles.catText, { fontFamily: "Nunito_600SemiBold", color: category === cat ? "#fff" : colors.textSecondary }]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Notes */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Notes</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          style={[styles.input, styles.notesInput, { backgroundColor: colors.surface, color: colors.text, fontFamily: "Nunito_400Regular" }]}
        />

        {/* Delete */}
        <Pressable
          onPress={handleDelete}
          style={[styles.deleteBtn, { backgroundColor: "#FF1744" + "15", borderColor: "#FF1744" }]}
        >
          <Ionicons name="trash-outline" size={18} color="#FF1744" />
          <Text style={[styles.deleteBtnText, { fontFamily: "Nunito_700Bold" }]}>Delete Habit</Text>
        </Pressable>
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
  headerTitle: { fontSize: 20 },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  saveBtnText: { color: "#fff", fontSize: 15 },
  content: { paddingHorizontal: 16 },
  statsCard: { borderRadius: 20, padding: 20, marginBottom: 24 },
  statRow: { flexDirection: "row" },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 28, color: "#fff" },
  statLabel: { fontSize: 12, color: "rgba(255,255,255,0.85)", marginTop: 4 },
  calCard: { borderRadius: 16, padding: 16, marginBottom: 24 },
  calGrid: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginBottom: 10 },
  calCell: { width: 14, height: 14, borderRadius: 3 },
  calLegend: { flexDirection: "row", alignItems: "center", gap: 4 },
  calLegendText: { fontSize: 11, marginRight: 8 },
  label: { fontSize: 15, marginBottom: 10 },
  input: { borderRadius: 14, padding: 14, fontSize: 16, marginBottom: 20 },
  notesInput: { minHeight: 80, textAlignVertical: "top" },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  colorDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  categoryRow: { flexDirection: "row", gap: 8, paddingRight: 16 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  catText: { fontSize: 13, textTransform: "capitalize" },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginTop: 8,
  },
  deleteBtnText: { color: "#FF1744", fontSize: 15 },
});
