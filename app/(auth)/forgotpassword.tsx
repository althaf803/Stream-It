import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../services/supabase";
import { validateEmail } from "../../utils/validation";

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false); // Track field interaction for validation
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false); // Prevent multiple reset requests

  // Show error only after user interacts with field (better UX)
  const emailRequired =
    emailTouched && email.trim() === "";

  // Validate email format only after field is touched
  const emailInvalid =
    emailTouched &&
    email.trim() !== "" &&
    !validateEmail(email);

  // Disable submit button if validation fails or request is pending
  const isInvalid =
    !email.trim() ||
    !validateEmail(email) ||
    loading;

  const handleReset = async () => {
  setEmailTouched(true); // Show validation immediately on submit attempt
  if (isInvalid) return;

  setError("");
  setSuccess("");
  setLoading(true);

  try {
    // Verify user email exists before sending reset link to avoid leaking information
    const { data: userRow } = await supabase
      .from("users")
      .select("id")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();

    if (!userRow) {
      setError("Email not registered.");
      setLoading(false);
      return;
    }

    // Send password reset link via email with redirect URL
    const { error } = await supabase.auth.resetPasswordForEmail(
  email.trim().toLowerCase(),
  {
    redirectTo: "http://192.168.1.5:8081/(auth)/resetpassword"
  }
);

    if (error) {
      setError("Unable to send reset email.");
      setLoading(false);
      return;
    }

    // Show success message to confirm action
    setSuccess("Reset link sent to your email.");
  } catch {
    setError("Network error. Please try again.");
  }

  setLoading(false);
};


  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reset Password</Text>

      <TextInput
        placeholder="Enter registered email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setEmailTouched(true)}
        style={styles.input}
      />

      {emailRequired && (
        <Text style={styles.error}>Email is required.</Text>
      )}

      {emailInvalid && (
        <Text style={styles.error}>Invalid email format.</Text>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {success ? <Text style={styles.success}>{success}</Text> : null}

      <TouchableOpacity
        style={[styles.button, isInvalid && { backgroundColor: "gray" }]}
        onPress={handleReset}
        disabled={isInvalid}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Send Reset Link</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.back()}
        style={{ marginTop: 15, alignItems: "center" }}
      >
        <Text>Back to Login</Text>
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
  success: { color: "#2ecc71", marginBottom: 10 },
});
