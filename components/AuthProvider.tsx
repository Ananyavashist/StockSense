"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { credentialsMatch, DEMO_USERNAME } from "@/lib/auth";

const SESSION_KEY = "walmart-clone-session";
const EMPTY_SESSION = "";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener());
}

function getSessionSnapshot() {
  return localStorage.getItem(SESSION_KEY) ?? EMPTY_SESSION;
}

function writeSession(username: string) {
  if (username) localStorage.setItem(SESSION_KEY, username);
  else localStorage.removeItem(SESSION_KEY);
  emit();
}

type AuthContextValue = {
  username: string | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(subscribe, getSessionSnapshot, () => EMPTY_SESSION);
  const username = raw === DEMO_USERNAME ? raw : null;

  const login = useCallback((nextUsername: string, password: string) => {
    if (!credentialsMatch(nextUsername, password)) return false;
    writeSession(DEMO_USERNAME);
    return true;
  }, []);

  const logout = useCallback(() => writeSession(""), []);

  const value = useMemo(() => ({ username, login, logout }), [username, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
