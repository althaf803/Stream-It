import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

// Supabase project URL and anon key must be set in environment. Non-null assertion (!) is safe once config is present.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// Create Supabase client with platform-specific auth persistence config.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: Platform.OS === "web" ? undefined : AsyncStorage,
    autoRefreshToken: true, // refresh access token automatically.
    persistSession: true, // keep session across app restarts.
    detectSessionInUrl: true, // for OAuth redirects.
  },
});