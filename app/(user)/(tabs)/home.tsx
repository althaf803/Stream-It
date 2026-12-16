import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase";

const { width } = Dimensions.get("window");
const LEAVING_SOON_DAYS = 7;



type Movie = {
  id: string;
  title: string;
  genre: string[];
  region: string[];
  expiry_date: string;
  release_date: string;
  subscription_type: string;
  poster_url: string | null;
  view_count?: number;
};

function MovieRow({
  title,
  data,
  router,
}: {
  title: string;
  data: Movie[];
  router: any;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const [scrollX, setScrollX] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  if (data.length === 0) return null;

  const CARD_WIDTH = width * 0.35 + 15;

  const scrollLeft = () => {
    const newX = Math.max(0, scrollX - CARD_WIDTH * 2);
    scrollRef.current?.scrollTo({ x: newX, animated: true });
  };

  const scrollRight = () => {
    const newX = scrollX + CARD_WIDTH * 2;
    scrollRef.current?.scrollTo({ x: newX, animated: true });
  };

  return (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>

      <View style={styles.rowContainer}>
        {scrollX > 10 && (
          <TouchableOpacity style={styles.arrowLeft} onPress={scrollLeft}>
            <Text style={styles.arrowText}>◀</Text>
          </TouchableOpacity>
        )}

        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH}
          decelerationRate="fast"
          onScroll={(e) =>
            setScrollX(e.nativeEvent.contentOffset.x)
          }
          onContentSizeChange={(w) => setContentWidth(w)}
          scrollEventThrottle={16}
        >
          {data.map((movie) => (
            <TouchableOpacity
              key={movie.id}
              style={[
  styles.posterCard,
  movie.subscription_type === "premium" && styles.premiumCard
]}
              onPress={() =>
                router.push({
                  pathname: "/(user)/moviedetails",
                  params: { id: movie.id },
                })
              }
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
                  />
                  <LinearGradient
                    colors={["transparent", "rgba(0,0,0,0.8)"]}
                    style={styles.gradient}
                  />
                  <Text style={styles.posterTitle}>{movie.title}</Text>
                </>
              ) : (
                <View style={styles.posterPlaceholder}>
                  <Text style={styles.placeholderTitle}>
                    {movie.title}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {scrollX + width < contentWidth - 20 && (
          <TouchableOpacity style={styles.arrowRight} onPress={scrollRight}>
            <Text style={styles.arrowText}>▶</Text>
          </TouchableOpacity>
        )}
      </View>
    </>
  );
}
export default function HomeScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true); // Track initial data loading
  const [error, setError] = useState("");
  


  // Different content sections for personalized feed
  const [movies, setMovies] = useState<Movie[]>([]); // All available content
  const [recommended, setRecommended] = useState<Movie[]>([]); // Personalized recommendations based on preferences
  const [newReleases, setNewReleases] = useState<Movie[]>([]); // Sorted by release date
  const [leavingSoon, setLeavingSoon] = useState<Movie[]>([]); // Content expiring soon
  const [continueWatching, setContinueWatching] = useState<Movie[]>([]); // Movies user has partially watched
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    validateSessionAndLoad(); // Check auth and load home data
  }, []);

  useEffect(() => {
  const loadUser = async () => {
    const { data } = await supabase.auth.getSession();

    const id = data.session?.user.id;

    if (!id) return;

    setUserId(id);

    await loadHomeData(id);
  };

  loadUser();
}, []);
  const validateSessionAndLoad = async () => {
    // Verify user is authenticated before loading personal data
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      router.replace("/(auth)");
      return;
    }
    loadHomeData(data.session.user.id);
  };

  const loadHomeData = async (userId: string) => {
    try {
      setLoading(true);

      // Fetch user preferences to personalize content
      const { data: user } = await supabase
        .from("users")
        .select("preferred_genres, preferred_region")
        .eq("id", userId)
        .single();

      if (!user) {
        setError("User data missing.");
        return;
      }

      // Load all available content and continue watching history in parallel
      await fetchMovies(user);
      await fetchContinueWatching(userId);
    } catch {
      setError("Network error.");
    }
    setLoading(false);
  };
  const onRefresh = async () => {
  if (!userId) return;

  setRefreshing(true);

  await loadHomeData(userId);

  setRefreshing(false);
};

  const fetchMovies = async (user: any) => {
    // Only fetch content available in user's region with valid expiry dates
    const todayISO = new Date().toISOString();

    const { data: content, error } = await supabase
      .from("movies")
      .select("*")
      .contains("region", [user.preferred_region]) // Filter by user's region
      .gt("expiry_date", todayISO); // Only non-expired content

    if (error || !content) {
      setMovies([]);
      return;
    }

    setMovies(content);
    applySections(content, user); // Organize content into different sections
  };

  const fetchContinueWatching = async (userId: string) => {
    // Fetch movies user has started watching but not completed
    const { data, error } = await supabase
      .from("watch_history")
      .select("movie_id, last_position,updated_at, movies(*)")
      .eq("user_id", userId)
      .gt("last_position", 0) // Only items with watch progress > 0
      .order("updated_at", { ascending: false });
    if (error) {
      return;
    }

    if (data) {
      // Extract movie data from related records
      const mapped = data.map((item: any) => item.movies);
      setContinueWatching(mapped);
    }
  };

  const applySections = (content: Movie[], user: any) => {
    // Organize content into different sections based on user preferences and metadata
    const userGenres: string[] = user.preferred_genres || [];

    // Create recommended section: rank by genre match with user preferences
    const ranked = content
      .map((movie) => {
        // Count how many genres match user's preferences
        const matchCount = (movie.genre || []).filter((g) =>
          userGenres.includes(g)
        ).length;
        return { movie, matchScore: matchCount };
      })
      .filter((item) => item.matchScore > 0) // Only include movies that match user preferences
      .sort((a, b) => b.matchScore - a.matchScore) // Sort by relevance
      .map((item) => item.movie);

    // If no matches for user preferences, show most popular content instead
    const finalRecommended =
      ranked.length > 0
        ? ranked
        : [...content]
            .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0)) // Sort by popularity
            .slice(0, 5); // Limit to top 5

    setRecommended(finalRecommended);

    // Create new releases section: sorted by most recent first
    const newSorted = [...content].sort(
      (a, b) =>
        new Date(b.release_date).getTime() -
        new Date(a.release_date).getTime()
    );
    setNewReleases(newSorted);

    // Create leaving soon section: content expiring within 7 days
    const threshold = new Date();
    threshold.setDate(threshold.getDate() + LEAVING_SOON_DAYS);

    const soon = content
      .filter((movie) => new Date(movie.expiry_date) <= threshold)
      .sort((a, b) => {
        // Prioritize within leaving soon by matching user genre preferences
        const aMatch = (a.genre || []).filter((g) =>
          userGenres.includes(g)
        ).length;
        const bMatch = (b.genre || []).filter((g) =>
          userGenres.includes(g)
        ).length;
        return bMatch - aMatch;
      });

    setLeavingSoon(soon);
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
        <Text style={{ color: "white" }}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
    
    <FloatingHeader />

    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#E50914"]}
          tintColor="#E50914"
        />
      }
    >
      <MovieRow title="Continue Watching" data={continueWatching} router={router} />
      <MovieRow title="Recommended For You" data={recommended} router={router} />
      <MovieRow title="New Releases" data={newReleases} router={router} />
      <MovieRow title="Leaving Soon" data={leavingSoon} router={router} />

      {movies.length === 0 && (
        <Text style={styles.noContent}>No content available</Text>
      )}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f0f",
    paddingHorizontal: 15,
    paddingTop: 0,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f0f0f",
  },
  premiumCard: {
  borderColor: "rgba(241, 196, 15, 0.6)",
},
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginVertical: 15,
  },
  posterCard: {
    marginRight: 15,
    width: width * 0.35,
    height: width * 0.55,
    borderRadius: 12,
    overflow: "hidden",
  },
  poster: {
    width: "100%",
    height: "100%",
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
  rowContainer: {
  position: "relative",
},

arrowLeft: {
  position: "absolute",
  left: 0,
  top: 0,
  bottom: 0,
  justifyContent: "center",
  backgroundColor: "rgba(0,0,0,0.6)",
  paddingHorizontal: 8,
  zIndex: 10,
},

arrowRight: {
  position: "absolute",
  right: 0,
  top: 0,
  bottom: 0,
  justifyContent: "center",
  backgroundColor: "rgba(0,0,0,0.6)",
  paddingHorizontal: 8,
  zIndex: 10,
},

arrowText: {
  color: "white",
  fontSize: 18,
  fontWeight: "bold",
},
  premiumText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#000",
  },
  gradient: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "40%",
  },
  posterTitle: {
    position: "absolute",
    bottom: 8,
    left: 8,
    right: 8,
    color: "white",
    fontSize: 13,
    fontWeight: "600",
  },
  posterPlaceholder: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#2a2a2a",
    justifyContent: "center",
    alignItems: "center",
  },
  noContent: {
    color: "white",
    marginTop: 30,
    textAlign: "center",
  },
  placeholderTitle: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    paddingHorizontal: 10,
  },
});
