import { apiGet, apiPost } from "./client";
import { AuthCredentials, LoginResponse, User } from "../types/auth";

export function fetchCurrentUser(): Promise<User> {
  return apiGet<User>("/auth/me");
}

export function loginUser(credentials: AuthCredentials): Promise<LoginResponse> {
  return apiPost<LoginResponse, AuthCredentials>("/auth/login", credentials);
}

export function registerUser(
  credentials: AuthCredentials
): Promise<LoginResponse> {
  return apiPost<LoginResponse, AuthCredentials>("/auth/register", credentials);
}

export function logoutUser(): Promise<void> {
  return apiPost<void>("/auth/logout");
}
