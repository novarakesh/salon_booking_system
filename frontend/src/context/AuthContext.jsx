import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function readStoredUser() {
  try {
    const savedUser = localStorage.getItem("novaUser");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    localStorage.removeItem("novaUser");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem("novaToken") || "");

  function logout() {
    setUser(null);
    setToken("");
    localStorage.removeItem("novaUser");
    localStorage.removeItem("novaToken");
  }

  useEffect(() => {
    if (!token) return;
    let active = true;

    fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async (res) => {
        if (res.status === 401 || res.status === 404) {
          if (active) logout();
          return;
        }
        if (!res.ok) return;
        const freshUser = await res.json();
        if (active && freshUser?.email) {
          setUser(freshUser);
          localStorage.setItem("novaUser", JSON.stringify(freshUser));
        }
      })
      .catch(() => { });

    return () => { active = false; };
  }, [token]);

  async function login(email, password) {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not log in");

    setUser(data.user);
    setToken(data.token);
    localStorage.setItem("novaUser", JSON.stringify(data.user));
    localStorage.setItem("novaToken", data.token);
    return data.user;
  }

  async function signup(name, email, password) {
    const response = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not create account");

    setUser(data.user);
    setToken(data.token);
    localStorage.setItem("novaUser", JSON.stringify(data.user));
    localStorage.setItem("novaToken", data.token);
    return data.user;
  }

  return (
    <AuthContext.Provider value={{ user, token, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
