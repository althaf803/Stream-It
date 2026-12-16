import { Ionicons } from "@expo/vector-icons";
import { Alert, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
export default function FloatingHeader({ onLogout }: any) {
  const handleLogoutPress = () => {
    if (!onLogout) return;

    Alert.alert(
      "Logout",
      "Do you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: onLogout },
      ]
    );
  };

  return (
    <Pressable onPress={() => {}} style={styles.container}>
      {onLogout && (
        <TouchableOpacity onPress={handleLogoutPress}>
          <Ionicons name="power" size={20} color="#E50914" />
        </TouchableOpacity>
      )}

      <View style={{ flex: 1, alignItems: "flex-end" }}>
        <Text style={styles.logo}>Stream It</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingTop: 25,
    paddingHorizontal: 16,
    paddingBottom: 2,
    alignItems: "center",
    backgroundColor: "#0f0f0f",
    borderBottomWidth: 1.1,
    borderBottomColor: "rgba(255,255,255,0.08)", // subtle divider
    flexDirection: "row",
    justifyContent: "space-between", // 👈 key
  },
  logo: {
    color: "#E50914",
    fontSize: 24,
    fontWeight: "bold",
    letterSpacing: 1.5,

    // ✨ soft glow (not aggressive)
    textShadowColor: "rgba(229,9,20,0.4)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});