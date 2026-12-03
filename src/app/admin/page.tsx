import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarCheck, CheckCircle2, Clock, IndianRupee, XCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getAdminBookings, getAdminStats } from "@/lib/data";
import { formatDateLong, formatINR, formatTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const [stats, bookings] = await Promise.all([getAdminStats(), getAdminBookings()]);
  const today = new Date().toISOString().slice(0, 10);
  const todayBookings = bookings
    .filter((b) => b.booking_date === today)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const pending = bookings
    .filter((b) => b.status === "PENDING")
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date))
    .slice(0, 6);

  const cards = [
    { label: "Total bookings", value: stats.total, icon: CalendarCheck },
    { label: "Today's bookings", value: stats.todayBookings, icon: Clock },
    { label: "Pending requests", value: stats.pending, icon: Clock, href: "/admin/bookings?status=PENDING" },
    { label: "Confirmed", value: stats.confirmed, icon: CheckCircle2 },
    { label: "Completed", value: stats.completed, icon: CheckCircle2 },
    { label: "Cancelled / declined", value: stats.cancelled, icon: XCircle },
    { label: "Today's earnings", value: formatINR(stats.todayEarnings), icon: IndianRupee },
    { label: "This month's earnings", value: formatINR(stats.monthlyEarnings), icon: IndianRupee },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl">Overview</h1>
      <p className="mt-1 text-sm text-greige">Welcome back, {admin.full_name || "Nisha"}. Here&rsquo;s today at a glance.</p>

      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const inner = (
            <div className="card p-5 h-full">
              <c.icon size={18} className="text-taupe" />
              <p className="mt-3 font-display text-2xl md:text-3xl">{c.value}</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-greige">{c.label}</p>
            </div>
          );
          return c.href ? <Link key={c.label} href={c.href} className="hover:shadow-md transition-shadow rounded-3xl">{inner}</Link> : <div key={c.label}>{inner}</div>;
        })}
      </div>

      <div className="mt-10 grid lg:grid-cols-2 gap-6">
        {/* today's schedule */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Today&rsquo;s schedule</h2>
            <Link href="/admin/bookings" className="text-xs font-semibold text-taupe inline-flex items-center gap-1">All bookings <ArrowRight size={12} /></Link>
          </div>
          <div className="mt-4 space-y-3">
            {todayBookings.length === 0 && <p className="text-sm text-greige py-4 text-center">No bookings today.</p>}
            {todayBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-cream border border-line">
                <div>
                  <p className="text-sm font-semibold">{formatTime(b.start_time)} · {b.service_name}</p>
                  <p className="text-xs text-greige">{b.address_text.split(",")[0]}</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-beige text-charcoal">
                  {STATUS_LABELS[b.status]}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* pending requests */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Pending requests</h2>
            <Link href="/admin/bookings?status=PENDING" className="text-xs font-semibold text-taupe inline-flex items-center gap-1">Review <ArrowRight size={12} /></Link>
          </div>
          <div className="mt-4 space-y-3">
            {pending.length === 0 && <p className="text-sm text-greige py-4 text-center">No pending requests. 🎉</p>}
            {pending.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-50/60 border border-amber-100">
                <div>
                  <p className="text-sm font-semibold">#{b.booking_ref} · {b.service_name}</p>
                  <p className="text-xs text-greige">{formatDateLong(b.booking_date)} · {formatTime(b.start_time)}</p>
                </div>
                <Link href={`/admin/bookings?status=PENDING&open=${b.id}`} className="btn btn-primary !py-1.5 !px-4 text-xs shrink-0">
                  Review
                </Link>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
