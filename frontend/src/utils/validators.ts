import { AuthCredentials, RegisterFormData } from "../types/auth";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const UPPERCASE_PATTERN = /[A-Z]/;
const DIGIT_PATTERN = /\d/;
const SPECIAL_CHAR_PATTERN = /[!@#$%^&*()_\-+=[\]{};:'",<.>/?\\|`~]/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) {
    return "Email jest wymagany.";
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    return "Niepoprawny adres email.";
  }

  return null;
}

export function validateLoginForm(credentials: AuthCredentials): string | null {
  const emailError = validateEmail(credentials.email);
  if (emailError) {
    return emailError;
  }

  if (!credentials.password.trim()) {
    return "Hasło jest wymagane.";
  }

  return null;
}

export function validateRegisterForm(data: RegisterFormData): string | null {
  const emailError = validateEmail(data.email);
  if (emailError) {
    return emailError;
  }

  if (data.password.length < 8) {
    return "Hasło musi mieć co najmniej 8 znaków.";
  }

  if (!UPPERCASE_PATTERN.test(data.password)) {
    return "Hasło musi zawierać co najmniej jedną wielką literę.";
  }

  if (!DIGIT_PATTERN.test(data.password)) {
    return "Hasło musi zawierać co najmniej jedną cyfrę.";
  }

  if (!SPECIAL_CHAR_PATTERN.test(data.password)) {
    return "Hasło musi zawierać co najmniej jeden znak specjalny.";
  }

  if (data.password !== data.confirmPassword) {
    return "Hasła nie są identyczne.";
  }

  return null;
}
