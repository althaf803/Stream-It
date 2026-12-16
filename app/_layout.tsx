import { Slot, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { supabase } from "../services/supabase";

// Root layout component for auth state listeners and routing logic
export default function RootLayout() {
  const router = useRouter();
  const isRecovering = useRef(false); // Prevent immediate post-recovery redirect loops

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === "PASSWORD_RECOVERY") {
          isRecovering.current = true;
          router.replace("/(auth)/resetpassword");
        }

        // Ignore initial SIGNED_IN event right after password recovery so flow can continue
        if (event === "SIGNED_IN" && isRecovering.current) {
          return;
        }
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  return <Slot />;
}