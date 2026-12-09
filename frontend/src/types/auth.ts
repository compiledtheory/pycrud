export interface User {
  id: number;
  email: string;
  is_active: boolean;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterFormData extends AuthCredentials {
  confirmPassword: string;
}

export interface LoginResponse {
  user: User;
}
