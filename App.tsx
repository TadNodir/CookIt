import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Pressable } from "react-native";
import { HomeScreen } from "./src/tabs/home";
import { CameraScreen } from "./src/tabs/camera";
import { HistoryScreen } from "./src/tabs/history";
import { ProfileScreen } from "./src/tabs/profile";
import { LegalScreen } from "./src/tabs/legal";
import { Ionicons } from "@expo/vector-icons";
import { LoginScreen } from "./src/auth/LoginScreen";
import { SignupScreen } from "./src/auth/SignupScreen";
import { supabase } from "./src/auth/supabase";
import type { Session } from "@supabase/supabase-js";
import { resetGuestCount } from "./src/storage/usage";

export type RootTabParamList = {
  Home: undefined;
  Camera: undefined;
  History: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator();

const TabBackButton = ({ onPress }: { onPress: () => void }) => (
  <Pressable onPress={onPress} style={{ paddingHorizontal: 12 }}>
    <Ionicons name="chevron-back" size={24} />
  </Pressable>
);

export default function App() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session) {
      resetGuestCount();
    }
  }, [session]);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs">
          {() => (
            <Tab.Navigator initialRouteName="Home" screenOptions={({ route, navigation }) => ({
              headerShown: route.name !== "Home",
              headerLeft: route.name !== "Home" ? () => (
                <TabBackButton onPress={() => navigation.navigate("Home")} />
              ) : undefined,
              tabBarShowLabel: false,
              tabBarStyle: {
                borderTopWidth: 0.5,
              },
              tabBarIcon: ({ focused, size }) => {
                let iconName: keyof typeof Ionicons.glyphMap = "home";
                if (route.name === "Home") {
                  iconName = focused ? "home" : "home-outline";
                } else if (route.name === "Camera") {
                  iconName = focused ? "camera" : "camera-outline";
                } else if (route.name === "History") {
                  iconName = focused ? "time" : "time-outline";
                } else if (route.name === "Profile") {
                  iconName = focused ? "person" : "person-outline";
                }
                return <Ionicons name={iconName} size={size} />;
              },
            })}>
              <Tab.Screen name="Home" component={HomeScreen} />
              <Tab.Screen name="Camera" component={CameraScreen} />
              <Tab.Screen name="History" component={HistoryScreen} />
              <Tab.Screen name="Profile" component={ProfileScreen} />
            </Tab.Navigator>
          )}
        </Stack.Screen>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="Legal" component={LegalScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
