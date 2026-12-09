import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { loginUser } from "../api/authApi";
import { PageLayout } from "../components/layout/PageLayout";
import { FormCard } from "../components/ui/FormCard";
import { FormField } from "../components/ui/FormField";
import { ROUTES } from "../routes/routes";
import { validateLoginForm } from "../utils/validators";

export function LoginPage(): React.ReactElement {
  const navigate = useNavigate();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  async function handleLogin(): Promise<void> {
    setError("");

    const validationError = validateLoginForm({ email, password });
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      await loginUser({ email: email.trim(), password });
      toast.success("Zalogowano pomyślnie.");
      navigate(ROUTES.DASHBOARD);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Nie udało się zalogować.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageLayout>
      <FormCard
        title="Logowanie"
        submitLabel="Zaloguj się"
        loadingLabel="Logowanie..."
        loading={loading}
        error={error}
        onSubmit={handleLogin}
        footer={
          <p>
            Nie masz konta?{" "}
            <Link to={ROUTES.REGISTER}>Zarejestruj się</Link>
          </p>
        }
      >
        <FormField
          id="login-email"
          label="Email"
          type="email"
          value={email}
          placeholder="jan@example.com"
          autoComplete="email"
          disabled={loading}
          onChange={setEmail}
        />
        <FormField
          id="login-password"
          label="Hasło"
          type="password"
          value={password}
          placeholder="••••••••"
          autoComplete="current-password"
          disabled={loading}
          onChange={setPassword}
        />
      </FormCard>
    </PageLayout>
  );
}
