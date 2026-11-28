import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

// JWT eke "exp" (seconds) eka balala token eka thawa valid da kiyala balanawa.
// Meka UI ekata witharai - token eka hariyatama check karanne backend eken.
function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

// Page eka refresh kalama: expire wela nathi token ekak thiyenawa nam witharai user wa restore karanne
function loadSavedUser() {
  const token = localStorage.getItem("token");
  const saved = localStorage.getItem("user");
  if (!token || !saved || tokenExpiry(token) <= Date.now()) {
    clearSession();
    return null;
  }
  try {
    return JSON.parse(saved);
  } catch {
    clearSession();
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadSavedUser);

  // Token eka expire wena welawata auto logout (tab eka open karala thibbath)
  useEffect(() => {
    if (!user) return;
    const msLeft = tokenExpiry(localStorage.getItem("token") ?? "") - Date.now();
    const timer = setTimeout(() => {
      clearSession();
      setUser(null);
    }, Math.max(0, Math.min(msLeft, 2_147_483_647)));
    return () => clearTimeout(timer);
  }, [user]);

  async function login(email, password) {
    const { data } = await api.post("/api/auth/login", { email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  async function register(name, email, password, role) {
    // Auto login wenne na - register unata passe login page ekata yanawa
    await api.post("/api/auth/register", { name, email, password, role });
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
