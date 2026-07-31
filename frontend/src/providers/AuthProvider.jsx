import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getCurrentUserRequest, loginRequest } from "@/api/auth";
import { getErrorMessage, setUnauthorizedHandler } from "@/lib/api";
import { getStoredToken, setStoredToken } from "@/lib/storage";
import { useToast } from "./ToastProvider";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(getStoredToken()));
  const { error: showError } = useToast();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
      setStoredToken(null);
      showError("Your session expired. Please sign in again.", "Session expired");
    });

    return () => setUnauthorizedHandler(null);
  }, [showError]);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function restore() {
      setIsLoading(true);
      try {
        const restoredUser = await getCurrentUserRequest();
        if (!cancelled) {
          setUser(restoredUser);
        }
      } catch {
        if (!cancelled) {
          setToken(null);
          setUser(null);
          setStoredToken(null);
          showError("Your session expired. Please sign in again.", "Session expired");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    restore();

    return () => {
      cancelled = true;
    };
  }, [token, showError]);

  async function login(payload) {
    const response = await loginRequest(payload);
    setToken(response.token);
    setStoredToken(response.token);
    setUser(response.user);
    return response.user;
  }

  function logout() {
    setToken(null);
    setStoredToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({
      token,
      user,
      isLoading,
      isAuthenticated: Boolean(user && token),
      login: async (payload) => {
        try {
          return await login(payload);
        } catch (error) {
          throw new Error(getErrorMessage(error, "Unable to sign in."));
        }
      },
      logout
    }),
    [token, user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return value;
}
