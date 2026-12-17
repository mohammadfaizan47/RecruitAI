"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  signIn,
  signOut,
  confirmSignIn,
  resetPassword,
  confirmResetPassword,
} from "aws-amplify/auth";
import { useAuth } from "@/components/auth/auth-provider";

type Mode = "login" | "new-password" | "forgot" | "verify-reset";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionCheckComplete, setSessionCheckComplete] = useState(false);

  // Always show the login page when /login is opened.
  // If an old session exists, sign it out first.
  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      if (loading) return;

      try {
        if (user) {
          await signOut();
          await refreshUser();
        }
      } catch (err) {
        console.error("Session sign-out failed:", err);
      } finally {
        if (!cancelled) {
          setSessionCheckComplete(true);
        }
      }
    }

    checkSession();

    return () => {
      cancelled = true;
    };
  }, [loading, user, refreshUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await signIn({
        username: email.trim(),
        password,
      });

      if (result.isSignedIn) {
        await refreshUser();
        router.replace("/dashboard");
      } else if (
        result.nextStep.signInStep ===
        "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED"
      ) {
        setMode("new-password");
      } else {
        setMessage(
          `Additional authentication required: ${result.nextStep.signInStep}`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const result = await confirmSignIn({
        challengeResponse: newPassword,
      });

      if (result.isSignedIn) {
        await refreshUser();
        router.replace("/dashboard");
      } else {
        setMessage("Additional verification is required.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Password update failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await resetPassword({
        username: email.trim(),
      });

      if (
        result.nextStep.resetPasswordStep ===
        "CONFIRM_RESET_PASSWORD_WITH_CODE"
      ) {
        setMode("verify-reset");
        setMessage("A password reset code has been sent to your email.");
      } else {
        setMessage("Follow the next password reset step.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reset password."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      await confirmResetPassword({
        username: email.trim(),
        confirmationCode: code.trim(),
        newPassword,
      });

      setMode("login");
      setPassword("");
      setNewPassword("");
      setCode("");
      setMessage("Password reset successfully. Please sign in.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Password reset failed."
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading || !sessionCheckComplete) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">
          Loading RecruitAI...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 shadow-xl">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            RecruitAI
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            HR Portal — {
              mode === "login"
                ? "Sign in to your account"
                : mode === "new-password"
                ? "Set your new password"
                : mode === "forgot"
                ? "Reset your password"
                : "Verify your reset code"
            }
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {message && (
          <p className="rounded-lg bg-primary/10 p-3 text-sm text-foreground">
            {message}
          </p>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Email address
              </label>

              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                placeholder="hr@company.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Password
              </label>

              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter your password"
              />
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMessage("");
                  setMode("forgot");
                }}
                className="text-sm text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              disabled={busy}
              className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
        )}

        {mode === "new-password" && (
          <form onSubmit={handleNewPassword} className="space-y-4">
            <label className="block text-sm font-medium">
              New password
            </label>

            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border bg-background px-4 py-3 text-sm"
              placeholder="Create a new password"
            />

            <button
              disabled={busy}
              className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Updating..." : "Set new password"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <label className="block text-sm font-medium">
              Registered email address
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border bg-background px-4 py-3 text-sm"
              placeholder="hr@company.com"
            />

            <button
              disabled={busy}
              className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Sending code..." : "Send reset code"}
            </button>

            <button
              type="button"
              onClick={() => {
                setError("");
                setMessage("");
                setMode("login");
              }}
              className="w-full text-sm text-muted-foreground hover:underline"
            >
              Back to sign in
            </button>
          </form>
        )}

        {mode === "verify-reset" && (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            <label className="block text-sm font-medium">
              Email verification code
            </label>

            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-lg border bg-background px-4 py-3 text-sm"
              placeholder="Enter code"
            />

            <label className="block text-sm font-medium">
              New password
            </label>

            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border bg-background px-4 py-3 text-sm"
              placeholder="Create a new password"
            />

            <button
              disabled={busy}
              className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Access is restricted to administrator-created HR accounts.
        </p>
      </div>
    </main>
  );
}