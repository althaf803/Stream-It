import DateTimePicker from "@react-native-community/datetimepicker";
import * as DocumentPicker from "expo-document-picker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase";

type Movie = {
  id: string; // Database id for the movie row.
  title: string; // Movie title shown in the list and form.
  description: string | null; // Optional synopsis text.
  genre: string[] | null; // Stored as an array in Supabase.
  region: string[] | null; // Region availability tags.
  language: string[] | null; // Language tags for the movie.
  expiry_date: string | null; // Optional expiry timestamp.
  release_date: string | null; // Optional release timestamp.
  duration: number | null; // Duration in minutes.
  poster_url: string | null; // Public poster asset URL.
  video_url: string | null; // Public video asset URL.
  subscription_type: "free" | "premium" | null; // Access tier for the content.
  view_count: number | null; // View count shown in the list.
};

export default function ManageContent() {
  const [loading, setLoading] = useState(true); // Controls the initial list loader.
  const [saving, setSaving] = useState(false); // Prevents duplicate save actions.
  const [items, setItems] = useState<Movie[]>([]); // Movies fetched from Supabase.
  const [selectedId, setSelectedId] = useState<string | null>(null); // Active movie being edited.
  const [uploadingPoster, setUploadingPoster] = useState(false); // Poster upload progress flag.
  const [uploadingVideo, setUploadingVideo] = useState(false); // Video upload progress flag.
  const [title, setTitle] = useState(""); // Form value for title.
  const [description, setDescription] = useState(""); // Form value for description.
  const [genreCsv, setGenreCsv] = useState(""); // Comma-separated genres for editing.
  const [regionCsv, setRegionCsv] = useState(""); // Comma-separated regions for editing.
  const [languageCsv, setLanguageCsv] = useState(""); // Comma-separated languages for editing.
  const [expiryDate, setExpiryDate] = useState(""); // ISO string (date+time)
  const [releaseDate, setReleaseDate] = useState(""); // ISO string (date+time)
  const [duration, setDuration] = useState(""); // Raw duration input before number conversion.
  const [newPosterUrl, setNewPosterUrl] = useState(""); // Staged poster URL waiting for save.
  const [newVideoUrl, setNewVideoUrl] = useState(""); // Staged video URL waiting for save.
  const [posterUrl, setPosterUrl] = useState(""); // Current saved poster URL.
  const [videoUrl, setVideoUrl] = useState(""); // Current saved video URL.
  const [subscriptionType, setSubscriptionType] = useState<
    "free" | "premium" | ""
  >(""); // Form value for subscription tier.
  const [showReleaseDatePicker, setShowReleaseDatePicker] = useState(false); // Toggles native release date picker.
  const [showReleaseTimePicker, setShowReleaseTimePicker] = useState(false); // Toggles native release time picker.
  const [showExpiryDatePicker, setShowExpiryDatePicker] = useState(false); // Toggles native expiry date picker.
  const [showExpiryTimePicker, setShowExpiryTimePicker] = useState(false); // Toggles native expiry time picker.
  const [pendingReleaseDate, setPendingReleaseDate] = useState<Date | null>(
    null
  ); // Holds the picked release date until time is selected.
  const [pendingExpiryDate, setPendingExpiryDate] = useState<Date | null>(null); // Holds the picked expiry date until time is selected.

  useEffect(() => {
    loadMovies();
  }, []);

  const BUCKET = "videos and images"; // Shared storage bucket for posters and videos.
  const formatDateTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso; // Fallback to raw value if the date is invalid.
    return d.toLocaleString();
  };

  const loadMovies = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("movies")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      Alert.alert("Error", error.message);
    } else if (data) {
      setItems(data as Movie[]);
    }
    setLoading(false);
  };

  const toCsv = (arr: string[] | null) =>
    Array.isArray(arr) && arr.length ? arr.join(", ") : ""; // Converts stored arrays into comma-separated text.

  const fromCsv = (csv: string) =>
    csv
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean); // Removes empty items after splitting CSV input.

  const resetForm = () => {
    setSelectedId(null);
    setTitle("");
    setDescription("");
    setGenreCsv("");
    setRegionCsv("");
    setLanguageCsv("");
    setExpiryDate("");
    setReleaseDate("");
    setDuration("");
    setPosterUrl("");
    setVideoUrl("");
    setSubscriptionType("");
  };

  const handleSelect = (movie: Movie) => {
    setSelectedId(movie.id);
    setTitle(movie.title ?? "");
    setDescription(movie.description ?? "");
    setGenreCsv(toCsv(movie.genre));
    setRegionCsv(toCsv(movie.region));
    setLanguageCsv(toCsv(movie.language));
    setExpiryDate(movie.expiry_date ?? "");
    setReleaseDate(movie.release_date ?? "");
    setDuration(movie.duration ? String(movie.duration) : "");
    setPosterUrl(movie.poster_url ?? "");
    setVideoUrl(movie.video_url ?? "");
    setSubscriptionType(movie.subscription_type ?? "");
  };

  const uploadToBucket = async (folder: string, file: any) => {
    const fileName = file.name ?? "file";
    const ext = fileName.includes(".") ? fileName.split(".").pop() : "";

    const path = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${ext}`; // Builds a unique storage path to avoid collisions.

    const response = await fetch(file.uri); // Reads the picked local file before upload.
    const arrayBuffer = await response.arrayBuffer();

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, arrayBuffer, {
        contentType: file.mimeType || "application/octet-stream",
      });

    if (error) throw error;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path); // Converts the uploaded path into a public URL.

    return { url: data.publicUrl, path };
  };
  const deleteFromBucket = async (url: string) => {
    if (!url) return;

    const path = url.split("/storage/v1/object/public/")[1].split("/").slice(1).join("/"); // Extracts the storage object path from the public URL.

    await supabase.storage.from(BUCKET).remove([path]);
  };
  const handleChangePoster = async () => {
  if (!selectedId) return;

  try {
    setUploadingPoster(true);

    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/*"],
      copyToCacheDirectory: true,
    });

    if (result.canceled) return;

    const file = result.assets[0]; // Expo DocumentPicker returns selected files inside assets.

    const upload = await uploadToBucket("posters", file);

    setNewPosterUrl(upload.url); // Stage the new poster until save confirms the DB update.

  } catch (err: any) {
    Alert.alert("Poster upload failed", err.message);
  } finally {
    setUploadingPoster(false);
  }
};
  const handleChangeVideo = async () => {
  if (!selectedId) return;

  try {
    setUploadingVideo(true);

    const result = await DocumentPicker.getDocumentAsync({
      type: ["video/*"],
      copyToCacheDirectory: true,
    });

    if (result.canceled) return;

    const file = result.assets[0]; // Expo DocumentPicker returns selected files inside assets.

    const upload = await uploadToBucket("videos", file);

    setNewVideoUrl(upload.url); // Stage the new video until save confirms the DB update.

  } catch (err: any) {
    Alert.alert("Video upload failed", err.message);
  } finally {
    setUploadingVideo(false);
  }
};

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Title is required.");
      return;
    }
    if (!videoUrl.trim()) {
      Alert.alert("Validation", "Video URL is required.");
      return;
    }
    if (
      subscriptionType &&
      subscriptionType !== "free" &&
      subscriptionType !== "premium"
      ) {
        Alert.alert("Validation", "Subscription must be 'free' or 'premium'");
        return;
      }
    setSaving(true);

    const payload: Record<string, unknown> = {
      title: title.trim(),
      description: description.trim() || null,
      genre: fromCsv(genreCsv),
      region: fromCsv(regionCsv),
      language: fromCsv(languageCsv),
      expiry_date: expiryDate.trim() || null,
      release_date: releaseDate.trim() || null,
      duration: duration ? Number(duration) : null, // Avoids storing NaN when the field is empty.
      poster_url: newPosterUrl.trim() || posterUrl.trim() || null,
      video_url: newVideoUrl.trim() || videoUrl.trim() || null,
      subscription_type: subscriptionType || null,
    };

    let error;

    if (selectedId) {
      const { error: updateError } = await supabase
        .from("movies")
        .update(payload)
        .eq("id", selectedId);
      error = updateError || undefined;
    } else {
      const { error: insertError } = await supabase.from("movies").insert([
        payload,
      ]);
      error = insertError || undefined;
    }

    if (error) {
  Alert.alert("Error", error.message);
} else {

  if (newPosterUrl && posterUrl) {
    await deleteFromBucket(posterUrl); // Deletes the old poster only after save succeeds.
  }

  if (newVideoUrl && videoUrl) {
    await deleteFromBucket(videoUrl); // Deletes the old video only after save succeeds.
  }

  setPosterUrl(newPosterUrl || posterUrl); // Promote staged poster URL into current form state.
  setVideoUrl(newVideoUrl || videoUrl); // Promote staged video URL into current form state.

  setNewPosterUrl("");
  setNewVideoUrl("");

  await loadMovies();

  if (!selectedId) {
    resetForm();
  }
}

    setSaving(false);
  };

  const handleDelete = async () => {
    if (!selectedId) return;

    Alert.alert("Delete movie", "Are you sure you want to delete this movie?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase
            .from("movies")
            .delete()
            .eq("id", selectedId);

          if (error) {
            Alert.alert("Error", error.message);
          } else {
            resetForm();
            loadMovies();
          }
        },
      },
    ]);
  };

return (
  <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
    
    <FloatingHeader />

  <View style={styles.container}>
    <Text style={styles.header}>Manage Movies</Text>
    <Text style={styles.subtitle}>
      Update, and delete OTT catalog entries.
    </Text>

    {loading ? (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    ) : (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 10 }}
      >

        {!selectedId && (
          <View style={styles.disabledCard}>
            <Text style={styles.disabledText}>
              Select a movie below to edit.
            </Text>
          </View>
        )}

        <View
          style={[
            styles.card,
            !selectedId && { opacity: 0.5 }
          ]}
          pointerEvents={selectedId ? "auto" : "none"}
        >
          <Text style={styles.cardTitle}>
            {selectedId ? "Edit Movie" : "New Movie"}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Title *"
            value={title}
            onChangeText={setTitle}
          />

          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Description"
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <TextInput
            style={styles.input}
            placeholder="Genres (comma separated, e.g. Action, Drama)"
            value={genreCsv}
            onChangeText={setGenreCsv}
          />

          <TextInput
            style={styles.input}
            placeholder="Regions (comma separated, e.g. US, IN)"
            value={regionCsv}
            onChangeText={setRegionCsv}
          />

          <TextInput
            style={styles.input}
            placeholder="Languages (comma separated, e.g. English, Hindi)"
            value={languageCsv}
            onChangeText={setLanguageCsv}
          />

          <View style={styles.row}>
            {Platform.OS === "web" ? (
              <TextInput
                style={[styles.input, styles.flex]}
                placeholder="Release datetime"
                value={releaseDate}
                onChangeText={setReleaseDate}
              />
            ) : (
              <TouchableOpacity
                style={[styles.input, styles.flex, styles.dateButton]}
                onPress={() => setShowReleaseDatePicker(true)}
              >
                <Text style={styles.dateButtonText}>
                  {releaseDate
                    ? `Release: ${formatDateTime(releaseDate)}`
                    : "Pick release date & time"}
                </Text>
              </TouchableOpacity>
            )}

            {Platform.OS === "web" ? (
              <TextInput
                style={[styles.input, styles.flex]}
                placeholder="Expiry datetime"
                value={expiryDate}
                onChangeText={setExpiryDate}
              />
            ) : (
              <TouchableOpacity
                style={[styles.input, styles.flex, styles.dateButton]}
                onPress={() => setShowExpiryDatePicker(true)}
              >
                <Text style={styles.dateButtonText}>
                  {expiryDate
                    ? `Expiry: ${formatDateTime(expiryDate)}`
                    : "Pick expiry date & time"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.flex]}
              placeholder="Duration (minutes)"
              keyboardType="numeric"
              value={duration}
              onChangeText={setDuration}
            />
          </View>

          <TextInput
            style={styles.input}
            placeholder="Subscription type (free or premium)"
            value={subscriptionType}
            onChangeText={(value) =>
              setSubscriptionType(value as "free" | "premium" | "")
            }
          />

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleChangePoster}
            disabled={!selectedId || uploadingPoster}
          >
            <Text style={styles.uploadButtonText}>
              {uploadingPoster ? "Uploading..." : "Change Poster"}
            </Text>
          </TouchableOpacity>

          {posterUrl ? (
            <Text style={styles.urlPreview}>Poster selected</Text>
          ) : null}

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleChangeVideo}
            disabled={!selectedId || uploadingVideo}
          >
            <Text style={styles.uploadButtonText}>
              {uploadingVideo ? "Uploading..." : "Change Video"}
            </Text>
          </TouchableOpacity>

          {videoUrl ? (
            <Text style={styles.urlPreview}>Video selected</Text>
          ) : null}

          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={handleSave}
              disabled={saving || !selectedId}
            >
              <Text style={styles.buttonText}>
                {saving ? "Saving..." : "Save"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={resetForm}
              disabled={saving}
            >
              <Text style={styles.secondaryButtonText}>Clear</Text>
            </TouchableOpacity>

            {selectedId && (
              <TouchableOpacity
                style={[styles.button, styles.deleteButton]}
                onPress={handleDelete}
                disabled={saving}
              >
                <Text style={styles.buttonText}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Existing Movies</Text>

        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.listItem,
              selectedId === item.id && styles.listItemSelected,
            ]}
            onPress={() => handleSelect(item)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.listItemTitle}>{item.title}</Text>
              <Text style={styles.listItemMeta}>
                {(item.subscription_type || "free").toUpperCase()} ·{" "}
                {toCsv(item.genre) || "No genres"}
              </Text>
            </View>
            {typeof item.view_count === "number" && (
              <Text style={styles.viewCount}>
                {item.view_count} view{item.view_count === 1 ? "" : "s"}
              </Text>
            )}
          </TouchableOpacity>
        ))}

        {!items.length && (
          <Text style={styles.emptyText}>
            No movies yet. Create your first entry above.
          </Text>
        )}
{Platform.OS !== "web" && showReleaseDatePicker && (
  <DateTimePicker
    value={releaseDate ? new Date(releaseDate) : new Date()}
    mode="date"
    display="default"
    onChange={(event, date) => {
      setShowReleaseDatePicker(false);

      if (event.type === "dismissed" || !date) return;

      setPendingReleaseDate(date);
      setShowReleaseTimePicker(true);
    }}
  />
)}

{Platform.OS !== "web" && showReleaseTimePicker && (
  <DateTimePicker
    value={pendingReleaseDate || new Date()}
    mode="time"
    display="default"
    onChange={(event, time) => {
      setShowReleaseTimePicker(false);

      if (event.type === "dismissed" || !time || !pendingReleaseDate) return;

      const finalDate = new Date(pendingReleaseDate);

      finalDate.setHours(time.getHours());
      finalDate.setMinutes(time.getMinutes());
      finalDate.setSeconds(0);

      setReleaseDate(finalDate.toISOString());
      setPendingReleaseDate(null);
    }}
  />
)}

{Platform.OS !== "web" && showExpiryDatePicker && (
  <DateTimePicker
    value={expiryDate ? new Date(expiryDate) : new Date()}
    mode="date"
    display="default"
    onChange={(event, date) => {
      setShowExpiryDatePicker(false);

      if (event.type === "dismissed" || !date) return;

      setPendingExpiryDate(date);
      setShowExpiryTimePicker(true);
    }}
  />
)}

{Platform.OS !== "web" && showExpiryTimePicker && (
  <DateTimePicker
    value={pendingExpiryDate || new Date()}
    mode="time"
    display="default"
    onChange={(event, time) => {
      setShowExpiryTimePicker(false);

      if (event.type === "dismissed" || !time || !pendingExpiryDate) return;

      const finalDate = new Date(pendingExpiryDate);

      finalDate.setHours(time.getHours());
      finalDate.setMinutes(time.getMinutes());
      finalDate.setSeconds(0);

      setExpiryDate(finalDate.toISOString());
      setPendingExpiryDate(null);
    }}
  />
)}
      </ScrollView>
    )}
  </View>
  </View>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    fontSize: 20,
    fontWeight: "700",
    color: "white",
  },
  disabledCard: {
  backgroundColor: "#f3f4f6",
  padding: 20,
  borderRadius: 8,
  alignItems: "center",
  marginBottom: 16,
},

disabledText: {
  color: "#6b7280",
  fontStyle: "italic",
},
  subtitle: {
    marginTop: 4,
    marginBottom: 12,
    color: "#666",
  },
  uploadButton: {
  backgroundColor: "#111827",
  paddingVertical: 10,
  borderRadius: 6,
  alignItems: "center",
  marginBottom: 8,
},

uploadButtonText: {
  color: "white",
  fontWeight: "500",
},

urlPreview: {
  fontSize: 12,
  color: "#6b7280",
  marginBottom: 8,
},
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
  },
  card: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
    fontSize: 14,
  },
  multiline: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  flex: {
    flex: 1,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#999",
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  checkboxLabel: {
    fontSize: 14,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: "center",
  },
  saveButton: {
    flex: 1.2,
    backgroundColor: "#16a34a",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#e5e7eb",
  },
  deleteButton: {
    flex: 1,
    backgroundColor: "#dc2626",
  },
  buttonText: {
    color: "white",
    fontWeight: "600",
  },
  secondaryButtonText: {
    color: "#111827",
    fontWeight: "500",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  listItem: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 8,
    backgroundColor: "white",
  },
  listItemSelected: {
    borderColor: "#2563eb",
  },
  listItemTitle: {
    fontWeight: "600",
    marginBottom: 2,
  },
  listItemMeta: {
    fontSize: 12,
    color: "#6b7280",
  },
  emptyText: {
    marginTop: 8,
    color: "#6b7280",
    fontStyle: "italic",
  },
  dateButton: {
    justifyContent: "center",
  },
  dateButtonText: {
    fontSize: 14,
    color: "#111827",
  },
  viewCount: {
    fontSize: 12,
    color: "#4b5563",
  },
});
