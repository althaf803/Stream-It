import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase";

// Define available categories for user preferences (centralized for consistency across app)
const GENRES = ["Action", "Comedy", "Drama", "Horror", "Sci-Fi"];
const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil"];
const REGIONS = ["India", "USA", "UK", "Canada"];

export default function ProfileScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true); // Initial profile load state
  const [refreshing, setRefreshing] = useState(false); // Pull-to-refresh indicator
  const [error, setError] = useState<string | null>(null); // Display error messages from API
  const [userData, setUserData] = useState<any>(null); // Cached user profile data

  const [editingPrefs, setEditingPrefs] = useState(false); // Toggle between view/edit mode for preferences
  const [savingPrefs, setSavingPrefs] = useState(false); // Prevent multiple preference save requests
  const [localGenres, setLocalGenres] = useState<string[]>([]); // Local state for genre selection (updated before save)
  const [localLanguages, setLocalLanguages] = useState<string[]>([]); // Local state for language selection (updated before save)
  const [localRegion, setLocalRegion] = useState<string>(""); // Local state for region selection (updated before save)

  // Load user profile on component mount to display account information
  useEffect(() => {
    loadProfile();
  }, []);

  // Fetch current user profile from database including all preferences and subscription details
  const loadProfile = async () => {
    setError(null);

    try {
      // Check if user has active session (security gate before showing profile)
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        router.replace("/(auth)"); // Redirect to login if no session
        return;
      }

      const userId = data.session.user.id;

      // Fetch user profile with all preference and subscription fields from database
      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select(
          [
            "email", // User email display
            "role", // User role (admin/user)
            "preferred_region", // Content region preference
            "preferred_genres", // Genre preference for recommendations
            "preferred_language", // Language preference for subtitles/audio
            "subscription_status", // Active or inactive subscription
            "subscription_type", // Plan tier (free/premium)
            "subscription_end_date", // When current subscription expires
          ].join(", ")
        )
        .eq("id", userId)
        .single();

      if (profileError) {
        setError("Network error. Please try again.")
        setUserData(null);
        return;
      }

      // Store profile data for display
      setUserData(profile);
    } catch {
      setError("Network error. Please try again.");
      setUserData(null);
    } finally {
      setLoading(false); // Stop loading indicator after fetch completes (success or error)
    }
  };

  // Sync local preference state with server data when profile loads or edit mode toggles
  useEffect(() => {
    if (!userData || editingPrefs) return;

    // Extract genres safely (handle both array and single value from database)
    const genres = Array.isArray(userData.preferred_genres)
      ? userData.preferred_genres
      : [];
    
    // Extract languages 
    const langsRaw = userData.preferred_language;
    const langs =
      Array.isArray(langsRaw) && langsRaw.length > 0
        ? langsRaw
        : typeof langsRaw === "string" && langsRaw
        ? [langsRaw]
        : [];

    // Update local state with server values to prepare for potential editing
    setLocalGenres(genres);
    setLocalLanguages(langs);
    setLocalRegion(userData.preferred_region || "");
  }, [userData, editingPrefs]);

  // Pull-to-refresh handler that reloads profile data from server
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProfile(); // Fetch latest profile updates
    setRefreshing(false); // Stop refresh indicator after complete
  }, []);

  // Logout with confirmation dialog to prevent accidental logout
  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          // Clear session from Supabase auth state
          await supabase.auth.signOut();
          // Redirect to login after logout (prevent showing profile of logged-out user)
          router.replace("/(auth)");
        },
      },
    ]);
  };

  // Extract user email for display
  const email: string = userData?.email ?? "";
  
  // Compute avatar initials from email username part (cached via useMemo to avoid recalculation)
  // Reason: Using initials provides personalized avatar without requiring separate profile pictures
  const initials = useMemo(() => {
    const fromEmail = email?.split("@")?.[0] ?? ""; // Get part before @ symbol
    const letters = fromEmail.replace(/[^a-zA-Z]/g, "").toUpperCase(); // Extract only letters and uppercase
    return (letters.slice(0, 2) || "U").toUpperCase(); // Return first 2 letters or 'U' as fallback
  }, [email]); // Recalculate only when email changes

  // Extract subscription information for display (provide defaults for missing data)
  const subscriptionStatus = userData?.subscription_status || "inactive";
  const subscriptionType = userData?.subscription_type || "free";
  // Convert ISO date string to JS Date for readable formatting
  const subscriptionEnd = userData?.subscription_end_date
    ? new Date(userData.subscription_end_date)
    : null;

  // Extract user preferences safely (handle database schema variations)
  const preferredGenres: string[] = Array.isArray(userData?.preferred_genres)
    ? userData.preferred_genres
    : [];
  // Handle: array | string | null from database
  const preferredLanguages: string[] = Array.isArray(userData?.preferred_language)
    ? userData.preferred_language
    : typeof userData?.preferred_language === "string" && userData.preferred_language
      ? [userData.preferred_language]
      : [];

  // Validate that all preferences have been set before allowing save (prevent incomplete profile)
  const prefsValid =
    localGenres.length > 0 && localLanguages.length > 0 && !!localRegion;

  // Toggle selection state for preference chips (add if missing, remove if present)
  // Reason: Makes preference multi-selection UI work without external libraries
  const toggleLocal = (
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  // Save user preference changes to database
  const handleSavePrefs = async () => {
    // Validation gates: prevent save if validation fails or already saving
    if (!prefsValid || savingPrefs) return;

    setSavingPrefs(true); // Prevent duplicate save requests
    try {
      // Verify user still has active session before saving (security check)
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;

      if (!uid) {
        // Session expired during preference editing, redirect to login
        router.replace("/(auth)");
        return;
      }

      // Update user preferences in database
      const { error: updateError } = await supabase
        .from("users")
        .update({
          preferred_genres: localGenres,
          preferred_language: localLanguages,
          preferred_region: localRegion,
        })
        .eq("id", uid);

      if (updateError) {
        Alert.alert("Error", "Could not save preferences. Please try again.");
        return;
      }

      // Update local cache with saved preferences (avoid immediate reload from server)
      setUserData((prev: any) =>
        prev
          ? {
              ...prev,
              preferred_genres: localGenres,
              preferred_language: localLanguages,
              preferred_region: localRegion,
            }
          : prev
      );
      // Exit edit mode after successful save
      setEditingPrefs(false);
      Alert.alert("Saved", "Preferences updated.");
    } catch {
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setSavingPrefs(false); // Allow new save attempts
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
        
        <FloatingHeader />
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#E50914"
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {email || "—"}
          </Text>
        </View>
      </View>

      {error && (
        <View style={styles.messageCard}>
          <Text style={styles.messageText}>{error}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={loadProfile}>
            <Text style={styles.primaryBtnText}>Try again</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Subscription</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Status</Text>
          <Text style={styles.value}>
            {String(subscriptionStatus).toUpperCase()}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Tier</Text>
          <Text style={styles.value}>
            {String(subscriptionType).toUpperCase()}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Valid until</Text>
          <Text style={styles.value}>
            {subscriptionEnd ? subscriptionEnd.toDateString() : "—"}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { marginTop: 14 }]}
          onPress={() => router.push("/(user)/subscription")}
        >
          <Text style={styles.primaryBtnText}>Manage subscription</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Preferences</Text>

        {!editingPrefs ? (
          <>
            <View style={styles.row}>
              <Text style={styles.label}>Region</Text>
              <Text style={styles.value}>{userData?.preferred_region || "—"}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Genres</Text>
              <Text style={styles.value} numberOfLines={2}>
                {preferredGenres.length > 0 ? preferredGenres.join(", ") : "—"}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Languages</Text>
              <Text style={styles.value} numberOfLines={2}>
                {preferredLanguages.length > 0 ? preferredLanguages.join(", ") : "—"}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 14 }]}
              onPress={() => setEditingPrefs(true)}
            >
              <Text style={styles.primaryBtnText}>Edit preferences</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.sectionLabel}>Region</Text>
            <View style={styles.chipRow}>
              {REGIONS.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[
                    styles.chip,
                    localRegion === r && styles.chipSelected,
                  ]}
                  onPress={() => setLocalRegion(r)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      localRegion === r && styles.chipTextSelected,
                    ]}
                  >
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Genres</Text>
            <View style={styles.chipRow}>
              {GENRES.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[
                    styles.chip,
                    localGenres.includes(g) && styles.chipSelected,
                  ]}
                  onPress={() => toggleLocal(g, setLocalGenres)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      localGenres.includes(g) && styles.chipTextSelected,
                    ]}
                  >
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Languages</Text>
            <View style={styles.chipRow}>
              {LANGUAGES.map((l) => (
                <TouchableOpacity
                  key={l}
                  style={[
                    styles.chip,
                    localLanguages.includes(l) && styles.chipSelected,
                  ]}
                  onPress={() => toggleLocal(l, setLocalLanguages)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      localLanguages.includes(l) && styles.chipTextSelected,
                    ]}
                  >
                    {l}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {!prefsValid && (
              <Text style={styles.hintText}>
                Select at least one genre, one language and one region.
              </Text>
            )}

            <View style={styles.prefsActions}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1, opacity: !prefsValid || savingPrefs ? 0.6 : 1 }]}
                disabled={!prefsValid || savingPrefs}
                onPress={handleSavePrefs}
              >
                <Text style={styles.primaryBtnText}>
                  {savingPrefs ? "Saving..." : "Save"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.clearBtn, { marginLeft: 10 }]}
                onPress={() => setEditingPrefs(false)}
                disabled={savingPrefs}
              >
                <Text style={styles.clearBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Account</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Role</Text>
          <Text style={styles.value}>{userData?.role || "—"}</Text>
        </View>

        <TouchableOpacity style={styles.dangerBtn} onPress={handleLogout}>
          <Text style={styles.dangerBtnText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f0f",
  },
  content: {
    padding: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f0f0f",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "800",
    letterSpacing: 1,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  subtitle: {
    color: "#888",
    marginTop: 4,
  },
  card: {
    backgroundColor: "#141414",
    borderWidth: 1,
    borderColor: "#222",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    marginBottom: 10,
  },
  label: {
    fontWeight: "700",
    color: "#888",
  },
  value: {
    fontSize: 16,
    color: "#fff",
    flexShrink: 1,
    textAlign: "right",
  },
  primaryBtn: {
    backgroundColor: "#E50914",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "bold",
  },
  dangerBtn: {
    marginTop: 14,
    backgroundColor: "rgba(229,9,20,0.15)",
    borderWidth: 1,
    borderColor: "rgba(229,9,20,0.35)",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  dangerBtnText: {
    color: "#E50914",
    fontWeight: "800",
  },
  messageCard: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "#222",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  messageText: {
    color: "#fff",
    marginBottom: 12,
    textAlign: "center",
  },
  sectionLabel: {
    color: "#888",
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 6,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "#333",
  },
  chipSelected: {
    backgroundColor: "#E50914",
    borderColor: "#E50914",
  },
  chipText: {
    color: "#ccc",
    fontSize: 14,
    fontWeight: "500",
  },
  chipTextSelected: {
    color: "#fff",
  },
  hintText: {
    color: "#888",
    fontSize: 12,
    marginTop: 4,
  },
  prefsActions: {
    flexDirection: "row",
    marginTop: 10,
    alignItems: "center",
  },
  clearBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  clearBtnText: {
    color: "#888",
    fontWeight: "600",
  },
});
