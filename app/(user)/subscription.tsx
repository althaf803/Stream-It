import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import RazorpayCheckout from "react-native-razorpay";
import FloatingHeader from "../../components/FloatingHeader";
import { supabase } from "../../services/supabase";

// Fallback plans (used only if DB fails)
const PLANS = [
  {
    id: "monthly",
    name: "Premium Monthly",
    price: "₹199",
    durationDays: 30,
  },
  {
    id: "yearly",
    name: "Premium Yearly",
    price: "₹1499",
    durationDays: 365,
  },
];

export default function Subscription() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);

  // Plans from DB
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    loadUser();
    fetchPlans();
  }, []);

  // Fetch plans
  const fetchPlans = async () => {
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .eq("is_active", true)
      .order("price", { ascending: true });

    if (error) {
      console.log("Error fetching plans:", error);
    } else {
      setPlans(data || []);
    }
  };

  // Load user
  const loadUser = async () => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      router.replace("/(auth)");
      return;
    }

    const uid = sessionData.session.user.id;

    const { data } = await supabase
      .from("users")
      .select("*")
      .eq("id", uid)
      .single();

    setUser(data);
    setLoading(false);
  };

  // ✅ NEW: Razorpay Payment Function
  const openPayment = (plan: any) => {
    return new Promise((resolve, reject) => {
      const options = {
        description: plan.name,
        currency: "INR",
        key: process.env.EXPO_PUBLIC_RAZORPAY_KEY, // 🔴 replace
        amount: (plan.price || plan.price_monthly) * 100,
        name: "Stream It",
        prefill: {
          email: user?.email || "",
        },
        theme: { color: "#E50914" },
      };

      RazorpayCheckout.open(options)
        .then(() => resolve(true))
        .catch((error: any) => {
          console.log(error);
          Alert.alert("Payment Failed", "Try again");
          reject(false);
        });
    });
  };

  // Handle upgrade
  const handleUpgrade = async (plan: any) => {
    try {
      // ✅ Block if already active subscription
      if (
        user.subscription_status === "active" &&
        user.subscription_end_date &&
        new Date(user.subscription_end_date) > new Date()
      ) {
        Alert.alert(
          "Already Subscribed",
          "You already have an active plan. Upgrade after it expires."
        );
        return;
      }

      setUpgrading(true);

      // ✅ Step 1: Payment
      const paymentSuccess = await openPayment(plan);
      if (!paymentSuccess) return;

      // ✅ Step 2: Update DB
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;

      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + (plan.duration_months || 1));

      await supabase
        .from("users")
        .update({
          subscription_status: "active",
          subscription_type: "premium",
          subscription_end_date: endDate.toISOString(),
        })
        .eq("id", uid);

      Alert.alert("Success 🎉", "Subscription Activated!");
      loadUser();
    } catch {
      Alert.alert("Error", "Something went wrong.");
    } finally {
      setUpgrading(false);
    }
  };

  // Loader
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f0f0f" }}>
        <ActivityIndicator color="#E50914" />
      </View>
    );
  }

  // ✅ Check active subscription
  const isActive =
    user.subscription_status === "active" &&
    user.subscription_end_date &&
    new Date(user.subscription_end_date) > new Date();

  return (
    <View style={{ flex: 1, backgroundColor: "#0f0f0f" }}>
        
        <FloatingHeader />
    
    <ScrollView
      style={{ flex: 1, backgroundColor: "#0f0f0f"}}
      contentContainerStyle={{ padding: 20, paddingTop: 12, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            marginRight: 12,
            paddingVertical: 8,
            paddingHorizontal: 12,
            backgroundColor: "rgba(255,255,255,0.12)",
            borderRadius: 10,
            borderWidth: 1,
            borderColor: "#333",
          }}
        >
          <Text style={{ color: "white", fontWeight: "700" }}>Back</Text>
        </TouchableOpacity>

        <Text style={{ color: "white", fontSize: 24, fontWeight: "bold" }}>
          Subscription
        </Text>
      </View>

      {/* Current Status */}
      <View
        style={{
          backgroundColor: "#1c1c1c",
          padding: 15,
          borderRadius: 12,
          marginBottom: 25,
          borderWidth: 1,
          borderColor: "#2a2a2a",
        }}
      >
        <Text style={{ color: "white", fontSize: 16 }}>
          Status: {user.subscription_status || "Inactive"}
        </Text>

        {user.subscription_end_date && (
          <Text style={{ color: "gray", marginTop: 5 }}>
            Valid until: {new Date(user.subscription_end_date).toDateString()}
          </Text>
        )}
      </View>

      {/* Plans */}
      {(plans.length > 0 ? plans : PLANS).map((plan) => (
        <View
          key={plan.id}
          style={{
            backgroundColor: "#1c1c1c",
            padding: 22,
            borderRadius: 16,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: "#2a2a2a",
            shadowColor: "#000",
            shadowOpacity: 0.4,
            shadowRadius: 6,
            elevation: 5,
          }}
        >
          <Text style={{ color: "white", fontSize: 20, fontWeight: "bold" }}>
            {plan.name}
          </Text>

          <Text style={{ color: "#E50914", fontSize: 26, marginVertical: 10 }}>
            ₹{plan.price}
            <Text style={{ color: "gray", fontSize: 14 }}> / month</Text>
          </Text>

          <Text style={{ color: "#bbb", marginBottom: 10 }}>
            • Unlimited streaming for {plan.duration_months || 1} month(s)
          </Text>

          {/* ✅ Disable button if active */}
          <TouchableOpacity
            onPress={() => handleUpgrade(plan)}
            disabled={upgrading || isActive}
            style={{
              backgroundColor: isActive ? "#444" : "#E50914",
              padding: 14,
              borderRadius: 12,
              alignItems: "center",
              marginTop: 10,
              opacity: upgrading ? 0.6 : 1,
            }}
          >
            <Text style={{ color: "white", fontWeight: "bold", fontSize: 16 }}>
              {isActive
                ? "Active Plan"
                : upgrading
                ? "Processing..."
                : "Upgrade Now"}
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
    </View>
  );
}