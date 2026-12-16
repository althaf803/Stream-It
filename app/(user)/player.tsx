import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import Video from "react-native-video";
import { supabase } from "../../services/supabase";

export default function Player() {
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const videoRef = useRef<any>(null);

  const [isCompleted, setIsCompleted] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [movie, setMovie] = useState<any>(null);
  const [resumePosition, setResumePosition] = useState(0);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [lastSavedTime, setLastSavedTime] = useState(0);
  const [hasCountedView, setHasCountedView] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    return () => {
      if (isCompleted) return;

      if (currentPosition > 0 && movie && userId) {
        supabase.from("watch_history").upsert(
          {
            user_id: userId,
            movie_id: movie.id,
            last_position: Math.floor(currentPosition),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,movie_id" }
        );
      }
    };
  }, [currentPosition, movie, userId, isCompleted]);

  const initialize = async () => {
    try {
      setLoading(true);

      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        router.replace("/(auth)");
        return;
      }

      const uid = sessionData.session.user.id;
      setUserId(uid);

      const [movieRes, historyRes] = await Promise.all([
        supabase.from("movies").select("*").eq("id", id).single(),
        supabase
          .from("watch_history")
          .select("last_position")
          .eq("user_id", uid)
          .eq("movie_id", id)
          .maybeSingle(),
      ]);

      if (movieRes.error || !movieRes.data) {
        setError("Movie not found.");
        return;
      }

      setMovie(movieRes.data);

      if (historyRes.data?.last_position) {
        setResumePosition(historyRes.data.last_position);
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleProgress = async (data: any) => {
  if (!movie || !userId) return;

  const position = Math.floor(data.currentTime * 1000);
  const duration = Math.floor(data.seekableDuration * 1000);

  if (!duration) return;

  setCurrentPosition(position);

  // ✅ 30 sec view count
  if (position >= 30000 && !hasCountedView) {
    await supabase.rpc("increment_view_count", {
      movie_id_param: movie.id,
    });
    setHasCountedView(true);
  }

  // ✅ COMPLETION (robust, no DB dependency)
  if (
  position > 15000 && // watched enough
  Math.abs(position - currentPosition) < 300 // stuck (no movement)
) {
  setIsCompleted(true);

  await supabase
    .from("watch_history")
    .delete()
    .eq("user_id", userId)
    .eq("movie_id", movie.id);

  setResumePosition(0);
  return;
}

  // ✅ SAVE EVERY 5 SECONDS (time-based, works for rewind also)
  const now = Date.now();

  if (!lastSavedTime || now - lastSavedTime >= 5000) {
    await supabase.from("watch_history").upsert(
      {
        user_id: userId,
        movie_id: movie.id,
        last_position: position,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,movie_id" }
    );

    setLastSavedTime(now);
  }
};

  const handlePause = async () => {
    if (!movie || !userId) return;

    const remainingTime = videoDuration - currentPosition;

    // ✅ don't save near end
    if (currentPosition > 0 && remainingTime > 10000) {
      await supabase.from("watch_history").upsert(
        {
          user_id: userId,
          movie_id: movie.id,
          last_position: currentPosition,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,movie_id" }
      );

      setLastSavedTime(currentPosition);
    }
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "black",
        }}
      >
        <ActivityIndicator size="large" color="white" />
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "black",
        }}
      >
        <Text style={{ color: "white" }}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "black" }}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: "absolute",
          top: 50,
          left: 20,
          zIndex: 10,
          backgroundColor: "rgba(0,0,0,0.6)",
          padding: 10,
          borderRadius: 20,
        }}
      >
        <Text style={{ color: "white", fontSize: 18 }}>←</Text>
      </TouchableOpacity>

      <Video
        ref={videoRef}
        source={{ uri: movie.video_url }}
        useTextureView={false}
        style={{ flex: 1 }}
        controls
        resizeMode="contain"
        paused={false}

        onLoad={(data) => {
          setVideoDuration(data.duration * 1000);

          if (resumePosition > 0 && resumePosition < data.duration * 1000) {
            setTimeout(() => {
              videoRef.current.seek(resumePosition / 1000);
            }, 300);
          }
        }}

        selectedAudioTrack={{
          type: "system" as any,
        }}

        onAudioTracks={(data) => {
          console.log("AUDIO TRACKS:", data.audioTracks);
        }}

        onVideoTracks={(data) => {
          console.log("VIDEO TRACKS:", data.videoTracks);
        }}

        onProgress={handleProgress}

        onEnd={async () => {
          if (!movie || !userId) return;

          setIsCompleted(true);

          await supabase
            .from("watch_history")
            .delete()
            .eq("user_id", userId)
            .eq("movie_id", movie.id);

          setCurrentPosition(0);
          setResumePosition(0);
        }}

        onPlaybackRateChange={(data) => {
          if (data.playbackRate === 0) {
            handlePause();
          }
        }}
      />
    </View>
  );
}