jest.mock("../services/supabase", () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      getUser: jest.fn(),
    },
    from: jest.fn(),
  },
}));
const mockReplace = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: mockReplace,
  }),
}));
jest.mock("expo-router");
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import LoginScreen from "../app/(auth)/login";
import { supabase } from "../services/supabase";

describe("Login Screen", () => {

  it("should show validation errors", async () => {
    const { getByText, getByPlaceholderText } = render(<LoginScreen />);

    const emailInput = getByPlaceholderText("Email");
    const passwordInput = getByPlaceholderText("Password");

    fireEvent(emailInput, "onBlur");   // 👈 mark touched
    fireEvent(passwordInput, "onBlur");

    fireEvent.press(getByText("Login")); // now works

    expect(getByText("Email is required.")).toBeTruthy();
  });

  it("should login successfully", async () => {
    (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
      data: { user: { id: "123" } },
      error: null,
    });

    (supabase.from as jest.Mock).mockReturnValue({
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  maybeSingle: jest.fn().mockResolvedValue({
    data: {
      id: "123",
      failed_attempts: 0,  // 🔥 IMPORTANT
      lock_until: null,
      role: "user",
    },
    error: null,
  }),
  update: jest.fn().mockReturnValue({
    eq: jest.fn().mockResolvedValue({ error: null }),
  }),
});

    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    fireEvent.changeText(getByPlaceholderText("Email"), "test@test.com");
    fireEvent.changeText(getByPlaceholderText("Password"), "Password@123");

    fireEvent.press(getByText("Login"));

    await waitFor(() => {
      expect(supabase.auth.signInWithPassword).toHaveBeenCalled();
    });
  });
  it("should show error for wrong password", async () => {
  const { getByPlaceholderText, getByText } = render(<LoginScreen />); 
  const emailInput = getByPlaceholderText("Email");
  const passwordInput = getByPlaceholderText("Password");

  fireEvent.changeText(emailInput, "test@test.com");
  fireEvent.changeText(passwordInput, "wrongpass");

  fireEvent(emailInput, "onBlur");
  fireEvent(passwordInput, "onBlur");

  // mock DB user
  (supabase.from as jest.Mock).mockReturnValue({
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  maybeSingle: jest.fn().mockResolvedValue({
    data: {
      id: "123",
      failed_attempts: 0,  // 🔥 IMPORTANT
      lock_until: null,
      role: "user",
    },
    error: null,
  }),
  update: jest.fn().mockReturnValue({
    eq: jest.fn().mockResolvedValue({ error: null }),
  }),
});

  // mock auth failure
  (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
    data: null,
    error: { message: "Invalid credentials" },
  });

  fireEvent.press(getByText("Login"));

  await waitFor(() => {
    expect(getByText("Incorrect password.")).toBeTruthy();
  });
});

it("should lock account after 3 failed attempts", async () => {
  const { getByPlaceholderText, getByText } = render(<LoginScreen />); 
  const emailInput = getByPlaceholderText("Email");
  const passwordInput = getByPlaceholderText("Password");

  fireEvent.changeText(emailInput, "test@test.com");
  fireEvent.changeText(passwordInput, "wrongpass");

  fireEvent(emailInput, "onBlur");
  fireEvent(passwordInput, "onBlur");

  (supabase.from as jest.Mock).mockReturnValue({
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  maybeSingle: jest.fn().mockResolvedValue({
    data: {
      id: "123",
      failed_attempts: 2,  // 🔥 IMPORTANT
      lock_until: null,
      role: "user",
    },
    error: null,
  }),
  update: jest.fn().mockReturnValue({
    eq: jest.fn().mockResolvedValue({ error: null }),
  }),
});

  (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
    data: null,
    error: { message: "Invalid credentials" },
  });

  fireEvent.press(getByText("Login"));

  await waitFor(() => {
    expect(getByText("Account locked. Try again after 10 minutes.")).toBeTruthy();
  });
});

it("should navigate to home on successful login", async () => {
  const { getByPlaceholderText, getByText } = render(<LoginScreen />); 
  const emailInput = getByPlaceholderText("Email");
  const passwordInput = getByPlaceholderText("Password");

  fireEvent.changeText(emailInput, "test@test.com");
  fireEvent.changeText(passwordInput, "Password@123");

  fireEvent(emailInput, "onBlur");
  fireEvent(passwordInput, "onBlur");

  (supabase.from as jest.Mock).mockReturnValue({
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  maybeSingle: jest.fn().mockResolvedValue({
    data: {
      id: "123",
      failed_attempts: 0,  // 🔥 IMPORTANT
      lock_until: null,
      role: "user",
    },
    error: null,
  }),
  update: jest.fn().mockReturnValue({
    eq: jest.fn().mockResolvedValue({ error: null }),
  }),
});
  (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
    data: { user: { id: "123" } },
    error: null,
  });

  fireEvent.press(getByText("Login"));

  await waitFor(() => {
    expect(mockReplace).toHaveBeenCalledWith("/(user)/(tabs)/home");
  });
});
});