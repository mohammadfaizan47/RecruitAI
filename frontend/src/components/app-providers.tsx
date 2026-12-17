"use client";

import "@/lib/amplify";
import { AuthProvider } from "@/components/auth/auth-provider";
import type { ReactNode } from "react";

export function AppProviders({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
