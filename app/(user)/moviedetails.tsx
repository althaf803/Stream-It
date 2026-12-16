import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator, Dimensions, Image, ScrollView, Text,
  TouchableOpacity,
  View
} from "react-native";
import FloatingHeader from "../../components/FloatingHeader";
import { supabase } from "../../services/supabase";
export default function MovieDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams(); // Get movie ID from route params
  const { height } = Dimensions.get("window");
  const [loading, setLoading] = useState(true); // Track loading state
  const [error, setError] = useState(""); // Error message
  const [movie, setMovie] = useState<any>(null); // Movie details
  const [user, setUser] = useState<any>(null); // User subscription info
  const [inWatchlist, setInWatchlist] = useState(false); // Whether movie is in watchlist
  const [resumePosition, setResumePosition] = useState(0); // Previous watch position in seconds
  
  useEffect(() => {
    initialize(); // Load movie details and user data
  }, []);

  const initialize = async () => {
    try {
      setLoading(true);

      // Verify user is authenticated
      const { data: sessionData } = await supabase.auth.getSession();

      if (!sessionData.session) {
        router.replace("/(auth)");
        return;
      }

      const userId = sessionData.session.user.id;

      // Fetch movie details, user subscription info, and watchlist status in parallel
      const [movieRes, userRes, watchlistRes] = await Promise.all([
        supabase.from("movies").select("*").eq("id", id).single(), // Single movie by ID
        supabase
          .from("users")
          .select(
            "preferred_region, subscription_status, subscription_type, subscription_end_date" // Subscription details for content access control
          )
          .eq("id", userId)
          .single(),
        supabase
          .from("watchlist")
          .select("id")
          .eq("user_id", userId)
          .eq("movie_id", id)
          .maybeSingle(), // Check if movie is in user's watchlist
      ]);

      // Fetch watch history to get resume playback position
      const { data: history } = await supabase
        .from("watch_history")
        .select("last_position")
        .eq("user_id", userId)
        .eq("movie_id", id)
        .maybeSingle();

      // Set resume position if user has watched this movie before
      if (history?.last_position) {
        setResumePosition(history.last_position);
      }

      // Validate movie exists
      if (movieRes.error || !movieRes.data) {
        setError("Movie not found.");
        return;
      }

      // Validate user data exists
      if (userRes.error || !userRes.data) {
        setError("User data missing.");
        return;
      }

      // Store fetched data in state
      setMovie(movieRes.data);
      setUser(userRes.data);
      setInWatchlist(!!watchlistRes.data); // Convert to boolean
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Format duration from seconds to human-readable format (e.g., "2h 30m")
  const formatDuration = (seconds: number) => {
    if (!seconds) return "N/A";
    const hrs = Math.floor(seconds / 3600); // Calculate hours
    const mins = Math.floor((seconds % 3600) / 60); // Calculate remaining minutes
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f0f0f" }}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f0f0f" }}>
        <Text style={{ color: "white" }}>{error}</Text>
      </View>
    );
  }

  // ✅ Safe validation AFTER loading check
  const isExpired = new Date(movie.expiry_date) < new Date();
  const isRegionAllowed = movie.region?.includes(user.preferred_region);

  const isSubscriptionValid =
    movie.subscription_type === "free" ||
    (
      user.subscription_status === "active" &&
      user.subscription_type === "premium" &&
      new Date(user.subscription_end_date) >= new Date()
    );

  const canPlay = !isExpired && isRegionAllowed && isSubscriptionValid;

  const handlePlay = () => {
  if (isExpired || !isRegionAllowed) return;

  if (!isSubscriptionValid) {
    router.push("/(user)/subscription");
    return;
  }

  router.push({
    pathname: "/(user)/player",
    params: { id: movie.id },
  });
};
const toggleWatchlist = async () => {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;

    if (!userId) return;

    if (inWatchlist) {
      // REMOVE
      const { error } = await supabase
        .from("watchlist")
        .delete()
        .eq("user_id", userId)
        .eq("movie_id", movie.id);

      if (!error) setInWatchlist(false);
    } else {
      // ADD
      const { error } = await supabase.from("watchlist").insert({
        user_id: userId,
        movie_id: movie.id,
      });

      if (!error) setInWatchlist(true);
    }
  } catch {
    alert("Something went wrong.");
  }
};
  return (
  <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
      
      <FloatingHeader />
  <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
    <ScrollView showsVerticalScrollIndicator={false}>

      {/* HERO SECTION */}
      <View style={{ height: height * 0.5, position: "relative" }}>

        {/* Poster */}
        {movie.poster_url && (
          <Image
            source={{ uri: movie.poster_url }}
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "#000",
            }}
            resizeMode="contain"
          />
        )}

        {/* Gradient Overlay Bottom */}
        <LinearGradient
          colors={["transparent", "#0f0f0f"]}
          style={{
            position: "absolute",
            bottom: 0,
            width: "100%",
            height: 120,
          }}
        />

        {/* Back Button */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            position: "absolute",
            top: 40,
            left: 16,
            backgroundColor: "rgba(0,0,0,0.6)",
            padding: 8,
            borderRadius: 20,
          }}
        >
          <Text style={{ color: "white", fontWeight: "bold" }}>Back</Text>
        </TouchableOpacity>

      </View>

      {/* CONTENT SECTION */}
      <View style={{ padding: 16 }}>

        <Text
          style={{
            color: "white",
            fontSize: 24,
            fontWeight: "bold",
            marginBottom: 8,
          }}
        >
          {movie.title}
        </Text>

        {movie.subscription_type === "premium" && (
          <Text
            style={{
              color: "#f1c40f",
              fontWeight: "bold",
              marginBottom: 8,
            }}
          >
            PREMIUM CONTENT
          </Text>
        )}

        <TouchableOpacity
          disabled={isExpired || !isRegionAllowed}
          onPress={handlePlay}
          style={{
            backgroundColor:
              isExpired || !isRegionAllowed
                ? "#444"
                : "#E50914",
            padding: 14,
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              color: "white",
              textAlign: "center",
              fontWeight: "bold",
            }}
          >
            {
              isExpired
                ? "This content is no longer available"
                : !isRegionAllowed
                ? "Not available in your region"
                : !isSubscriptionValid
                ? "Upgrade to watch"
                : resumePosition > 0
                ? "Resume"
                : "Play"
            }
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
  onPress={toggleWatchlist}
  style={{
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: inWatchlist ? "#1f1f1f" : "#111",
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: inWatchlist ? "#f1c40f" : "#333",
  }}
>
  <Text
    style={{
      color: inWatchlist ? "#f1c40f" : "white",
      fontWeight: "bold",
    }}
  >
    {inWatchlist ? "✓ In Watchlist" : "+ Add to Watchlist"}
  </Text>
</TouchableOpacity>

        <Text style={{ color: "white", marginBottom: 4 }}>
          Genre: {movie.genre?.join(", ")}
        </Text>

        <Text style={{ color: "white", marginBottom: 4 }}>
          Duration: {formatDuration(movie.duration)}
        </Text>

        <Text style={{ color: "white", marginBottom: 4 }}>
          Expires On: {new Date(movie.expiry_date).toDateString()}
        </Text>

        <Text style={{ color: "white", marginBottom: 12 }}>
          Available In: {movie.region?.join(", ")}
        </Text>

        <Text style={{ color: "#ccc", lineHeight: 20 }}>
          {movie.description}
        </Text>

      </View>

    </ScrollView>
  </View>
  </View>
);
}