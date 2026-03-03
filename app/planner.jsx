import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Alert,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/context/ThemeContext";
import { Colors, HABIT_COLORS } from "@/constants/colors";
import {
  getAllTodos,
  createTodo,
  toggleTodo,
  deleteTodo,
  getAllGoals,
  createGoal,
  updateGoalProgress,
  deleteGoal,
  Todo,
  Goal,
} from "@/lib/database";

type TabType = "tasks" | "goals";

function TodoItem({ todo, onToggle, onDelete }: { todo: Todo; onToggle: () => void; onDelete: () => void }) {
  const { colors } = useTheme();
  const priorityColors = ["#9E9E9E", "#1E88E5", "#FB8C00", "#E53935"];
  const priorityColor = priorityColors[todo.priority] ?? Colors.primary;

  return (
    <Animated.View layout={Layout.springify()}>
      <View style={[styles.todoCard, { backgroundColor: colors.surface }]}>
        <Pressable onPress={onToggle} style={styles.todoCheckArea}>
          <View
            style={[
              styles.checkbox,
              todo.is_completed
                ? { backgroundColor: Colors.primary, borderColor: Colors.primary }
                : { backgroundColor: "transparent", borderColor: colors.border },
            ]}
          >
            {!!todo.is_completed && <Ionicons name="checkmark" size={13} color="#fff" />}
          </View>
        </Pressable>
        <View style={styles.todoContent}>
          <Text
            style={[
              styles.todoTitle,
              { color: colors.text, fontFamily: "Nunito_600SemiBold" },
              !!todo.is_completed && { textDecorationLine: "line-through", color: colors.textTertiary },
            ]}
          >
            {todo.title}
          </Text>
          <View style={styles.todoMeta}>
            <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
            <Text style={[styles.todoCategory, { color: colors.textTertiary, fontFamily: "Nunito_400Regular" }]}>
              {todo.category}
            </Text>
          </View>
        </View>
        <Pressable onPress={onDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={16} color={colors.textTertiary} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

function GoalCard({ goal, onUpdateProgress, onDelete }: {
  goal: Goal;
  onUpdateProgress: (value: number) => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const pct = Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));

  return (
    <Animated.View layout={Layout.springify()}>
      <View style={[styles.goalCard, { backgroundColor: colors.surface }]}>
        <View style={styles.goalHeader}>
          <View style={[styles.goalDot, { backgroundColor: goal.color }]} />
          <Text style={[styles.goalTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
            {goal.title}
          </Text>
          <Pressable onPress={onDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color={colors.textTertiary} />
          </Pressable>
        </View>
        {goal.description ? (
          <Text style={[styles.goalDesc, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
            {goal.description}
          </Text>
        ) : null}
        <View style={styles.goalProgress}>
          <View style={[styles.goalBarBg, { backgroundColor: colors.border }]}>
            <View style={[styles.goalBarFill, { width: `${pct}%`, backgroundColor: goal.color }]} />
          </View>
          <Text style={[styles.goalPct, { color: goal.color, fontFamily: "Nunito_700Bold" }]}>
            {pct}%
          </Text>
        </View>
        <View style={styles.goalBottom}>
          <Text style={[styles.goalValues, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
            {goal.current_value} / {goal.target_value} {goal.unit}
          </Text>
          <View style={styles.goalActions}>
            <Pressable
              onPress={() => onUpdateProgress(Math.max(0, goal.current_value - 1))}
              style={[styles.progressBtn, { backgroundColor: colors.border }]}
            >
              <Ionicons name="remove" size={16} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => onUpdateProgress(Math.min(goal.target_value, goal.current_value + 1))}
              style={[styles.progressBtn, { backgroundColor: goal.color }]}
            >
              <Ionicons name="add" size={16} color="#fff" />
            </Pressable>
          </View>
        </View>
        {!!goal.is_completed && (
          <View style={styles.completedBadge}>
            <Ionicons name="checkmark-circle" size={14} color="#4CAF50" />
            <Text style={[styles.completedText, { fontFamily: "Nunito_600SemiBold" }]}>Completed!</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

export default function PlannerScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [tab, setTab] = useState<TabType>("tasks");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showAddTodo, setShowAddTodo] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [newTodoPriority, setNewTodoPriority] = useState(1);
  const [newTodoCategory, setNewTodoCategory] = useState("daily");
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [newGoalDesc, setNewGoalDesc] = useState("");
  const [newGoalTarget, setNewGoalTarget] = useState("100");
  const [newGoalUnit, setNewGoalUnit] = useState("");
  const [newGoalColor, setNewGoalColor] = useState(Colors.primary);

  const loadData = useCallback(async () => {
    const [todoData, goalData] = await Promise.all([getAllTodos(), getAllGoals()]);
    setTodos(todoData);
    setGoals(goalData);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim()) return;
    await createTodo({
      title: newTodoTitle.trim(),
      is_completed: 0,
      due_date: null,
      priority: newTodoPriority,
      category: newTodoCategory,
      habit_id: null,
      completed_at: null,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNewTodoTitle("");
    setShowAddTodo(false);
    await loadData();
  };

  const handleAddGoal = async () => {
    if (!newGoalTitle.trim()) return;
    const target = parseFloat(newGoalTarget) || 100;
    await createGoal({
      title: newGoalTitle.trim(),
      description: newGoalDesc.trim(),
      target_value: target,
      current_value: 0,
      unit: newGoalUnit.trim(),
      due_date: null,
      category: "personal",
      color: newGoalColor,
      is_completed: 0,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNewGoalTitle("");
    setNewGoalDesc("");
    setNewGoalTarget("100");
    setNewGoalUnit("");
    setShowAddGoal(false);
    await loadData();
  };

  const handleToggleTodo = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleTodo(id);
    await loadData();
  };

  const handleDeleteTodo = async (id: string) => {
    Alert.alert("Delete Task", "Remove this task?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteTodo(id);
          await loadData();
        },
      },
    ]);
  };

  const handleUpdateGoal = async (id: string, value: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateGoalProgress(id, value);
    await loadData();
  };

  const handleDeleteGoal = async (id: string) => {
    Alert.alert("Delete Goal", "Remove this goal?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteGoal(id);
          await loadData();
        },
      },
    ]);
  };

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;
  const priorityLabels = ["None", "Low", "Medium", "High"];
  const todoCategories = ["daily", "weekly", "monthly", "work", "personal", "health"];

  const pendingTodos = todos.filter((t) => !t.is_completed);
  const completedTodos = todos.filter((t) => !!t.is_completed);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Planner
        </Text>
        <Pressable
          onPress={() => (tab === "tasks" ? setShowAddTodo(true) : setShowAddGoal(true))}
          style={[styles.addBtn, { backgroundColor: Colors.primary }]}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={[styles.tabRow, { backgroundColor: colors.surface }]}>
        {(["tasks", "goals"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}
          >
            <Text
              style={[
                styles.tabText,
                { fontFamily: tab === t ? "Nunito_700Bold" : "Nunito_400Regular" },
                { color: tab === t ? Colors.primary : colors.textSecondary },
              ]}
            >
              {t === "tasks" ? `Tasks (${pendingTodos.length})` : `Goals (${goals.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: bottomPadding + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {tab === "tasks" ? (
          <>
            {todos.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="list-outline" size={52} color={colors.textTertiary} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
                  No tasks yet
                </Text>
                <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  Tap + to add your first task
                </Text>
              </View>
            ) : (
              <>
                {pendingTodos.length > 0 && (
                  <>
                    <Text style={[styles.groupLabel, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
                      To Do ({pendingTodos.length})
                    </Text>
                    {pendingTodos.map((todo) => (
                      <TodoItem
                        key={todo.id}
                        todo={todo}
                        onToggle={() => handleToggleTodo(todo.id)}
                        onDelete={() => handleDeleteTodo(todo.id)}
                      />
                    ))}
                  </>
                )}
                {completedTodos.length > 0 && (
                  <>
                    <Text style={[styles.groupLabel, { color: "#4CAF50", fontFamily: "Nunito_600SemiBold", marginTop: 16 }]}>
                      Done ({completedTodos.length})
                    </Text>
                    {completedTodos.map((todo) => (
                      <TodoItem
                        key={todo.id}
                        todo={todo}
                        onToggle={() => handleToggleTodo(todo.id)}
                        onDelete={() => handleDeleteTodo(todo.id)}
                      />
                    ))}
                  </>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {goals.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="flag-outline" size={52} color={colors.textTertiary} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
                  No goals yet
                </Text>
                <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: "Nunito_400Regular" }]}>
                  Set a goal to track your progress
                </Text>
              </View>
            ) : (
              goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onUpdateProgress={(val) => handleUpdateGoal(goal.id, val)}
                  onDelete={() => handleDeleteGoal(goal.id)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Add Todo Modal */}
      <Modal visible={showAddTodo} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
              New Task
            </Text>
            <TextInput
              value={newTodoTitle}
              onChangeText={setNewTodoTitle}
              placeholder="Task title..."
              placeholderTextColor={colors.textTertiary}
              autoFocus
              style={[styles.modalInput, { backgroundColor: colors.background, color: colors.text, fontFamily: "Nunito_400Regular" }]}
            />
            <Text style={[styles.modalLabel, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
              Priority
            </Text>
            <View style={styles.priorityRow}>
              {[0, 1, 2, 3].map((p) => {
                const pColors = ["#9E9E9E", "#1E88E5", "#FB8C00", "#E53935"];
                return (
                  <Pressable
                    key={p}
                    onPress={() => setNewTodoPriority(p)}
                    style={[
                      styles.priorityBtn,
                      { backgroundColor: newTodoPriority === p ? pColors[p] : colors.background },
                    ]}
                  >
                    <Text style={[styles.priorityText, { fontFamily: "Nunito_600SemiBold", color: newTodoPriority === p ? "#fff" : colors.textSecondary }]}>
                      {priorityLabels[p]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.modalLabel, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
              Category
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={styles.catRow}>
                {todoCategories.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setNewTodoCategory(cat)}
                    style={[
                      styles.catChip,
                      { backgroundColor: newTodoCategory === cat ? Colors.primary : colors.background },
                    ]}
                  >
                    <Text style={[styles.catText, { fontFamily: "Nunito_600SemiBold", color: newTodoCategory === cat ? "#fff" : colors.textSecondary }]}>
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAddTodo(false)} style={[styles.cancelBtn, { backgroundColor: colors.background }]}>
                <Text style={[styles.cancelText, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable onPress={handleAddTodo} style={[styles.confirmBtn, { backgroundColor: Colors.primary }]}>
                <Text style={[styles.confirmText, { fontFamily: "Nunito_700Bold" }]}>Add Task</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Goal Modal */}
      <Modal visible={showAddGoal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
              New Goal
            </Text>
            <TextInput
              value={newGoalTitle}
              onChangeText={setNewGoalTitle}
              placeholder="Goal title..."
              placeholderTextColor={colors.textTertiary}
              autoFocus
              style={[styles.modalInput, { backgroundColor: colors.background, color: colors.text, fontFamily: "Nunito_400Regular" }]}
            />
            <TextInput
              value={newGoalDesc}
              onChangeText={setNewGoalDesc}
              placeholder="Description (optional)"
              placeholderTextColor={colors.textTertiary}
              style={[styles.modalInput, { backgroundColor: colors.background, color: colors.text, fontFamily: "Nunito_400Regular" }]}
            />
            <View style={styles.goalInputRow}>
              <TextInput
                value={newGoalTarget}
                onChangeText={(t) => setNewGoalTarget(t.replace(/[^0-9.]/g, ""))}
                placeholder="Target"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                style={[styles.modalInput, { backgroundColor: colors.background, color: colors.text, fontFamily: "Nunito_400Regular", flex: 1 }]}
              />
              <TextInput
                value={newGoalUnit}
                onChangeText={setNewGoalUnit}
                placeholder="Unit (km, pages...)"
                placeholderTextColor={colors.textTertiary}
                style={[styles.modalInput, { backgroundColor: colors.background, color: colors.text, fontFamily: "Nunito_400Regular", flex: 1 }]}
              />
            </View>
            <Text style={[styles.modalLabel, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
              Color
            </Text>
            <View style={styles.colorRow}>
              {HABIT_COLORS.slice(0, 8).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setNewGoalColor(c)}
                  style={[styles.colorDot, { backgroundColor: c }, newGoalColor === c && styles.colorDotSelected]}
                >
                  {newGoalColor === c && <Ionicons name="checkmark" size={12} color="#fff" />}
                </Pressable>
              ))}
            </View>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAddGoal(false)} style={[styles.cancelBtn, { backgroundColor: colors.background }]}>
                <Text style={[styles.cancelText, { color: colors.textSecondary, fontFamily: "Nunito_600SemiBold" }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable onPress={handleAddGoal} style={[styles.confirmBtn, { backgroundColor: Colors.primary }]}>
                <Text style={[styles.confirmText, { fontFamily: "Nunito_700Bold" }]}>Add Goal</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tabRow: { flexDirection: "row", marginHorizontal: 16, borderRadius: 12, marginBottom: 16, overflow: "hidden" },
  tab: { flex: 1, paddingVertical: 12, alignItems: "center" },
  tabText: { fontSize: 15 },
  list: { paddingHorizontal: 16 },
  groupLabel: { fontSize: 13, marginBottom: 8, marginLeft: 4 },
  todoCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    marginBottom: 8,
    padding: 14,
    gap: 12,
  },
  todoCheckArea: { padding: 2 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  todoContent: { flex: 1 },
  todoTitle: { fontSize: 15, marginBottom: 3 },
  todoMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  priorityDot: { width: 6, height: 6, borderRadius: 3 },
  todoCategory: { fontSize: 11, textTransform: "capitalize" },
  deleteBtn: { padding: 6 },
  goalCard: { borderRadius: 16, padding: 16, marginBottom: 12 },
  goalHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  goalDot: { width: 10, height: 10, borderRadius: 5 },
  goalTitle: { flex: 1, fontSize: 16 },
  goalDesc: { fontSize: 13, marginBottom: 10, lineHeight: 18 },
  goalProgress: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  goalBarBg: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  goalBarFill: { height: 8, borderRadius: 4 },
  goalPct: { fontSize: 14, width: 36, textAlign: "right" },
  goalBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalValues: { fontSize: 13 },
  goalActions: { flexDirection: "row", gap: 8 },
  progressBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  completedBadge: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 },
  completedText: { fontSize: 12, color: "#4CAF50" },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 20 },
  emptyText: { fontSize: 15, textAlign: "center" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: "#D0D0D0",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 22, marginBottom: 16 },
  modalInput: {
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  goalInputRow: { flexDirection: "row", gap: 10 },
  modalLabel: { fontSize: 14, marginBottom: 8 },
  priorityRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  priorityBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: "center" },
  priorityText: { fontSize: 12 },
  catRow: { flexDirection: "row", gap: 8, paddingRight: 16 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  catText: { fontSize: 13, textTransform: "capitalize" },
  colorRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  colorDot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  colorDotSelected: { borderWidth: 3, borderColor: "#fff" },
  modalActions: { flexDirection: "row", gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  cancelText: { fontSize: 15 },
  confirmBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  confirmText: { color: "#fff", fontSize: 15 },
});
