import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient"; // For gradient overlays on movie posters
import { useRouter } from "expo-router"; // Navigation hook for routing between screens
import { useCallback, useEffect, useRef, useState } from "react"; // React hooks for state and lifecycle management
import {
  ActivityIndicator, // Loading spinner component
  Dimensions, // Get device screen dimensions
  Image, // Display images (movie posters)
  ScrollView, // Scrollable container for content
  StyleSheet, // Style definitions
  Text, // Text display component
  TextInput, // User input field for search
  TouchableOpacity, // Touchable button component
  View, // Basic container component
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase"; // Database service client

const { width } = Dimensions.get("window"); // Get screen width for responsive sizing
const SEARCH_DEBOUNCE_MS = 400; // Wait 400ms after user stops typing before searching
const DEFAULT_CONTENT_LIMIT = 1000; // Limit query results to prevent loading entire database

// Predefined filter options for content discovery
const GENRES = ["Action", "Comedy", "Drama", "Horror", "Sci-Fi"];
const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil"];

type Movie = {
  id: string; // Unique movie identifier
  title: string; // Movie title
  genre: string[]; // Array of genres
  region: string[]; // Available regions
  expiry_date: string; // Content expiration date
  subscription_type: string; // Free or premium content
  poster_url: string | null; // Movie poster image URL
  language?: string[]; // Available languages (optional)
};

export default function SearchScreen() {
  const router = useRouter(); // Navigation router for screen transitions
  const [searchInput, setSearchInput] = useState(""); // User typed search query
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]); // Genre filter state
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]); // Language filter state
  const [results, setResults] = useState<Movie[]>([]); // Search result movies
  const [loading, setLoading] = useState(false); // Track search request loading
  const [error, setError] = useState<string | null>(null); // Search error message
  const [hasSearched, setHasSearched] = useState(false); // Track if search has been performed
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null); // Debounce timer reference

  const runSearch = useCallback(async () => {
    // Verify user is authenticated before searching
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      router.replace("/(auth)"); // Redirect to login if not authenticated
      return;
    }

    setError(null); // Clear any previous errors
    setLoading(true); // Show loading indicator
    setHasSearched(true); // Mark that search has been executed

    try {
      // Only show non-expired content
      const todayISO = new Date().toISOString(); // Current date in ISO format
      const trimmedQuery = searchInput.trim(); // Remove whitespace from search input

      // Build dynamic query with optional text search
      let query = supabase
        .from("movies") // Query the movies table
        .select("*") // Select all columns
        .gt("expiry_date", todayISO) // Filter by expiry date (greater than today)
        .limit(DEFAULT_CONTENT_LIMIT); // Limit results to prevent overload

      // Add text search if user typed a query (searches title field)
      if (trimmedQuery.length > 0) {
        query = query.ilike("title", `%${trimmedQuery}%`); // Case-insensitive partial match
      }

      // Add genre filter if selected
      if (selectedGenres.length > 0) {
        query = query.overlaps("genre", selectedGenres); // Check if arrays overlap
      }

      const { data, error: fetchError } = await query; // Execute the query

      if (fetchError) {
        setError("Network error. Please try again."); // Set error message
        setResults([]); // Clear results
        return;
      }

      let list = (data as Movie[]) ?? []; // Type cast and handle null

      // Apply language filter client-side (not available in DB query)
      if (selectedLanguages.length > 0 && list.length > 0) {
        list = list.filter((m) => {
          const langs = m.language ?? []; // Handle optional languages array
          return selectedLanguages.some((l) => langs.includes(l)); // Check if any selected language matches
        });
      }

      setResults(list); // Update results state
    } catch {
      setError("Network error. Please try again."); // Handle any unexpected errors
      setResults([]); // Clear results
    } finally {
      setLoading(false); // Hide loading indicator
    }
  }, [searchInput, selectedGenres, selectedLanguages, router]); // Dependencies for useCallback

  const filterTouchedRef = useRef(false); // Track if user has interacted with filters

  useEffect(() => {
    runSearch(); // Initial search on component mount
  }, []);

  const isFirstInputRender = useRef(true); // Prevent search on first render

  useEffect(() => {
    if (isFirstInputRender.current) {
      isFirstInputRender.current = false; // Skip first render
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current); // Clear existing timer
    debounceRef.current = setTimeout(() => {
      runSearch(); // Execute search after debounce delay
      debounceRef.current = null; // Reset timer reference
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current); // Cleanup on unmount
    };
  }, [searchInput]); // Trigger when search input changes

  useEffect(() => {
    if (!filterTouchedRef.current) return; // Skip if filters haven't been touched
    runSearch(); // Search immediately when filters change
  }, [selectedGenres, selectedLanguages]); // Trigger when filter selections change

  const toggleGenre = (genre: string) => {
    filterTouchedRef.current = true; // Mark filter as touched
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre] // Toggle genre selection
    );
  };

  const toggleLanguage = (lang: string) => {
    filterTouchedRef.current = true; // Mark filter as touched
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang] // Toggle language selection
    );
  };

  const clearFilters = () => {
    setSelectedGenres([]); // Clear genre selections
    setSelectedLanguages([]); // Clear language selections
    setSearchInput(""); // Clear search input
    setHasSearched(false); // Reset search state
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
        
        <FloatingHeader />
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          style={styles.searchInput}
          placeholder="Search by movie name"
          placeholderTextColor="#666"
          value={searchInput}
          onChangeText={setSearchInput}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.filterLabel}>Genre</Text>
        <View style={styles.chipRow}>
          {GENRES.map((genre) => (
            <TouchableOpacity
              key={genre}
              style={[
                styles.chip,
                selectedGenres.includes(genre) && styles.chipSelected,
              ]}
              onPress={() => toggleGenre(genre)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedGenres.includes(genre) && styles.chipTextSelected,
                ]}
              >
                {genre}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.filterLabel}>Language</Text>
        <View style={styles.chipRow}>
          {LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang}
              style={[
                styles.chip,
                selectedLanguages.includes(lang) && styles.chipSelected,
              ]}
              onPress={() => toggleLanguage(lang)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedLanguages.includes(lang) && styles.chipTextSelected,
                ]}
              >
                {lang}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
          <Text style={styles.clearButtonText}>Clear filters</Text>
        </TouchableOpacity>

        {loading && (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#E50914" />
            <Text style={styles.loadingText}>Searching…</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.messageWrap}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={runSearch}>
              <Text style={styles.retryButtonText}>Try again</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && !error && hasSearched && results.length === 0 && (
          <View style={styles.messageWrap}>
            <Text style={styles.noResultsText}>No results found</Text>
          </View>
        )}

        {!loading && !error && results.length > 0 && (
          <>
            <Text style={styles.resultsHeading}>
              {searchInput.trim() || selectedGenres.length > 0 || selectedLanguages.length > 0
                ? `${results.length} result${results.length !== 1 ? "s" : ""}`
                : "Movies available"}
            </Text>
            <View style={styles.resultsGrid}>
              {results.map((movie) => (
                <TouchableOpacity
                  key={movie.id}
                  style={styles.card}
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
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f0f" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingTop: 12, paddingBottom: 40 },
  searchInput: {
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#fff",
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 10,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "#333",
  },
  chipSelected: { backgroundColor: "#E50914", borderColor: "#E50914" },
  chipText: { color: "#ccc", fontSize: 14, fontWeight: "500" },
  chipTextSelected: { color: "#fff" },
  clearButton: {
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  clearButtonText: { color: "#888", fontWeight: "600" },
  loadingWrap: { paddingVertical: 40, alignItems: "center" },
  loadingText: { color: "#888", marginTop: 12 },
  messageWrap: { paddingVertical: 40, alignItems: "center" },
  errorText: { color: "#fff", marginBottom: 12, textAlign: "center" },
  noResultsText: { color: "#888", fontSize: 16 },
  retryButton: {
    backgroundColor: "#E50914",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: { color: "#fff", fontWeight: "bold" },
  resultsHeading: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 16,
  },
  resultsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: width * 0.3,
    height: (width * 0.3) * 1.5,
    marginBottom: 16,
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
    bottom: 6,
    left: 6,
    right: 6,
    color: "#fff",
    fontSize: 11,
    fontWeight: "600",
  },
  posterPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 6,
  },
  placeholderTitle: {
    color: "#fff",
    fontSize: 11,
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
  premiumText: { fontSize: 8, fontWeight: "bold", color: "#000" },
});
