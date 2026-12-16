import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import {
  Animated,
  ImageBackground,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Landing screen for unauthenticated users with animated appearance and navigation to login/register.
export default function Landing() {
  const router = useRouter();

  // Animation state: opacity and slide-in Y
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 900,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" />

      <ImageBackground
        source={require("../../assets/images/Gemini_Generated_Image_i3kpfqi3kpfqi3kp.png")}
        style={styles.background}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            "rgba(0,0,0,0.95)",
            "rgba(0,0,0,0.5)",
            "rgba(0,0,0,0.95)",
          ]}
          style={styles.overlay}
        >
          {/* TOP BRAND */}
          <View style={styles.topBar}>
            <Text style={styles.logo}>Stream It</Text>
          </View>

          {/* CONTENT */}
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.tagline}>
                
            </Text>

            <Text style={styles.subText}>
              Stream Anywhere.
            </Text>

            {/* PRIMARY CTA */}
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              onPress={() => router.push("/register")}
            >
              <Text style={styles.primaryText}>Get Started</Text>
            </TouchableOpacity>

            {/* SECONDARY CTA */}
            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.8}
              onPress={() => router.push("/login")}
            >
              <Text style={styles.secondaryText}>
                Already have an account? Sign In
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </LinearGradient>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  overlay: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  topBar: {
    marginTop: 60,
  },

  logo: {
    color: "#E50914",
    fontSize: 34,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  content: {
    marginBottom: 40,
  },

  tagline: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 36,
    marginBottom: 12,
  },

  subText: {
    color: "#b3b3b3",
    fontSize: 16,
    marginBottom: 30,
  },

  primaryButton: {
    backgroundColor: "#E50914",
    paddingVertical: 15,
    borderRadius: 6,
    alignItems: "center",
    marginBottom: 15,
    shadowColor: "#E50914",
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 5,
  },

  primaryText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: "#888",
    paddingVertical: 14,
    borderRadius: 6,
    alignItems: "center",
  },

  secondaryText: {
    color: "#fff",
    fontSize: 14,
  },
});