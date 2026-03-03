import React, { useState } from "react";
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
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { useHabits } from "@/context/HabitContext";
import { Colors, HABIT_COLORS } from "@/constants/colors";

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

function IconBtn({ icon, isSelected, onPress }: { icon: typeof ICONS[number]; isSelected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.iconBtn,
        isSelected ? { backgroundColor: Colors.primary, borderColor: Colors.primary } : { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {icon.set === "MaterialCommunityIcons" ? (
        <MaterialCommunityIcons
          name={icon.name as keyof typeof MaterialCommunityIcons.glyphMap}
          size={22}
          color={isSelected ? "#fff" : colors.textSecondary}
        />
      ) : (
        <Ionicons
          name={icon.name as keyof typeof Ionicons.glyphMap}
          size={22}
          color={isSelected ? "#fff" : colors.textSecondary}
        />
      )}
    </Pressable>
  );
}

const CATEGORIES = ["general", "health", "fitness", "mind", "sleep", "nutrition", "learning", "productivity", "social", "finance", "creativity"];
const FREQUENCIES = [
  { value: "daily", label: "Every Day" },
  { value: "weekly", label: "Weekly" },
  { value: "interval", label: "Every X Days" },
] as const;
const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function NewHabitScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { addHabit } = useHabits();

  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("star");
  const [selectedColor, setSelectedColor] = useState(Colors.primary);
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "interval">("daily");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [interval, setIntervalVal] = useState("2");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("general");
  const [saving, setSaving] = useState(false);

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Name required", "Please enter a habit name.");
      return;
    }
    setSaving(true);
    try {
      await addHabit({
        name: name.trim(),
        icon: selectedIcon,
        color: selectedColor,
        frequency,
        frequency_days: frequency === "weekly" ? JSON.stringify(selectedDays) : null,
        frequency_interval: frequency === "interval" ? parseInt(interval) || 2 : 1,
        reminder_time: null,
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

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          New Habit
        </Text>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={[styles.saveBtn, { backgroundColor: Colors.primary, opacity: saving ? 0.6 : 1 }]}
        >
          <Text style={[styles.saveBtnText, { fontFamily: "Nunito_700Bold" }]}>
            {saving ? "Saving..." : "Save"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Preview */}
        <View style={[styles.previewCard, { backgroundColor: selectedColor }]}>
          <View style={[styles.previewIcon, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            {(() => {
              const iconDef = ICONS.find((i) => i.id === selectedIcon);
              if (!iconDef) return null;
              if (iconDef.set === "MaterialCommunityIcons") {
                return (
                  <MaterialCommunityIcons
                    name={iconDef.name as keyof typeof MaterialCommunityIcons.glyphMap}
                    size={32}
                    color="#fff"
                  />
                );
              }
              return (
                <Ionicons
                  name={iconDef.name as keyof typeof Ionicons.glyphMap}
                  size={32}
                  color="#fff"
                />
              );
            })()}
          </View>
          <Text style={[styles.previewName, { fontFamily: "Nunito_800ExtraBold" }]}>
            {name || "Habit Name"}
          </Text>
        </View>

        {/* Name */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Read 20 minutes"
          placeholderTextColor={colors.textTertiary}
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text, fontFamily: "Nunito_400Regular" }]}
          maxLength={50}
        />

        {/* Icon */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Icon</Text>
        <View style={styles.iconGrid}>
          {ICONS.map((icon) => (
            <IconBtn
              key={icon.id}
              icon={icon}
              isSelected={selectedIcon === icon.id}
              onPress={() => {
                setSelectedIcon(icon.id);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            />
          ))}
        </View>

        {/* Color */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Color</Text>
        <View style={styles.colorRow}>
          {HABIT_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => {
                setSelectedColor(c);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                styles.colorDot,
                { backgroundColor: c },
                selectedColor === c && styles.colorDotSelected,
              ]}
            >
              {selectedColor === c && (
                <Ionicons name="checkmark" size={14} color="#fff" />
              )}
            </Pressable>
          ))}
        </View>

        {/* Frequency */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Frequency</Text>
        <View style={styles.freqRow}>
          {FREQUENCIES.map((f) => (
            <Pressable
              key={f.value}
              onPress={() => setFrequency(f.value)}
              style={[
                styles.freqBtn,
                { backgroundColor: colors.surface },
                frequency === f.value && { backgroundColor: Colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.freqText,
                  { fontFamily: "Nunito_600SemiBold" },
                  { color: frequency === f.value ? "#fff" : colors.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {frequency === "weekly" && (
          <>
            <Text style={[styles.sublabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              Select days
            </Text>
            <View style={styles.daysRow}>
              {WEEK_DAYS.map((day, i) => (
                <Pressable
                  key={day}
                  onPress={() => toggleDay(i)}
                  style={[
                    styles.dayBtn,
                    {
                      backgroundColor: selectedDays.includes(i) ? Colors.primary : colors.surface,
                      borderColor: selectedDays.includes(i) ? Colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: selectedDays.includes(i) ? "#fff" : colors.textSecondary, fontFamily: "Nunito_600SemiBold" },
                    ]}
                  >
                    {day[0]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {frequency === "interval" && (
          <>
            <Text style={[styles.sublabel, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
              Repeat every X days
            </Text>
            <TextInput
              value={interval}
              onChangeText={(t) => setIntervalVal(t.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
              style={[styles.input, { backgroundColor: colors.surface, color: colors.text, fontFamily: "Nunito_400Regular", width: 120 }]}
              maxLength={3}
            />
          </>
        )}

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
                  { backgroundColor: colors.surface },
                  category === cat && { backgroundColor: Colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.catText,
                    { fontFamily: "Nunito_600SemiBold" },
                    { color: category === cat ? "#fff" : colors.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Notes */}
        <Text style={[styles.label, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>Notes (optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Add a note or motivation..."
          placeholderTextColor={colors.textTertiary}
          multiline
          numberOfLines={3}
          style={[
            styles.input,
            styles.notesInput,
            { backgroundColor: colors.surface, color: colors.text, fontFamily: "Nunito_400Regular" },
          ]}
          maxLength={200}
        />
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
  previewCard: {
    borderRadius: 20,
    padding: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  previewIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  previewName: { fontSize: 20, color: "#fff", flex: 1 },
  label: { fontSize: 15, marginBottom: 10 },
  sublabel: { fontSize: 13, marginBottom: 8, marginTop: -4 },
  input: {
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  notesInput: { minHeight: 80, textAlignVertical: "top" },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  colorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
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
  freqRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  freqBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  freqText: { fontSize: 13 },
  daysRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },
  dayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  dayText: { fontSize: 12 },
  categoryRow: { flexDirection: "row", gap: 8, paddingRight: 16 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  catText: { fontSize: 13, textTransform: "capitalize" },
});
