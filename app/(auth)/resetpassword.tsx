import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../services/supabase";
import { validatePasswordStrength } from "../../utils/validation";

export default function ResetPasswordScreen() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  // Track field interactions to show validation errors only after user engages with field
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // Prevent multiple update requests

  useEffect(() => {
  // Empty effect - reserved for preventing page navigation during recovery flow
  }, []);

  // Show error only if field was touched AND empty
  const passwordRequired =
    passwordTouched && password.trim() === "";

  // Validate password strength requirements only after field interaction
  const passwordInvalid =
    passwordTouched &&
    password.trim() !== "" &&
    !validatePasswordStrength(password);

  // Show error only if field was touched AND empty
  const confirmRequired =
    confirmTouched && confirm.trim() === "";

  // Validate that both passwords match only after confirmation field is touched
  const confirmInvalid =
    confirmTouched &&
    confirm.trim() !== "" &&
    password !== confirm;

  // Disable submit button if form validation fails or request is in progress
  const isInvalid =
    !password ||
    !confirm ||
    !validatePasswordStrength(password) ||
    password !== confirm ||
    loading;

  // Calculate password strength score (0-5) for visual feedback bar
  const getPasswordStrengthScore = () => {
    let score = 0;
    if (password.length >= 8) score++; // Length requirement
    if (/[A-Z]/.test(password)) score++; // Uppercase letter
    if (/[a-z]/.test(password)) score++; // Lowercase letter
    if (/\d/.test(password)) score++; // Number
    if (/[@$!%*?&]/.test(password)) score++; // Special character
    return score;
  };

  const handleUpdate = async () => {
    setPasswordTouched(true); // Show validation immediately on submit attempt
    setConfirmTouched(true);

    if (isInvalid) return;

    setError("");
    setLoading(true); // Prevent multiple simultaneous update requests

    // Call Supabase auth API to update the user's password
    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setError("Unable to reset password.");
      setLoading(false);
      return;
    }

    setLoading(false);
    // Redirect to login so user can authenticate with their new password
    router.replace("/(auth)");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set New Password</Text>

      <TextInput
        placeholder="New Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onBlur={() => setPasswordTouched(true)}
        style={styles.input}
      />

      {/* Password Strength Bar */}
      {password.length > 0 && (
        <View style={{ marginBottom: 10 }}>
          <View
            style={{
              height: 8,
              backgroundColor: "#ddd",
              borderRadius: 5,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                height: 8,
                width: `${(getPasswordStrengthScore() / 5) * 100}%`,
                backgroundColor:
                  getPasswordStrengthScore() <= 2
                    ? "#ff4d4d"
                    : getPasswordStrengthScore() === 3
                    ? "#ffa500"
                    : "#2ecc71",
              }}
            />
          </View>
        </View>
      )}

      {passwordRequired && (
        <Text style={styles.error}>Password is required.</Text>
      )}

      {passwordInvalid && (
        <Text style={styles.error}>
          Must contain 8 characters, uppercase, lowercase, number, special character.
        </Text>
      )}

      <TextInput
        placeholder="Confirm Password"
        secureTextEntry
        value={confirm}
        onChangeText={setConfirm}
        onBlur={() => setConfirmTouched(true)}
        style={styles.input}
      />

      {confirmRequired && (
        <Text style={styles.error}>Confirm password is required.</Text>
      )}

      {confirmInvalid && (
        <Text style={styles.error}>Passwords do not match.</Text>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.button, isInvalid && { backgroundColor: "gray" }]}
        disabled={isInvalid}
        onPress={handleUpdate}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Update Password</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  input: {
    borderWidth: 1,
    padding: 10,
    marginBottom: 15,
    borderRadius: 5,
  },
  button: {
    backgroundColor: "black",
    padding: 15,
    alignItems: "center",
    borderRadius: 5,
  },
  buttonText: { color: "white", fontWeight: "bold" },
  error: { color: "red", marginBottom: 10 },
});
