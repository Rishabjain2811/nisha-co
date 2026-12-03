"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Loader2 } from "lucide-react";

export function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const requestedNext = params.get("next");
  const next =
    requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";

  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") === "confirmation"
      ? "That email confirmation link is invalid or expired. Please sign in or try creating your account again."
      : null
  );
  const [info, setInfo] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    setInfo(null);

    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      if (isSignUp && !/^\d{10}$/.test(phone)) {
        setError("Enter a valid 10-digit mobile number.");
        return;
      }

      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        setError("Login is unavailable because Supabase has not been configured. Add .env.local and restart the app.");
        return;
      }

      const supabase = createClient();
      const request = isSignUp
        ? supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: name.trim(), phone },
              emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
            },
          })
        : supabase.auth.signInWithPassword({ email: email.trim(), password });
      const result = await Promise.race([
        request,
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error("The sign-in request timed out. Check your internet connection and try again.")),
            15000
          );
        }),
      ]);

      if (result.error) {
        setError(getAuthErrorMessage(result.error.message));
        return;
      }

      if (isSignUp && !result.data.session) {
        setInfo("Account created. Check your email to confirm it, then sign in with your password.");
        setIsSignUp(false);
        setPassword("");
        return;
      }

      router.push(next);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? getAuthErrorMessage(cause.message)
          : "Unable to sign in. Please try again."
      );
    } finally {
      if (timeout) clearTimeout(timeout);
      setBusy(false);
    }
  }

  return (
    <form
      className="card p-7 md:p-9 space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {isSignUp && (
        <div>
          <label className="label" htmlFor="auth-name">Full name</label>
          <input
            id="auth-name"
            className="input"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      )}
      {isSignUp && (
        <div>
          <label className="label" htmlFor="auth-phone">Mobile number</label>
          <input
            id="auth-phone"
            className="input"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="10-digit mobile number"
            maxLength={10}
            pattern="[0-9]{10}"
            title="Enter exactly 10 digits"
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
          />
          <p className="mt-1.5 text-xs text-greige">No verification code needed.</p>
        </div>
      )}
      <div>
        <label className="label" htmlFor="auth-email">Email address</label>
        <input
          id="auth-email"
          className="input"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          className="input"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          minLength={6}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      {info && <p className="text-sm text-taupe">{info}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? <Loader2 size={17} className="animate-spin" /> : isSignUp ? "Create Account" : "Sign In"}
      </button>
      <button
        type="button"
        onClick={() => {
          setIsSignUp((value) => !value);
          setError(null);
          setInfo(null);
        }}
        className="w-full text-sm text-greige hover:text-charcoal"
      >
        {isSignUp ? "Already have an account? Sign in" : "New here? Create an account"}
      </button>
      <p className="text-[11px] text-greige text-center">
        You’ll stay signed in on this device until you sign out or your session expires.
      </p>
    </form>
  );
}

function getAuthErrorMessage(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email or password is incorrect. Check your details or create an account.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email before signing in. Check your inbox and spam folder.";
  }
  if (normalized.includes("already registered") || normalized.includes("user already registered")) {
    return "An account with this email already exists. Switch to sign in instead.";
  }
  if (
    normalized.includes("fetch") ||
    normalized.includes("network") ||
    normalized.includes("timed out") ||
    normalized.includes("timeout")
  ) {
    return message.includes("timed out")
      ? message
      : "Unable to reach the sign-in service. Check your internet connection and try again.";
  }
  return message;
}
