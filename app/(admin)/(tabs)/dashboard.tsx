import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, RefreshControl, ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase";

type TopMovie = {
  id: string;
  title: string;
  view_count: number | null;
};

type RecentMovie = {
  id: string;
  title: string;
  release_date: string | null;
};

// Admin dashboard with analytics summary and refresh by pulling down
export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalMovies, setTotalMovies] = useState(0);
  const [totalViews, setTotalViews] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [activeSubscribers, setActiveSubscribers] = useState(0);
  const router = useRouter();
  const [topMovies, setTopMovies] = useState<TopMovie[]>([]);
  const [recentMovies, setRecentMovies] = useState<RecentMovie[]>([]);

  useEffect(() => {
    loadStats();
  }, []);
  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  const handleLogout = async () => {
  await supabase.auth.signOut();
  router.replace("/(auth)");
};
  const loadStats = async () => {
    setLoading(true);

    const { count: movieCount } = await supabase
      .from("movies")
      .select("*", { count: "exact", head: true });

    const { data: viewsData } = await supabase
      .from("movies")
      .select("view_count");

    const totalViewsCalculated =
      viewsData?.reduce((sum, m) => sum + (m.view_count || 0), 0) || 0;

    const { count: userCount } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true });

    const { count: subscriberCount } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("subscription_status", "active");

    const { data: topMoviesData } = await supabase
      .from("movies")
      .select("id,title,view_count")
      .order("view_count", { ascending: false })
      .limit(5);

    const { data: recentMoviesData } = await supabase
      .from("movies")
      .select("id,title,release_date")
      .order("release_date", { ascending: false })
      .limit(5);

    setTotalMovies(movieCount || 0);
    setTotalViews(totalViewsCalculated);
    setTotalUsers(userCount || 0);
    setActiveSubscribers(subscriberCount || 0);

    setTopMovies(topMoviesData || []);
    setRecentMovies(recentMoviesData || []);

    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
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
        <FloatingHeader onLogout={handleLogout} />
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#E50914"]} // Netflix red
          tintColor="#E50914"
        />
      }
    >
      <View style={styles.headerRow}>
  <View>
    <Text style={styles.header}>Admin Dashboard</Text>
    <Text style={styles.subtitle}>OTT platform analytics overview</Text>
  </View>

</View>
      {/* Stats Cards */}
      <View style={styles.grid}>
        <StatCard title="Total Movies" value={totalMovies} icon="film" />
        <StatCard title="Total Views" value={totalViews} icon="eye" />
        <StatCard title="Total Users" value={totalUsers} icon="people" />
        <StatCard title="Subscribers" value={activeSubscribers} icon="card" />
      </View>

      {/* Top Movies */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔥 Top 5 Most Watched</Text>

        {topMovies.map((movie, index) => (
          <View key={movie.id} style={styles.row}>
            <Text style={styles.rank}>{index + 1}</Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.movieTitle}>{movie.title}</Text>
              <Text style={styles.movieMeta}>
                {movie.view_count || 0} views
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Recent Movies */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🆕 Recently Added</Text>

        {recentMovies.map((movie) => (
          <View key={movie.id} style={styles.row}>
            <Ionicons name="film-outline" size={18} color="#aaa" />

            <View style={{ marginLeft: 10 }}>
              <Text style={styles.movieTitle}>{movie.title}</Text>
              <Text style={styles.movieMeta}>
                {movie.release_date
                  ? new Date(movie.release_date).toLocaleDateString()
                  : "Unknown date"}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Simple Views Chart */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📊 Views Distribution</Text>

        {topMovies.map((movie) => {
          const max = topMovies[0]?.view_count || 1;
          const widthPercent = ((movie.view_count || 0) / max) * 100;

          return (
            <View key={movie.id} style={{ marginBottom: 10 }}>
              <Text style={styles.movieMeta}>{movie.title}</Text>

              <View style={styles.chartBarBg}>
                <View
                  style={[styles.chartBar, { width: `${widthPercent}%` }]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
    </View>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: any;
}) {
  return (
    <View style={styles.card}>
      <Ionicons name={icon} size={26} color="#E50914" />
      <Text style={styles.cardValue}>{value}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f0f",
    padding: 16,
  },

  headerRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 2,
},

logoutButton: {
  backgroundColor: "#E50914",
  paddingHorizontal: 16,
  paddingVertical: 6,
  borderRadius: 6,
},

logoutText: {
  color: "white",
  fontWeight: "600",
},
  header: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
  },

  subtitle: {
    color: "#aaa",
    marginBottom: 5,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  card: {
    width: "48%",
    backgroundColor: "#1a1a1a",
    padding: 20,
    borderRadius: 12,
    marginBottom: 5,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(33, 31, 31, 0.4)",
  },

  cardValue: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#E50914",
    marginTop: 6,
  },

  cardTitle: {
    color: "#aaa",
    marginTop: 4,
  },

  section: {
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 0.9,
    borderTopColor: "rgba(255,255,255,0.08)",
  },

  sectionTitle: {
    fontSize: 18,
    color: "white",
    fontWeight: "600",
    marginBottom: 5,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },

  rank: {
    fontSize: 18,
    color: "#E50914",
    width: 24,
  },

  movieTitle: {
    color: "white",
    fontSize: 15,
  },

  movieMeta: {
    color: "#aaa",
    fontSize: 12,
  },

  chartBarBg: {
    height: 8,
    backgroundColor: "#222",
    borderRadius: 5,
    marginTop: 4,
  },

  chartBar: {
    height: 8,
    backgroundColor: "#E50914",
    borderRadius: 5,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f0f0f",
  },
});