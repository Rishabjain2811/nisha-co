"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, User } from "lucide-react";
import { Logo } from "./Logo";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const pathname = usePathname();
  const hideChrome = pathname.startsWith("/admin");

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(async ({ data }) => {
        setAuthed(!!data.user);
        if (data.user) {
          const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
          setIsAdmin(p?.role === "admin");
        }
      });
      const { data: sub } = supabase.auth.onAuthStateChange(() => {
        supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user));
      });
      return () => sub.subscription.unsubscribe();
    } catch {
      // Supabase not configured yet — render logged-out nav
      return;
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setOpen(false), 0);
    return () => clearTimeout(t);
  }, [pathname]);

  if (hideChrome) return null;

  return (
    <header className="sticky top-0 z-50 border-b-2 border-black bg-ivory">
      <nav className="mx-auto max-w-7xl px-5 md:px-8 h-20 flex items-center justify-between">
        <Logo />

        <div className="hidden lg:flex items-center gap-8">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "link-line text-[13px] font-semibold tracking-[0.12em] uppercase text-greige hover:text-charcoal transition-colors",
                pathname === l.href && "text-charcoal"
              )}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-4">
          {authed ? (
            <>
              {isAdmin && (
                <Link href="/admin" className="text-[13px] font-semibold tracking-[0.12em] uppercase text-taupe hover:text-charcoal transition-colors">
                  Admin
                </Link>
              )}
              <Link href="/dashboard" className="btn btn-ghost !py-2.5 !px-5 text-sm">
                <User size={15} /> My Account
              </Link>
            </>
          ) : (
            <Link href="/auth/login" className="text-[13px] font-semibold tracking-[0.12em] uppercase text-greige hover:text-charcoal transition-colors">
              Login
            </Link>
          )}
          <Link href="/book" className="btn btn-primary !py-2.5 !px-6 text-sm">
            Book a service
          </Link>
        </div>

        <button
          className="lg:hidden border-2 border-black bg-cream p-2.5 text-charcoal shadow-[4px_4px_0_#000] transition-transform hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* mobile menu */}
      <div
        className={cn(
          "lg:hidden overflow-hidden transition-all duration-300",
          open ? "max-h-[520px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="px-4 pb-4 pt-2">
          <div className="mobile-panel flex flex-col gap-5 border-2 border-black bg-ivory p-5 shadow-[8px_8px_0_#000]">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="min-h-6 text-sm font-semibold tracking-[0.12em] uppercase text-charcoal"
              >
                {l.label}
              </Link>
            ))}
            <div className="h-px bg-line/80" />
            <Link href="/admin" className="btn btn-ghost min-h-12 w-full">
              Admin
            </Link>
            {authed ? (
              <>
                <Link href="/dashboard" className="text-sm font-semibold tracking-[0.12em] uppercase text-charcoal">
                  My Account
                </Link>
              </>
            ) : (
              <Link href="/auth/login" className="text-sm font-semibold tracking-[0.12em] uppercase text-charcoal">
                Login
              </Link>
            )}
            <Link href="/book" className="btn btn-primary min-h-12 w-full">
              Book a service
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
