import { useEffect, useState } from "react";

import { fetchCurrentUser } from "../api/authApi";
import { User } from "../types/auth";

export interface UseCurrentUserResult {
  user: User | null;
  loading: boolean;
  error: string;
}

export function useCurrentUser(): UseCurrentUserResult {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let isMounted = true;

    async function loadUser(): Promise<void> {
      try {
        const currentUser = await fetchCurrentUser();
        if (isMounted) {
          setUser(currentUser);
          setError("");
        }
      } catch (err: unknown) {
        if (isMounted) {
          const message =
            err instanceof Error ? err.message : "Brak aktywnej sesji.";
          setUser(null);
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      isMounted = false;
    };
  }, []);

  return { user, loading, error };
}
