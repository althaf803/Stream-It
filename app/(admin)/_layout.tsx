import { Slot, useRouter } from "expo-router"; // Slot renders child routes, useRouter for navigation
import { useEffect } from "react"; // useEffect for side effects on component mount
import { supabase } from "../../services/supabase"; // Database client for authentication and queries

// Admin layout gate: ensures only users with admin role can access admin routes
export default function AdminLayout() {
  const router = useRouter(); // Router instance for programmatic navigation

  useEffect(() => {
    checkAdmin(); // Check admin status when component mounts
  }, []);

  const checkAdmin = async () => {
    const { data } = await supabase.auth.getSession(); // Get current user session

    if (!data.session) { // If no active session
      router.replace("/(auth)"); // Redirect to authentication screen
      return;
    }

    const { data: user } = await supabase // Query user role from database
      .from("users") // From users table
      .select("role") // Select only role column
      .eq("id", data.session.user.id) // Where user ID matches current session
      .single(); // Expect single result

    if (user?.role !== "admin") { // If user is not admin
      router.replace("/(user)/(tabs)/home"); // Redirect to user home screen
    }
  };

  return <Slot />; // Render child admin routes if user is admin
}