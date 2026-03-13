import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { applyAuthToken, userApi } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    applyAuthToken(token);
    if (token) {
      userApi.get("/users/me").then((res) => setUser(res.data)).catch(() => {
        setToken("");
        setUser(null);
        localStorage.removeItem("token");
      });
    }
  }, [token]);

  const login = async (payload) => {
    setLoading(true);
    try {
      const res = await userApi.post("/auth/login", payload);
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem("token", res.data.token);
      applyAuthToken(res.data.token);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.response?.data?.error || "Login failed" };
    } finally {
      setLoading(false);
    }
  };

  const signup = async (payload) => {
    setLoading(true);
    try {
      const res = await userApi.post("/auth/register", payload);
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem("token", res.data.token);
      applyAuthToken(res.data.token);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.response?.data?.error || "Signup failed" };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem("token");
    applyAuthToken("");
  };

  const value = useMemo(() => ({ token, user, loading, login, signup, logout }), [token, user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
