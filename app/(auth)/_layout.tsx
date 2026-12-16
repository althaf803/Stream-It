import { Stack, useRouter } from "expo-router";

export default function AuthLayout() {
  const router = useRouter();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgotpassword" />
      <Stack.Screen name="resetpassword" />
    </Stack>
  );
}
