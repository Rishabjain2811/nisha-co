"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  Settings,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { signOut } from "@/lib/actions";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/types";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/admin/availability", label: "Availability", icon: Scissors },
  { href: "/admin/services", label: "Services", icon: UtensilsCrossed },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/settings", label: "Travel & Settings", icon: Settings },
];

export function AdminShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-6 border-b border-line">
        <Logo />
        <p className="mt-1 text-[10px] font-bold tracking-[0.25em] uppercase text-taupe">Admin</p>
      </div>
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV.map((n) => {
          const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors",
                active ? "bg-charcoal text-ivory" : "text-greige hover:bg-beige hover:text-charcoal"
              )}
            >
              <n.icon size={17} />
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-4 py-5 border-t border-line">
        <p className="px-3 text-xs text-greige truncate">{profile.full_name || profile.email}</p>
        <button
          onClick={() => signOut()}
          className="mt-2 w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-greige hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut size={17} /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-beige/30">
      {/* desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-cream border-r border-line z-40">
        {nav}
      </aside>

      {/* mobile top bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-cream border-b border-line px-4 h-16 flex items-center justify-between">
        <Logo />
        <button onClick={() => setOpen(!open)} aria-label="Menu" className="p-2">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && <div className="lg:hidden fixed inset-0 z-30 bg-cream pt-16">{nav}</div>}

      <main className="lg:pl-64">
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-8 md:py-10">{children}</div>
      </main>
    </div>
  );
}
