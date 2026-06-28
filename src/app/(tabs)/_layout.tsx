import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

function TabIcon({
  name,
  color,
  size,
}: {
  name: IconName;
  color: ColorValue;
  size: number;
}) {
  return (
    <MaterialCommunityIcons name={name} size={size} color={color as string} />
  );
}

export default function TabsLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#34C759",
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.backgroundElement,
          borderTopColor: colors.backgroundSelected,
          borderTopWidth: 1,
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: -2 },
          elevation: 8,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600", marginBottom: 2 },
      }}
    >
      <Tabs.Screen
        name="inicio"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="home" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="historia"
        options={{
          title: "Historia",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="clipboard-list-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="graficas"
        options={{
          title: "Evolución",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="chart-line-variant" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="perfiles"
        options={{
          title: "Perfiles",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="account-group-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
