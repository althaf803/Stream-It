import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { supabase } from "../services/supabase";

export default function Index() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  // On mount, validate the Supabase auth session and route accordingly.
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    // If there is no active session, go to auth screen.
    if (!session) {
      router.replace("/(auth)");
      setLoading(false);
      return;
    }

    // Retrieve user role from the database to decide whether admin/user
    const { data: userProfile } = await supabase
      .from("users")
      .select("role")
      .eq("id", session.user.id)
      .single();

    if (!userProfile?.role) {
      // If role is missing, sign out and go back to auth.
      await supabase.auth.signOut();
      router.replace("/(auth)");
      setLoading(false);
      return;
    }

    // Route to the correct stack based on role. Keep logic unchanged.
    if (userProfile.role === "admin") {
      router.replace("/(admin)/(tabs)/dashboard");
    } else {
      router.replace("/(user)/(tabs)/home");
    }

    setLoading(false);
  };

  // The loading state is always displayed while checkSession is running.
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" />
    </View>
  );
}
