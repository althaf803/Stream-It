import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../services/supabase";
import {
  validateEmail,
  validatePasswordStrength,
} from "../../utils/validation";

const GENRES = ["Action", "Comedy", "Drama", "Horror", "Sci-Fi"];
const LANGUAGES = ["English", "Hindi", "Telugu", "Tamil"];
const REGIONS = ["India", "USA", "UK", "Canada"];

export default function RegisterScreen() {
  const router = useRouter();

  // Registration form fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Field touched states for showing validation only after interaction
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // UI to show errors/loading/progress
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPreferenceModal, setShowPreferenceModal] = useState(false);

  // User preferences post-registration
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState("");

  const [modalError, setModalError] = useState("");
  const [modalLoading, setModalLoading] = useState(false);

  // Visibility toggles for password fields
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Validation statuses
  const emailInvalid =
    emailTouched && email !== "" && !validateEmail(email);

  const passwordInvalid =
    passwordTouched && password !== "" && !validatePasswordStrength(password);

  const confirmInvalid =
    confirmTouched &&
    confirmPassword !== "" &&
    password !== confirmPassword;

  const isFormInvalid =
    !email ||
    !password ||
    !confirmPassword ||
    !validateEmail(email) ||
    !validatePasswordStrength(password) ||
    password !== confirmPassword ||
    loading;

  const getPasswordStrengthScore = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[@$!%*?&]/.test(password)) score++;
    return score;
  };

  const clearModalErrorIfValid = (
    genres: string[],
    languages: string[],
    region: string
  ) => {
    if (genres.length > 0 && languages.length > 0 && region) {
      setModalError("");
    }
  };

  const handleRegister = async () => {
    if (isFormInvalid) return;

    setError("");
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        if (
          error.message.toLowerCase().includes("already") ||
          error.message.toLowerCase().includes("exists")
        ) {
          setError("Email already registered. Please login.");
        } else {
          setError("Registration failed. Please try again.");
        }
        setLoading(false);
        return;
      }

      if (data?.user) {
        const { error: insertError } = await supabase
          .from("users")
          .insert({
            id: data.user.id,
            email: email,
            role: "user",
            subscription_status: "Inactive",
          });

        if (insertError) {
          setError(insertError.message);
          setLoading(false);
          return;
        }

        setShowPreferenceModal(true);
      }
    } catch {
      setError("Network Error. Please try again.");
    }

    setLoading(false);
  };

  const handleSavePreferences = async () => {
    if (
      selectedGenres.length === 0 ||
      selectedLanguages.length === 0 ||
      !selectedRegion
    ) {
      setModalError(
        "Please select at least one genre, one language and one region."
      );
      return;
    }

    setModalError("");
    setModalLoading(true);

    const { data } = await supabase.auth.getUser();

    if (data?.user) {
      const { error } = await supabase
        .from("users")
        .update({
          preferred_genres: selectedGenres,
          preferred_language: selectedLanguages,
          preferred_region: selectedRegion,
        })
        .eq("id", data.user.id);

      if (error) {
        setModalError(error.message);
        setModalLoading(false);
        return;
      }

      setModalLoading(false);
      setShowPreferenceModal(false);
      setShowSuccess(true);

      setTimeout(() => {
        router.replace("/(auth)/login");
      }, 2000);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>OTT</Text>
      <Text style={styles.title}>Create Account</Text>

      {/* EMAIL */}
      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Email"
          placeholderTextColor="#888"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          onBlur={() => setEmailTouched(true)}
          style={styles.input}
        />
      </View>
      {emailInvalid && <Text style={styles.error}>Invalid email format</Text>}

      {/* PASSWORD */}
      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Password"
          placeholderTextColor="#888"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
          onBlur={() => setPasswordTouched(true)}
          style={styles.input}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color="#aaa" />
        </TouchableOpacity>
      </View>

      {password.length > 0 && (
        <View style={styles.strengthBar}>
          <View
            style={[
              styles.strengthFill,
              {
                width: `${(getPasswordStrengthScore() / 5) * 100}%`,
                backgroundColor:
                  getPasswordStrengthScore() <= 2
                    ? "#ff4d4d"
                    : getPasswordStrengthScore() === 3
                    ? "#ffa500"
                    : "#2ecc71",
              },
            ]}
          />
        </View>
      )}

      {passwordInvalid && <Text style={styles.error}>Weak password</Text>}

      {/* CONFIRM */}
      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Confirm Password"
          placeholderTextColor="#888"
          secureTextEntry={!showConfirm}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          onBlur={() => setConfirmTouched(true)}
          style={styles.input}
        />
        <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
          <Ionicons name={showConfirm ? "eye-off" : "eye"} size={20} color="#aaa" />
        </TouchableOpacity>
      </View>

      {confirmInvalid && <Text style={styles.error}>Passwords do not match</Text>}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* BUTTON */}
      <TouchableOpacity
        style={[styles.button, isFormInvalid && { backgroundColor: "#444" }]}
        onPress={handleRegister}
        disabled={isFormInvalid}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.replace("/(auth)/login")}
        style={styles.link}
      >
        <Text style={{ color: "#aaa" }}>
          Already have an account?{" "}
          <Text style={{ color: "#E50914", fontWeight: "bold" }}>Login</Text>
        </Text>
      </TouchableOpacity>

      {/* MODAL */}
      <Modal visible={showPreferenceModal} animationType="slide">
        <ScrollView style={styles.modal}>
          <Text style={styles.title}>Select Preferences</Text>
          {modalError ? <Text style={styles.error}>{modalError}</Text> : null}

          {[GENRES, LANGUAGES, REGIONS].map((list, idx) => (
            <View key={idx}>
              <Text style={styles.sectionTitle}>
                {idx === 0 ? "Genres" : idx === 1 ? "Languages" : "Region"}
              </Text>
              <View style={styles.chipContainer}>
                {list.map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => {
                      if (idx === 0) {
                        const updated = selectedGenres.includes(item)
                          ? selectedGenres.filter((x) => x !== item)
                          : [...selectedGenres, item];
                        setSelectedGenres(updated);
                        clearModalErrorIfValid(updated, selectedLanguages, selectedRegion);
                      } else if (idx === 1) {
                        const updated = selectedLanguages.includes(item)
                          ? selectedLanguages.filter((x) => x !== item)
                          : [...selectedLanguages, item];
                        setSelectedLanguages(updated);
                        clearModalErrorIfValid(selectedGenres, updated, selectedRegion);
                      } else {
                        setSelectedRegion(item);
                        clearModalErrorIfValid(selectedGenres, selectedLanguages, item);
                      }
                    }}
                    style={[
                      styles.chip,
                      (idx === 0 && selectedGenres.includes(item)) ||
                      (idx === 1 && selectedLanguages.includes(item)) ||
                      (idx === 2 && selectedRegion === item)
                        ? styles.selectedChip
                        : null,
                    ]}
                  >
                    <Text style={styles.chipText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={styles.button}
            onPress={handleSavePreferences}
            disabled={modalLoading}
          >
            {modalLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Save Preferences</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </Modal>

      {showSuccess && (
        <View style={styles.successOverlay}>
          <Text style={styles.successText}>🎉 Registration Successful!</Text>
          <Text style={{ color: "#aaa", marginTop: 10 }}>Redirecting...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f0f", justifyContent: "center", padding: 20 },
  logo: { color: "#E50914", fontSize: 32, fontWeight: "bold" },
  title: { color: "#fff", fontSize: 26, fontWeight: "700", marginBottom: 20 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1c1c1c",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
  },
  input: { flex: 1, color: "#fff", paddingVertical: 12 },
  button: {
    backgroundColor: "#E50914",
    padding: 15,
    borderRadius: 6,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "700" },
  error: { color: "#ff4d4d", marginBottom: 10 },
  link: { marginTop: 15, alignItems: "center" },
  strengthBar: { height: 6, backgroundColor: "#333", borderRadius: 5, marginBottom: 10 },
  strengthFill: { height: 6, borderRadius: 5 },
  modal: { backgroundColor: "#0f0f0f", padding: 20 },
  sectionTitle: { color: "#fff", marginTop: 15, marginBottom: 10 },
  chipContainer: { flexDirection: "row", flexWrap: "wrap" },
  chip: {
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#444",
    margin: 5,
  },
  selectedChip: { backgroundColor: "#E50914", borderColor: "#E50914" },
  chipText: { color: "#fff" },
  successOverlay: {
    position: "absolute",
    backgroundColor: "#0f0f0f",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  successText: { fontSize: 22, color: "#2ecc71", fontWeight: "bold" },
});