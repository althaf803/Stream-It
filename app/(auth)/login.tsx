import { Ionicons } from "@expo/vector-icons";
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

export default function LoginScreen() {
  const router = useRouter();

  // Form field states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Track whether fields have been interacted with for validation feedback
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  // UI state
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Validation helpers
  const emailRequired = emailTouched && email.trim() === "";
  const passwordRequired = passwordTouched && password.trim() === "";

  const emailInvalid =
    emailTouched && email.trim() !== "" && !validateEmail(email);

  const passwordInvalid = passwordTouched && password !== "";

  // Prevent login when field errors exist
  const isFormInvalid =
    !email.trim() ||
    !password.trim() ||
    !validateEmail(email) ||
    loading;

  const handleLogin = async () => {
    const currentEmail = email.trim().toLowerCase();
    const currentPassword = password;

    setEmailTouched(true);
    setPasswordTouched(true);

    if (isFormInvalid) return;

    setError("");
    setLoading(true);

    try {
      // First check whether user exists in our own users table because we support lockout logic.
      const { data: userRow } = await supabase
        .from("users")
        .select("id, failed_attempts, lock_until, role")
        .eq("email", currentEmail)
        .maybeSingle();

      if (!userRow) {
        setError("Email not registered. Please register.");
        setLoading(false);
        return;
      }

      // Handle account lockout by timestamp.
      if (userRow.lock_until) {
        const now = new Date();
        const lockTime = new Date(userRow.lock_until);

        if (now < lockTime) {
          setError("Account locked. Try again after 10 minutes.");
          setLoading(false);
          return;
        }
      }

      // Attempt Supabase password login.
      const { data, error } = await supabase.auth.signInWithPassword({
        email: currentEmail,
        password: currentPassword,
      });

      if (error) {
        // Password failure handling - incremental lockout after 3 attempts.
        const newAttempts = (userRow.failed_attempts || 0) + 1;

        if (newAttempts >= 3) {
          const lockUntil = new Date();
          lockUntil.setMinutes(lockUntil.getMinutes() + 10);

          await supabase
            .from("users")
            .update({
              failed_attempts: 0,
              lock_until: lockUntil.toISOString(),
            })
            .eq("id", userRow.id);

          setError("Account locked. Try again after 10 minutes.");
        } else {
          await supabase
            .from("users")
            .update({
              failed_attempts: newAttempts,
            })
            .eq("id", userRow.id);

          setError("Incorrect password.");
        }

        setLoading(false);
        return;
      }

      // Reset lockout state on successful login.
      const userId = data.user?.id;

      await supabase
        .from("users")
        .update({
          failed_attempts: 0,
          lock_until: null,
        })
        .eq("id", userId);

      if (!userRow.role) {
        setError("Role not found.");
        setLoading(false);
        return;
      }

      // Redirect based on role with no role-change side effects.
      if (userRow.role === "admin") {
        router.replace("/(admin)/(tabs)/dashboard");
      } else {
        router.replace("/(user)/(tabs)/home");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    }

    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>Stream It</Text>
      <Text style={styles.title}>Sign In</Text>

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

      {emailRequired && <Text style={styles.error}>Email is required.</Text>}
      {emailInvalid && <Text style={styles.error}>Invalid email format.</Text>}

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

        <TouchableOpacity
          onPress={() => setShowPassword(!showPassword)}
        >
          <Ionicons
            name={showPassword ? "eye-off" : "eye"}
            size={20}
            color="#aaa"
          />
        </TouchableOpacity>
      </View>

      {passwordRequired && (
        <Text style={styles.error}>Password is required.</Text>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* BUTTON */}
      <TouchableOpacity
        style={[
          styles.button,
          isFormInvalid && { backgroundColor: "#444" },
        ]}
        onPress={handleLogin}
        disabled={isFormInvalid}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      {/* LINKS */}
      <TouchableOpacity
        onPress={() => router.push("/(auth)/forgotpassword")}
        style={styles.link}
      >
        <Text style={styles.linkText}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.replace("/(auth)/register")}
        style={styles.link}
      >
        <Text style={styles.registerText}>
          Don&apos;t have an account?{" "}
          <Text style={{ color: "#E50914", fontWeight: "bold" }}>
            Register
          </Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f0f",
    justifyContent: "center",
    padding: 20,
  },

  logo: {
    color: "#E50914",
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
  },

  title: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 25,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1c1c1c",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
  },

  input: {
    flex: 1,
    color: "#fff",
    paddingVertical: 12,
  },

  button: {
    backgroundColor: "#E50914",
    padding: 15,
    alignItems: "center",
    borderRadius: 6,
    marginTop: 10,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  error: {
    color: "#ff4d4d",
    marginBottom: 10,
    fontSize: 13,
  },

  link: {
    marginTop: 15,
    alignItems: "center",
  },

  linkText: {
    color: "#aaa",
  },

  registerText: {
    color: "#aaa",
  },
});