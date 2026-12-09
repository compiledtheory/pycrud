import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { registerUser } from "../api/authApi";
import { PageLayout } from "../components/layout/PageLayout";
import { FormCard } from "../components/ui/FormCard";
import { FormField } from "../components/ui/FormField";
import { ROUTES } from "../routes/routes";
import { validateRegisterForm } from "../utils/validators";

export function RegisterPage(): React.ReactElement {
  const navigate = useNavigate();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  async function handleRegister(): Promise<void> {
    setError("");

    const validationError = validateRegisterForm({
      email,
      password,
      confirmPassword,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      await registerUser({ email: email.trim(), password });
      toast.success("Konto zostało utworzone.");
      navigate(ROUTES.DASHBOARD);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Nie udało się utworzyć konta.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageLayout>
      <FormCard
        title="Rejestracja"
        submitLabel="Zarejestruj się"
        loadingLabel="Tworzenie konta..."
        loading={loading}
        error={error}
        onSubmit={handleRegister}
        footer={
          <p>
            Masz już konto? <Link to={ROUTES.LOGIN}>Zaloguj się</Link>
          </p>
        }
      >
        <FormField
          id="register-email"
          label="Email"
          type="email"
          value={email}
          placeholder="jan@example.com"
          autoComplete="email"
          disabled={loading}
          onChange={setEmail}
        />
        <FormField
          id="register-password"
          label="Hasło"
          type="password"
          value={password}
          placeholder="Min. 8 znaków, duża litera, cyfra i znak specjalny"
          autoComplete="new-password"
          disabled={loading}
          onChange={setPassword}
        />
        <FormField
          id="register-confirm-password"
          label="Powtórz hasło"
          type="password"
          value={confirmPassword}
          placeholder="••••••••"
          autoComplete="new-password"
          disabled={loading}
          onChange={setConfirmPassword}
        />
      </FormCard>
    </PageLayout>
  );
}
