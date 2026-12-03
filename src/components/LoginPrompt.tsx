"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const DISMISSED_KEY = "nisha-login-prompt-dismissed";

export function LoginPrompt() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const isEligibleRoute =
    !pathname.startsWith("/admin") && !pathname.startsWith("/auth/login");

  useEffect(() => {
    const shouldShowOnRoute =
      !pathname.startsWith("/admin") && !pathname.startsWith("/auth/login");
    if (
      !shouldShowOnRoute ||
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      window.sessionStorage.getItem(DISMISSED_KEY)
    ) {
      return;
    }

    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hasUser: boolean | null = null;
    let delayElapsed = false;

    const showIfGuest = () => {
      if (
        active &&
        delayElapsed &&
        hasUser === false &&
        !window.sessionStorage.getItem(DISMISSED_KEY)
      ) {
        window.sessionStorage.setItem(DISMISSED_KEY, "true");
        setVisible(true);
      }
    };

    try {
      const supabase = createClient();
      timer = setTimeout(() => {
        delayElapsed = true;
        showIfGuest();
      }, 5000);
      void supabase.auth.getUser().then(({ data }) => {
        hasUser = !!data.user;
        if (hasUser) setVisible(false);
        else showIfGuest();
      });
      const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
        hasUser = !!session?.user;
        if (hasUser) setVisible(false);
      });

      return () => {
        active = false;
        if (timer) clearTimeout(timer);
        subscription.subscription.unsubscribe();
      };
    } catch {
      if (timer) clearTimeout(timer);
      return;
    }
  }, [pathname]);

  if (!visible || !isEligibleRoute) return null;

  function dismiss() {
    window.sessionStorage.setItem(DISMISSED_KEY, "true");
    setVisible(false);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-prompt-title"
        className="relative w-full max-w-md rounded-[1.75rem] border border-white/80 bg-cream/95 p-7 pr-14 shadow-[0_24px_80px_-28px_rgba(20,18,16,0.55)] backdrop-blur-2xl sm:p-9"
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close sign-in reminder"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/80 text-charcoal transition-colors hover:bg-beige"
        >
          <X size={19} />
        </button>
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-taupe">Welcome to NISHA &amp; CO.</p>
        <h2 id="login-prompt-title" className="mt-3 font-display text-3xl leading-tight">
          Keep your bookings close.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-greige">
          Sign in or create an account to keep track of your appointments. You can also continue browsing without an account.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link href="/auth/login" onClick={dismiss} className="btn btn-primary min-h-12 w-full">
            Sign in or create account
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-11 rounded-full px-4 text-sm font-semibold text-greige transition-colors hover:bg-beige/70 hover:text-charcoal"
          >
            Continue browsing
          </button>
        </div>
      </section>
    </div>
  );
}
