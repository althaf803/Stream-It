import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0f0f0f", // Dark theme background
          borderTopColor: "#222",
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: "#E50914", // Netflix red for active tab
        tabBarInactiveTintColor: "#888", // Gray for inactive tabs
        tabBarShowLabel: true, // Show text labels under icons
        animation: "fade", // Smooth fade transition between tab screens
        sceneStyle: { backgroundColor: "#0f0f0f" }, // Content area background
      }}
    >
      {/* Home tab - Browse available content */}
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      {/* Search tab - Find content by title, genre, etc */}
      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search" size={size} color={color} />
          ),
        }}
      />
      {/* Watchlist tab - View saved movies/shows */}
      <Tabs.Screen
        name="watchlist"
        options={{
          title: "Watchlist",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list" size={size} color={color} />
          ),
        }}
      />
      {/* Profile tab - View personalization and account settings */}
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
