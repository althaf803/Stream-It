// Validation utilities for common form fields

export const validateEmail = (email: string): boolean => {
  // Simple standard email format check
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

export const validatePasswordStrength = (password: string): boolean => {
  // Password must include uppercase, lowercase, digit, special char, and minimum 8 length
  const regex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return regex.test(password);
};
