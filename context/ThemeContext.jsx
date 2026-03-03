import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
} from "react";
import { useColorScheme } from "react-native";
import { getSetting, setSetting } from "@/lib/database";
import { Colors } from "@/constants/colors";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState("system");

  useEffect(() => {
    getSetting("theme_mode").then((val) => {
      if (val === "light" || val === "dark" || val === "system") {
        setThemeModeState(val);}});}, []);

  const isDark = useMemo(() => {
    if (themeMode === "dark") return true;
    if (themeMode === "light") return false;
    return systemColorScheme === "dark";},
     [themeMode, systemColorScheme]);

  const colors = useMemo(() => (isDark ? Colors.dark : Colors.light), [isDark]);

  const setThemeMode = async (mode) => {
    setThemeModeState(mode);
    await setSetting("theme_mode", mode);};

  const value = useMemo(
    () => ({ themeMode, isDark, colors, setThemeMode }),
    [themeMode, isDark, colors]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>);}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");}
  return ctx;}