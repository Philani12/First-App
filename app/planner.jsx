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
} from "@/lib/database";

function TodoItem({ todo, onToggle, onDelete }) {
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

function GoalCard({ goal, onUpdateProgress, onDelete }) {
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
  
  const [tab, setTab] = useState("tasks");
  const [todos, setTodos] = useState([]);
  const [goals, setGoals] = useState([]);
  
  // Modal Visibility
  const [showAddTodo, setShowAddTodo] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  
  // New Todo State
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [newTodoPriority, setNewTodoPriority] = useState(1);
  const [newTodoCategory, setNewTodoCategory] = useState("daily");
  
  // New Goal State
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

  const handleToggleTodo = async (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleTodo(id);
    await loadData();
  };

  const handleDeleteTodo = async (id) => {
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

  const handleUpdateGoal = async (id, value) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateGoalProgress(id, value);
    await loadData();
  };

  const handleDeleteGoal = async (id) => {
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
      <View style={[styles.header, { paddingTop: topPadding + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Nunito_800ExtraBold" }]}>
          Planner
        </Text>
        <Pressable
          onPress={() => (tab === "tasks" ? setShowAddTodo(true) : setShowAddGoal(true))}
          style={[styles.addBtn, { backgroundColor: Colors.primary }]}>
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      <View style={[styles.tabRow, { backgroundColor: colors.surface }]}>
        {["tasks", "goals"].map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}>
            <Text
              style={[
                styles.tabText,
                { fontFamily: tab === t ? "Nunito_700Bold" : "Nunito_400Regular" },
                { color: tab === t ? Colors.primary : colors.textSecondary },
              ]}>
              {t === "tasks" ? `Tasks (${pendingTodos.length})` : `Goals (${goals.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: bottomPadding + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {tab === "tasks" ? (
          <>
            {todos.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="list-outline" size={52} color={colors.textTertiary} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Nunito_700Bold" }]}>
                  No tasks yet
                </Text>
              </View>
            ) : (
              <>
                {pendingTodos.map((todo) => (
                  <TodoItem key={todo.id} todo={todo} onToggle={() => handleToggleTodo(todo.id)} onDelete={() => handleDeleteTodo(todo.id)} />
                ))}
                {completedTodos.length > 0 && (
                   <Text style={[styles.groupLabel, { color: "#4CAF50", marginTop: 16 }]}>Completed</Text>
                )}
                {completedTodos.map((todo) => (
                  <TodoItem key={todo.id} todo={todo} onToggle={() => handleToggleTodo(todo.id)} onDelete={() => handleDeleteTodo(todo.id)} />
                ))}
              </>
            )}
          </>
        ) : (
          goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onUpdateProgress={(val) => handleUpdateGoal(goal.id, val)} onDelete={() => handleDeleteGoal(goal.id)} />
          ))
        )}
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { fontSize: 24 },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tabRow: { flexDirection: "row", marginHorizontal: 16, borderRadius: 12, marginBottom: 16, overflow: "hidden" },
  tab: { flex: 1, paddingVertical: 12, alignItems: "center" },
  tabText: { fontSize: 15, textTransform: 'capitalize' },
  list: { paddingHorizontal: 16 },
  todoCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, marginBottom: 8, padding: 14, gap: 12 },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  goalCard: { borderRadius: 16, padding: 16, marginBottom: 12 },
  goalBarBg: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  goalBarFill: { height: 8, borderRadius: 4 },
  progressBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingTop: 60 },
});