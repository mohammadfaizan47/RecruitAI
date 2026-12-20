
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { Hub } from "aws-amplify/utils";
import {
  getCurrentUser,
  signOut,
  fetchUserAttributes,
  fetchAuthSession,
} from "aws-amplify/auth";

type AuthUser = {
  username: string;
  userId: string;
  name: string;
  displayUsername: string;
  photoUrl: string | null;
};

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const [currentUser, attributes, session] = await Promise.all([
        getCurrentUser(),
        fetchUserAttributes(),
        fetchAuthSession(),
      ]);

      let photoUrl: string | null = null;
      const token = session.tokens?.accessToken?.toString();

      if (token) {
        try {
          const response = await fetch("/api/profile/photo", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          });

          if (response.ok) {
            const data = await response.json();
            photoUrl = data.photoUrl || null;
          }
        } catch (error) {
          console.error("Profile photo loading failed:", error);
        }
      }

      setUser({
        username: currentUser.username,
        userId: currentUser.userId,
        name: attributes.name || "",
        displayUsername: attributes["custom:display_username"] || "",
        photoUrl,
      });
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    let active = true;

    const checkUser = async () => {
      try {
        await refreshUser();
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void checkUser();

    const unsubscribe = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedIn") {
        void refreshUser();
      }

      if (payload.event === "signedOut") {
        setUser(null);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const logout = async () => {
    await signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, logout, refreshUser }}
    >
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