import DateTimePicker from "@react-native-community/datetimepicker";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import {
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

// Media upload screen for admins: choose poster and video files, set metadata, and persist new movies to the database.

const fromCsv = (csv: string) =>
  csv
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

const POSTER_BUCKET = "videos and images";
const VIDEO_BUCKET = "videos and images";

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
};

export default function Upload() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genreCsv, setGenreCsv] = useState("");
  const [regionCsv, setRegionCsv] = useState("");
  const [languageCsv, setLanguageCsv] = useState("");
  const [releaseDate, setReleaseDate] = useState(""); // ISO string (date+time)
  const [expiryDate, setExpiryDate] = useState(""); // ISO string (date+time)
  const [duration, setDuration] = useState("");
  const [subscriptionType, setSubscriptionType] = useState<
    "free" | "premium" | ""
  >("");
  const [posterUrl, setPosterUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [showReleaseDatePicker, setShowReleaseDatePicker] = useState(false);
  const [showReleaseTimePicker, setShowReleaseTimePicker] = useState(false);
  const [showExpiryDatePicker, setShowExpiryDatePicker] = useState(false);
  const [showExpiryTimePicker, setShowExpiryTimePicker] = useState(false);
  const [pendingReleaseDate, setPendingReleaseDate] = useState<Date | null>(
    null
  );
  const [pendingExpiryDate, setPendingExpiryDate] = useState<Date | null>(null);

  const uploadToBucket = async (
  bucket: string,
  folder: string,
  file: DocumentPicker.DocumentPickerAsset
) => {
  const fileName = file.name ?? "file";
  const ext = fileName.includes(".") ? fileName.split(".").pop() : "";

  const path = `${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}${ext ? `.${ext}` : ""}`;

  const response = await fetch(file.uri);
  const arrayBuffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, arrayBuffer, {
      contentType: file.mimeType || "application/octet-stream",
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);

  return data.publicUrl;
};

  const handlePickPoster = async () => {
    try {
      setUploadingPoster(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) {
        setUploadingPoster(false);
        return;
      }

      const asset = result.assets[0];
      const publicUrl = await uploadToBucket(POSTER_BUCKET, "posters", asset);
      setPosterUrl(publicUrl);
    } catch (err: any) {
      Alert.alert("Poster upload failed", err.message ?? "Unknown error");
    } finally {
      setUploadingPoster(false);
    }
  };

  const handlePickVideo = async () => {
    try {
      setUploadingVideo(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: ["video/*", "application/vnd.apple.mpegurl", "application/x-mpegURL"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) {
        setUploadingVideo(false);
        return;
      }

      const asset = result.assets[0];
      const publicUrl = await uploadToBucket(VIDEO_BUCKET, "videos and images", asset);
      setVideoUrl(publicUrl);
    } catch (err: any) {
      Alert.alert("Video upload failed", err.message ?? "Unknown error");
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleCreate = async () => {
    const { data } = await supabase.auth.getUser();
    console.log("USER:", data);
    if (!title.trim()) {
      Alert.alert("Validation", "Title is required.");
      return;
    }
    if (!videoUrl.trim()) {
      Alert.alert(
        "Validation",
        "Please upload or provide a video URL first."
      );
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

    const { error } = await supabase.from("movies").insert([
      {
        title: title.trim(),
        description: description.trim() || null,
        genre: fromCsv(genreCsv),
        region: fromCsv(regionCsv),
        language: fromCsv(languageCsv),
        release_date: releaseDate.trim() || null,
        expiry_date: expiryDate.trim() || null,
        duration: duration ? Number(duration) : null,
        subscription_type: subscriptionType || null,
        poster_url: posterUrl.trim() || null,
        video_url: videoUrl.trim(),
      },
    ]);

    setSaving(false);

    if (error) {
      console.log("INSERT ERROR:", error);
      Alert.alert("Error", JSON.stringify(error));
      return;
    }

    setTitle("");
    setDescription("");
    setGenreCsv("");
    setRegionCsv("");
    setLanguageCsv("");
    setReleaseDate("");
    setExpiryDate("");
    setDuration("");
    setSubscriptionType("");
    setPosterUrl("");
    setVideoUrl("");

    Alert.alert("Success", "Movie created successfully.");
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
    
    <FloatingHeader />

    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom:10 }}
    >
      <Text style={styles.header}>Upload / Register Media</Text>
      <Text style={styles.subtitle}>
        Pick poster and video files; URLs are generated automatically.
      </Text>

      <View style={styles.card}>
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
              placeholder="Release datetime (ISO, e.g. 2026-03-04T18:30:00Z)"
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
              placeholder="Expiry datetime (ISO, e.g. 2026-03-10T23:59:00Z)"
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

        {Platform.OS !== "web" && showReleaseDatePicker && (
          <DateTimePicker
            value={releaseDate ? new Date(releaseDate) : new Date()}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setShowReleaseDatePicker(false);
              if (!date) return;
              const base = new Date(date);
              setPendingReleaseDate(base);
              setShowReleaseTimePicker(true);
            }}
          />
        )}

        {Platform.OS !== "web" && showReleaseTimePicker && (
          <DateTimePicker
            value={
              releaseDate
                ? new Date(releaseDate)
                : pendingReleaseDate ?? new Date()
            }
            mode="time"
            display="default"
            onChange={(event, time) => {
              setShowReleaseTimePicker(false);
              if (!time) return;
              const base = pendingReleaseDate
                ? new Date(pendingReleaseDate)
                : releaseDate
                ? new Date(releaseDate)
                : new Date();
              base.setHours(time.getHours(), time.getMinutes(), 0, 0);
              setReleaseDate(base.toISOString());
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
              if (!date) return;
              const base = new Date(date);
              setPendingExpiryDate(base);
              setShowExpiryTimePicker(true);
            }}
          />
        )}

        {Platform.OS !== "web" && showExpiryTimePicker && (
          <DateTimePicker
            value={
              expiryDate
                ? new Date(expiryDate)
                : pendingExpiryDate ?? new Date()
            }
            mode="time"
            display="default"
            onChange={(event, time) => {
              setShowExpiryTimePicker(false);
              if (!time) return;
              const base = pendingExpiryDate
                ? new Date(pendingExpiryDate)
                : expiryDate
                ? new Date(expiryDate)
                : new Date();
              base.setHours(time.getHours(), time.getMinutes(), 0, 0);
              setExpiryDate(base.toISOString());
              setPendingExpiryDate(null);
            }}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Duration (minutes)"
          keyboardType="numeric"
          value={duration}
          onChangeText={setDuration}
        />

        <TextInput
          style={styles.input}
          placeholder="Subscription type (free or premium)"
          value={subscriptionType}
          onChangeText={(value) =>
            setSubscriptionType(value as "free" | "premium" | "")
          }
        />

        <View style={styles.uploadRow}>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handlePickPoster}
            disabled={uploadingPoster}
          >
            <Text style={styles.uploadButtonText}>
              {uploadingPoster ? "Uploading poster..." : "Pick poster image"}
            </Text>
          </TouchableOpacity>
        </View>
        {!!posterUrl && (
          <Text style={styles.urlPreview} numberOfLines={1}>
            Poster URL: {posterUrl}
          </Text>
        )}

        <View style={styles.uploadRow}>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handlePickVideo}
            disabled={uploadingVideo}
          >
            <Text style={styles.uploadButtonText}>
              {uploadingVideo ? "Uploading video..." : "Pick video / HLS file"}
            </Text>
          </TouchableOpacity>
        </View>
        {!!videoUrl && (
          <Text style={styles.urlPreview} numberOfLines={1}>
            Video URL: {videoUrl}
          </Text>
        )}

        <TouchableOpacity
          style={styles.button}
          onPress={handleCreate}
          disabled={saving || uploadingPoster || uploadingVideo}
        >
          <Text style={styles.buttonText}>
            {saving ? "Creating..." : "Create Movie"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  subtitle: {
    marginTop: 2,
    marginBottom: 2,
    color: "#666",
  },
  card: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    marginTop: 2,
    elevation: 2,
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
    gap: 2,
    marginBottom: 4,
  },
  flex: {
    flex: 1,
  },
  uploadRow: {
    marginTop: 8,
    marginBottom: 4,
  },
  dateButton: {
    justifyContent: "center",
  },
  dateButtonText: {
    fontSize: 14,
    color: "#111827",
  },
  uploadButton: {
    backgroundColor: "#111827",
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: "center",
  },
  uploadButtonText: {
    color: "white",
    fontWeight: "500",
  },
  urlPreview: {
    fontSize: 12,
    color: "#6b7280",
    marginBottom: 4,
  },
  button: {
    marginTop: 8,
    backgroundColor: "#2563eb",
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "600",
  },
});