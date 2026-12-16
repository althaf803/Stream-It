import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import FloatingHeader from "../../../components/FloatingHeader";
import { supabase } from "../../../services/supabase";

// ✅ Updated Plan type based on your DB
type Plan = {
  id: string;
  name: string;
  price: number | null;
  duration_months: number | null;
  is_active: boolean | null;
};

export default function ManagePlans() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .order("price", { ascending: true }); // ✅ updated column

    if (error) {
      Alert.alert("Error", error.message);
    } else if (data) {
      setPlans(data as Plan[]);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setSelectedId(null);
    setName("");
    setPrice("");
    setDuration("");
    setIsActive(true);
  };

  const handleSelect = (plan: Plan) => {
    setSelectedId(plan.id);
    setName(plan.name ?? "");
    setPrice(plan.price ? String(plan.price) : "");
    setDuration(plan.duration_months ? String(plan.duration_months) : "");
    setIsActive(plan.is_active ?? true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Plan name is required.");
      return;
    }

    setSaving(true);

    const payload: Record<string, unknown> = {
      name: name.trim(),
      price: price ? Number(price) : null, // ✅ updated
      duration_months: duration ? Number(duration) : null,
      is_active: isActive,
    };

    let error;
    if (selectedId) {
      const { error: updateError } = await supabase
        .from("plans")
        .update(payload)
        .eq("id", selectedId);
      error = updateError || undefined;
    } else {
      const { error: insertError } = await supabase
        .from("plans")
        .insert([payload]);
      error = insertError || undefined;
    }

    if (error) {
      Alert.alert("Error", error.message);
    } else {
      await loadPlans();
      if (!selectedId) resetForm();
    }

    setSaving(false);
  };

  const handleDelete = async () => {
    if (!selectedId) return;

    Alert.alert("Delete plan", "Are you sure you want to delete this plan?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase
            .from("plans")
            .delete()
            .eq("id", selectedId);

          if (error) {
            Alert.alert("Error", error.message);
          } else {
            resetForm();
            loadPlans();
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
    
    <FloatingHeader />

    <View style={styles.container}>
      <Text style={styles.header}>Manage Subscription Plans</Text>
      <Text style={styles.subtitle}>
        Configure pricing tiers and availability.
      </Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {selectedId ? "Edit Plan" : "New Plan"}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Plan name *"
              value={name}
              onChangeText={setName}
            />

            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.flex]}
                placeholder="Price / month"
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />
              <TextInput
                style={[styles.input, styles.flex]}
                placeholder="Duration (months)"
                keyboardType="numeric"
                value={duration}
                onChangeText={setDuration}
              />
            </View>

            <View style={styles.row}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setIsActive(!isActive)}
              >
                <View
                  style={[
                    styles.checkbox,
                    isActive && styles.checkboxChecked,
                  ]}
                />
                <Text style={styles.checkboxLabel}>Active</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleSave}
                disabled={saving}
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

          <Text style={styles.sectionTitle}>Existing Plans</Text>

          {plans.map((plan) => (
            <TouchableOpacity
              key={plan.id}
              style={[
                styles.listItem,
                selectedId === plan.id && styles.listItemSelected,
              ]}
              onPress={() => handleSelect(plan)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.listItemTitle}>{plan.name}</Text>
                <Text style={styles.listItemMeta}>
                  {plan.price != null ? `₹${plan.price}` : "-"}
                  {plan.duration_months
                    ? ` / ${plan.duration_months} mo`
                    : ""}
                </Text>
              </View>
              {plan.is_active && (
                <Text style={styles.badgeActive}>Active</Text>
              )}
            </TouchableOpacity>
          ))}

          {!plans.length && (
            <Text style={styles.emptyText}>
              No plans configured yet. Create one above.
            </Text>
          )}
        </ScrollView>
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  header: { fontSize: 20, fontWeight: "700", color: "white" },
  subtitle: { marginTop: 4, marginBottom: 12, color: "#666" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { flex: 1 },
  card: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
    fontSize: 14,
  },
  row: { flexDirection: "row", gap: 8, marginBottom: 4 },
  flex: { flex: 1 },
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
    backgroundColor: "#22c55e",
    borderColor: "#22c55e",
  },
  checkboxLabel: { fontSize: 14 },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: "center",
  },
  saveButton: { flex: 1.2, backgroundColor: "#16a34a" },
  secondaryButton: { flex: 1, backgroundColor: "#e5e7eb" },
  deleteButton: { flex: 1, backgroundColor: "#dc2626" },
  buttonText: { color: "white", fontWeight: "600" },
  secondaryButtonText: { color: "#111827", fontWeight: "500" },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  listItem: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 8,
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listItemSelected: { borderColor: "#2563eb" },
  listItemTitle: { fontWeight: "600", marginBottom: 2 },
  listItemMeta: { fontSize: 12, color: "#6b7280" },
  badgeActive: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "#dcfce7",
    color: "#166534",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "600",
  },
  emptyText: {
    marginTop: 8,
    color: "#6b7280",
    fontStyle: "italic",
  },
});