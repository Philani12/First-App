import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { ThemeProvider } from "@/context/ThemeContext";
import { HabitProvider } from "@/context/HabitContext";
import { getDatabase } from "@/lib/database";

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="habit/new"
        options={{
          presentation: "modal",
          headerShown: false,}}/>
      <Stack.Screen
        name="habit/[id]"
        options={{
          presentation: "modal",
          headerShown: false,}}/>
      <Stack.Screen
        name="planner"
        options={{
          presentation: "modal",
          headerShown: false,}}/>
      <Stack.Screen
        name="settings"
        options={{
          presentation: "modal",
          headerShown: false,}}/>
      <Stack.Screen
        name="challenge/[id]"
        options={{
          presentation: "modal",
          headerShown: false,}}/>
    </Stack>
  );
}

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });


  useEffect(() => {
    getDatabase()
      .then(() => setDbReady(true))
      .catch((err) => {
        console.error("DB initialization failed:", err);
        setDbReady(true); // Proceed anyway to avoid getting stuck on splash
      });
  }, []);


  useEffect(() => {
    if (fontsLoaded && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, dbReady]);

  if (!fontsLoaded || !dbReady) return null;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <HabitProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <KeyboardProvider>
                <RootLayoutNav />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </HabitProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}