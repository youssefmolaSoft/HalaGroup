"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { CurrentUser } from "@/types/auth";
import {
  apiGetMe,
  apiLogin,
  apiLogout,
  apiLogoutAll,
  setAccessToken,
  setOnAuthFailure,
  silentRefreshToken,
} from "@/lib/api/auth";
import { useRouter } from "next/navigation";

interface AuthContextType {
  user: CurrentUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refresh: () => Promise<boolean>;
  refreshMe: () => Promise<CurrentUser | null>;
  updateUserState: (updated: CurrentUser) => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [accessTokenState, setAccessTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const handleLogoutCleanup = useCallback(() => {
    setAccessToken(null);
    setAccessTokenState(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async (): Promise<boolean> => {
    try {
      const token = await silentRefreshToken();
      if (token) {
        setAccessTokenState(token);
        const userData = await apiGetMe();
        setUser(userData);
        return true;
      } else {
        handleLogoutCleanup();
        return false;
      }
    } catch {
      handleLogoutCleanup();
      return false;
    }
  }, [handleLogoutCleanup]);

  // On mount: attempt silent refresh to restore in-memory session from HttpOnly cookie
  useEffect(() => {
    setOnAuthFailure(() => {
      handleLogoutCleanup();
    });

    let isMounted = true;
    const initAuth = async () => {
      // Skip silent refresh on normal public pages so visitors don't trigger unnecessary auth roundtrips
      if (typeof window !== "undefined") {
        const path = window.location.pathname.toLowerCase();
        const isAdminOrAuthRoute =
          /\/(admin|signin|forgot-password|reset-password|accept-invite)(\/|$)/.test(path);
        const isPreview = new URLSearchParams(window.location.search).get("preview") === "1";
        if (!isAdminOrAuthRoute && !isPreview) {
          if (isMounted) setIsLoading(false);
          return;
        }
      }

      try {
        const token = await silentRefreshToken();
        if (token && isMounted) {
          setAccessTokenState(token);
          const userData = await apiGetMe();
          if (isMounted) {
            setUser(userData);
            if (userData.preferredTheme && typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("booths:theme-sync", { detail: userData.preferredTheme }));
            }
          }
        }
      } catch {
        if (isMounted) handleLogoutCleanup();
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    initAuth();

    return () => {
      isMounted = false;
    };
  }, [handleLogoutCleanup]);

  const login = async (email: string, password: string) => {
    const res = await apiLogin(email, password);
    setAccessTokenState(res.accessToken);
    setUser(res.user);
    if (res.user.preferredTheme && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("booths:theme-sync", { detail: res.user.preferredTheme }));
    }
  };

  const refreshMe = useCallback(async (): Promise<CurrentUser | null> => {
    try {
      const userData = await apiGetMe();
      setUser(userData);
      return userData;
    } catch {
      return null;
    }
  }, []);

  const updateUserState = useCallback((updated: CurrentUser) => {
    setUser(updated);
  }, []);

  const logout = async () => {
    try {
      await apiLogout();
    } finally {
      handleLogoutCleanup();
      router.push("/admin/signin");
    }
  };

  const logoutAll = async () => {
    try {
      await apiLogoutAll();
    } finally {
      handleLogoutCleanup();
      router.push("/admin/signin");
    }
  };

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (user.roles.includes("SuperAdmin")) return true;
    return user.permissions.includes(permission);
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
    return user.roles.includes(role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken: accessTokenState,
        isAuthenticated: !!user && !!accessTokenState,
        isLoading,
        login,
        logout,
        logoutAll,
        refresh,
        refreshMe,
        updateUserState,
        hasPermission,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
