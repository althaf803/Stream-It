import { Ionicons } from "@expo/vector-icons"; // Icon library for tab icons
import { Tabs } from "expo-router"; // Tab navigation component from expo-router

// Admin tabs layout: bottom navigation bar with dashboard, content, upload, and plans tabs
export default function AdminTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false, // Hide header at top of screen
        tabBarStyle: {
          backgroundColor: "#0f0f0f", // Dark background matching app theme
          borderTopColor: "#222", // Subtle top border
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: "#E50914", // Netflix red for active tab
        tabBarInactiveTintColor: "#888", // Gray for inactive tabs
        tabBarShowLabel: true, // Show text labels under icons
        animation: "fade", // Smooth fade transition between tabs
        sceneStyle: { backgroundColor: "#0f0f0f" }, // Dark background for tab content
      }}
    >
      <Tabs.Screen
        name="dashboard" // Screen name/route
        options={{
          title: "Dashboard", // Tab label
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid" size={size} color={color} /> // Grid icon for dashboard
          ),
        }}
      />

      <Tabs.Screen
        name="managecontent" // Screen name/route
        options={{
          title: "Content", // Tab label
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="film" size={size} color={color} /> // Film icon for content management
          ),
        }}
      />

      <Tabs.Screen
        name="upload" // Screen name/route
        options={{
          title: "Upload", // Tab label
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cloud-upload" size={size} color={color} /> // Cloud upload icon
          ),
        }}
      />

      <Tabs.Screen
        name="manageplans" // Screen name/route
        options={{
          title: "Plans", // Tab label
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="card" size={size} color={color} /> // Card icon for subscription plans
          ),
        }}
      />
    </Tabs>
  );
}