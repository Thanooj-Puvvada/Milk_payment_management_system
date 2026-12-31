import React, { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  apiFetch,
  clearAuthSession,
  getAuthToken,
  getStoredUsername,
  setAuthSession,
} from "../api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getAuthToken()));
  const [username, setUsername] = useState(getStoredUsername());
  const [checkingAuth, setCheckingAuth] = useState(Boolean(getAuthToken()));
  const navigate = useNavigate();

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    let cancelled = false;
    apiFetch("/api/auth/me/")
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setIsAuthenticated(true);
          setUsername(data.username || getStoredUsername());
        } else {
          clearAuthSession();
          setIsAuthenticated(false);
        }
      })
      .catch(() => {
        // Keep session state if server is temporarily unreachable; API calls will handle 401
      })
      .finally(() => {
        if (!cancelled) setCheckingAuth(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (userInput, password) => {
    try {
      const res = await apiFetch("/api/auth/login/", {
        method: "POST",
        body: JSON.stringify({ username: userInput, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.token) {
        setAuthSession(data.token, data.username || userInput);
        setUsername(data.username || userInput);
        setIsAuthenticated(true);
        navigate("/dashboard");
        return { ok: true };
      }
      return {
        ok: false,
        error: data.error || "Invalid username or password.",
      };
    } catch {
      return {
        ok: false,
        error: "Could not reach backend server. Ensure Django is running.",
      };
    }
  };

  const logout = async () => {
    try {
      await apiFetch("/api/auth/logout/", { method: "POST" });
    } catch {
      // Ignore network failures on logout
    }
    clearAuthSession();
    setIsAuthenticated(false);
    navigate("/");
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, username, checkingAuth, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
