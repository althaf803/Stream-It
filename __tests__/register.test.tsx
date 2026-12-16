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
jest.mock("expo-router");

import { fireEvent, render, waitFor } from "@testing-library/react-native";
import RegisterScreen from "../app/(auth)/register";
import { supabase } from "../services/supabase";

describe("Register Screen", () => {

  it("should show error for invalid email", () => {

    const { getByPlaceholderText, getByText } = render(<RegisterScreen />); 
    const emailInput = getByPlaceholderText("Email");

    fireEvent.changeText(emailInput, "invalid");
    fireEvent(emailInput, "onBlur");   // 👈 CRITICAL

    fireEvent.press(getByText("Register"));

    expect(getByText("Invalid email format")).toBeTruthy();
  });

  it("should register successfully and open modal", async () => {
    (supabase.auth.signUp as jest.Mock).mockResolvedValue({
      data: { user: { id: "123" } },
      error: null,
    });

    (supabase.from as jest.Mock).mockReturnValue({
      insert: async () => ({ error: null }),
    });

    const { getByPlaceholderText, getByText } = render(<RegisterScreen />);

    fireEvent.changeText(getByPlaceholderText("Email"), "test@test.com");
    fireEvent.changeText(getByPlaceholderText("Password"), "Password@123");
    fireEvent.changeText(getByPlaceholderText("Confirm Password"), "Password@123");

    fireEvent.press(getByText("Register"));

    await waitFor(() => {
      expect(supabase.auth.signUp).toHaveBeenCalled();
    });
  });

it("should open preference modal after successful register", async () => {
const { getByPlaceholderText, getByText } = render(<RegisterScreen />); 
  const emailInput = getByPlaceholderText("Email");
  const passwordInput = getByPlaceholderText("Password");
  const confirmInput = getByPlaceholderText("Confirm Password");

  fireEvent.changeText(emailInput, "test@test.com");
  fireEvent.changeText(passwordInput, "Password@123");
  fireEvent.changeText(confirmInput, "Password@123");

  fireEvent(emailInput, "onBlur");
  fireEvent(passwordInput, "onBlur");
  fireEvent(confirmInput, "onBlur");

  (supabase.auth.signUp as jest.Mock).mockResolvedValue({
    data: { user: { id: "123" } },
    error: null,
  });

  (supabase.from as jest.Mock).mockReturnValue({
    insert: async () => ({ error: null }),
  });

  fireEvent.press(getByText("Register"));

  await waitFor(() => {
    expect(getByText("Select Preferences")).toBeTruthy();
  });
});

});