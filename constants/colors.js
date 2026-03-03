const PRIMARY = "#E53935";
const PRIMARY_DARK = "#C62828";
const ACCENT = "#FF6F60";

export const Colors = {
  primary: PRIMARY,
  primaryDark: PRIMARY_DARK,
  accent: ACCENT,

  light: {
    background: "#F7F7F7",
    surface: "#FFFFFF",
    surfaceElevated: "#FFFFFF",
    text: "#1A1A1A",
    textSecondary: "#6B6B6B",
    textTertiary: "#ABABAB",
    border: "#EFEFEF",
    divider: "#F0F0F0",
    tint: PRIMARY,
    tabIconDefault: "#C0C0C0",
    tabIconSelected: PRIMARY,
    success: "#4CAF50",
    warning: "#FF9800",
    info: "#2196F3",
    card: "#FFFFFF",
    cardShadow: "rgba(0,0,0,0.06)",
  },

  dark: {
    background: "#0F0F0F",
    surface: "#1A1A1A",
    surfaceElevated: "#242424",
    text: "#F5F5F5",
    textSecondary: "#A0A0A0",
    textTertiary: "#606060",
    border: "#2A2A2A",
    divider: "#2A2A2A",
    tint: PRIMARY,
    tabIconDefault: "#555555",
    tabIconSelected: PRIMARY,
    success: "#4CAF50",
    warning: "#FF9800",
    info: "#2196F3",
    card: "#1A1A1A",
    cardShadow: "rgba(0,0,0,0.3)",
  },
};

export const HABIT_COLORS = [
  "#E53935", "#D81B60", "#8E24AA", "#5E35B1",
  "#1E88E5", "#00ACC1", "#00897B", "#43A047",
  "#F4511E", "#FB8C00", "#FDD835", "#6D4C41",
];

export const CATEGORY_COLORS: Record<string, string> = {
  health: "#43A047",
  fitness: "#E53935",
  mind: "#8E24AA",
  sleep: "#1E88E5",
  nutrition: "#FB8C00",
  social: "#D81B60",
  learning: "#5E35B1",
  productivity: "#00897B",
  finance: "#6D4C41",
  creativity: "#F4511E",
};

export default Colors;
