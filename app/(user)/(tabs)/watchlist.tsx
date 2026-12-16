import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase";

const { width } = Dimensions.get("window");

type Movie = {
  id: string;
  title: string;
  genre: string[];
  region: string[];
  expiry_date: string;
  subscription_type: string;
  poster_url: string | null;
};

export default function WatchlistScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true); // Track loading state
  const [error, setError] = useState(""); // Error message
  const [movies, setMovies] = useState<Movie[]>([]); // List of watchlisted movies

  const loadWatchlist = useCallback(async () => {
    // Fetch current user's session
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      router.replace("/(auth)");
      return;
    }

    const userId = sessionData.session.user.id;
    setError("");

    try {
      setLoading(true);
      // Only show content that hasn't expired yet
      const todayISO = new Date().toISOString();

      // Fetch user's watchlist with related movie data
      const { data, error: fetchError } = await supabase
        .from("watchlist")
        .select("movie_id, movies(*)")
        .eq("user_id", userId);

      if (fetchError) {
        setError("Could not load watchlist.");
        setMovies([]);
        return;
      }

      // Extract movie data and filter out expired content
      const list =
        data
          ?.map((row: any) => row.movies) // Extract movies from watchlist records
          .filter(Boolean) // Remove null entries
          .filter((m: Movie) => m.expiry_date > todayISO) // Keep only non-expired content
          ?? [];

      setMovies(list);
    } catch {
      setError("Network error.");
      setMovies([]);
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Reload watchlist whenever this screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadWatchlist();
    }, [loadWatchlist])
  );

  const removeFromWatchlist = async (movieId: string) => {
    // Get user ID from session
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return;

    // Delete the watchlist entry from database
    const { error: deleteError } = await supabase
      .from("watchlist")
      .delete()
      .eq("user_id", userId)
      .eq("movie_id", movieId);

    // Update local state if deletion succeeded
    if (!deleteError) {
      setMovies((prev) => prev.filter((m) => m.id !== movieId));
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadWatchlist}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
        
        <FloatingHeader />
    <View style={styles.container}>
      <Text style={styles.title}>My Watchlist</Text>

      {movies.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Your watchlist is empty</Text>
          <Text style={styles.emptySub}>
            Add movies from their detail page to watch later.
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.push("/(user)/(tabs)/home")}
          >
            <Text style={styles.browseText}>Browse Home</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {movies.map((movie) => (
            <View key={movie.id} style={styles.card}>
              <TouchableOpacity
                style={styles.posterWrap}
                onPress={() =>
                  router.push({
                    pathname: "/(user)/moviedetails",
                    params: { id: movie.id },
                  })
                }
                activeOpacity={0.9}
              >
                {movie.subscription_type === "premium" && (
                  <View style={styles.premiumBadge}>
                    <Ionicons name="diamond" size={12} color="#000" />
                  </View>
                )}
                {movie.poster_url ? (
                  <>
                    <Image
                      source={{ uri: movie.poster_url }}
                      style={styles.poster}
                      resizeMode="cover"
                    />
                    <LinearGradient
                      colors={["transparent", "rgba(0,0,0,0.9)"]}
                      style={styles.gradient}
                    />
                    <Text style={styles.posterTitle} numberOfLines={2}>
                      {movie.title}
                    </Text>
                  </>
                ) : (
                  <View style={styles.posterPlaceholder}>
                    <Text style={styles.placeholderTitle} numberOfLines={2}>
                      {movie.title}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => removeFromWatchlist(movie.id)}
              >
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
    </View>
  );
}

const CARD_WIDTH = width * 0.42;
const CARD_HEIGHT = CARD_WIDTH * 1.5;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f0f",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f0f0f",
  },
  errorText: { color: "#fff", marginBottom: 12 },
  retryBtn: {
    backgroundColor: "#E50914",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: { color: "#fff", fontWeight: "bold" },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  scroll: { flex: 1 },
  scrollContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    padding: 16,
    paddingBottom: 40,
  },
  card: { width: CARD_WIDTH, marginBottom: 20 },
  posterWrap: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#1a1a1a",
  },
  poster: { width: "100%", height: "100%" },
  gradient: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "50%",
  },
  posterTitle: {
    position: "absolute",
    bottom: 8,
    left: 8,
    right: 8,
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  posterPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
  },
  placeholderTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  premiumBadge: {
  position: "absolute",
  top: 6,
  right: 6,
  backgroundColor: "rgba(241, 196, 15, 0.95)",
  padding: 4,
  borderRadius: 6,
  zIndex: 10,
  alignItems: "center",
  justifyContent: "center",
},
  premiumText: { fontSize: 9, fontWeight: "bold", color: "#000" },
  removeBtn: {
    marginTop: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "#333",
  },
  removeText: { color: "#aaa", fontSize: 13, fontWeight: "600" },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
    textAlign: "center",
  },
  emptySub: {
    fontSize: 15,
    color: "#888",
    marginBottom: 24,
    textAlign: "center",
  },
  browseBtn: {
    backgroundColor: "#E50914",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 8,
  },
  browseText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
