
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { api } from "../services/api";

const AuthContext = createContext(null);

const TOKEN_KEY = "spendwise_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const checkAuth = async () => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      // Fetch the currently authenticated user
      const response = await api("/auth/me", {
        method: "GET",
      });

      setUser(response.user);
    } catch (error) {
      console.error("Authentication check failed:", error);
      clearSession();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await api("/auth/login", {
      method: "POST",
      body: {
        email,
        password,
      },
    });

    localStorage.setItem(
      TOKEN_KEY,
      response.access_token
    );

    setUser(response.user);

    return response.user;
  };

  const register = async (fullName, email, password) => {
    const response = await api("/auth/register", {
      method: "POST",
      body: {
        full_name: fullName,
        email,
        password,
      },
    });

    localStorage.setItem(
      TOKEN_KEY,
      response.access_token
    );

    setUser(response.user);

    return response.user;
  };

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user), 
        login,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
