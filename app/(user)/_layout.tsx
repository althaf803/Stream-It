import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { supabase } from "../../services/supabase";

export default function UserLayout() {
  const router = useRouter();
  const [loading, setLoading] = useState(true); // Track loading state during session check

  useEffect(() => {
    checkSession(); // Verify user is authenticated before showing user routes
  }, []);

  const checkSession = async () => {
    // Fetch current session to verify user is logged in
    const { data } = await supabase.auth.getSession();

    // If no session, send back to login
    if (!data.session) {
      router.replace("/(auth)");
      return;
    }

    setLoading(false); // Session valid, ready to show content
  };

  // Show loading indicator while checking session
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f0f0f" }}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  // Render user screen stack with fade animation between screens
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade", // Use fade instead of slide for smoother transitions
        contentStyle: { backgroundColor: "#0f0f0f" }, // Dark theme background
      }}
    />
  );
}
