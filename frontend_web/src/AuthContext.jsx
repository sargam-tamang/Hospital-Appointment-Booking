import { createContext, useContext, useEffect, useState } from "react";
import { clearAppointmentDoctorCache, getMe, login as loginRequest, logout as logoutRequest, setToken, setUnauthorizedHandler } from "./api.js";

const AuthContext = createContext(null);
const USER_KEY = "hab_user";

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  function clearSession() {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    clearAppointmentDoctorCache();
    setUser(null);
  }

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!localStorage.getItem("hab_token")) {
      setReady(true);
      return undefined;
    }

    getMe()
      .then((payload) => {
        if (cancelled || !payload.data) return;
        setUser(payload.data);
        localStorage.setItem(USER_KEY, JSON.stringify(payload.data));
      })
      .catch((err) => {
        if (!cancelled) {
          clearSession();
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email, password) {
    const payload = await loginRequest(email, password);
    setToken(payload.token);
    setUser(payload.user);
    localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
    setError("");
  }

  async function logout() {
    try {
      await logoutRequest();
    } catch {
      // The token is discarded locally even if the server call fails.
    }
    clearSession();
  }

  return (
    <AuthContext.Provider value={{ user, ready, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
