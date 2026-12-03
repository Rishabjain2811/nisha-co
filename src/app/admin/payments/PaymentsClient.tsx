"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Loader2 } from "lucide-react";
import { adminRecordPayment } from "@/lib/admin-actions";
import { formatDateShort, formatINR } from "@/lib/utils";

interface Payment {
  id: string;
  booking_id: string;
  amount: number;
  status: string;
  received_at: string | null;
  created_at: string;
  bookings: { booking_ref: string; service_name: string; booking_date: string; user_id: string } | null;
}
interface CompletedBooking {
  id: string;
  booking_ref: string;
  service_name: string;
  booking_date: string;
  total_estimate: number | null;
}

export function PaymentsClient({ payments, completedBookings }: { payments: Payment[]; completedBookings: CompletedBooking[] }) {
  const router = useRouter();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const collected = payments.filter((p) => p.status === "received");
  const todayTotal = collected.filter((p) => p.received_at?.startsWith(today)).reduce((s, p) => s + Number(p.amount), 0);
  const monthTotal = collected.filter((p) => p.received_at?.startsWith(month)).reduce((s, p) => s + Number(p.amount), 0);

  // completed bookings without a payment record
  const paidBookingIds = new Set(payments.map((p) => p.booking_id));
  const unpaid = completedBookings.filter((b) => !paidBookingIds.has(b.id));

  async function record(b: CompletedBooking) {
    const amount = parseFloat(amounts[b.id] || b.total_estimate?.toString() || "");
    if (isNaN(amount) || amount <= 0) { setMsg("Enter a valid amount."); return; }
    setBusy(b.id); setMsg(null);
    const res = await adminRecordPayment(b.id, amount);
    setBusy(null);
    setMsg(res.error ?? `Payment recorded for #${b.booking_ref}.`);
    if (!res.error) router.refresh();
  }

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl">Payments</h1>
      <p className="mt-1 text-sm text-greige">Cash collected after completed services. No online payments.</p>
      {msg && <p className="mt-4 text-sm bg-beige/70 border border-line rounded-xl px-4 py-3">{msg}</p>}

      <div className="mt-8 grid grid-cols-3 gap-4">
        {[
          { label: "Collected today", value: formatINR(todayTotal) },
          { label: "Collected this month", value: formatINR(monthTotal) },
          { label: "Pending collection", value: `${unpaid.length} booking${unpaid.length === 1 ? "" : "s"}` },
        ].map((s) => (
          <div key={s.label} className="card p-5">
            <p className="font-display text-xl md:text-2xl">{s.value}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-greige">{s.label}</p>
          </div>
        ))}
      </div>

      {/* unpaid completed bookings */}
      {unpaid.length > 0 && (
        <section className="card mt-8 p-6">
          <h2 className="font-display text-xl flex items-center gap-2"><Banknote size={18} className="text-taupe" /> Awaiting cash collection</h2>
          <div className="mt-4 space-y-3">
            {unpaid.map((b) => (
              <div key={b.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-line bg-cream">
                <div>
                  <p className="text-sm font-semibold">#{b.booking_ref} · {b.service_name}</p>
                  <p className="text-xs text-greige">{formatDateShort(b.booking_date)} · Expected {formatINR(b.total_estimate)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    className="input !py-2 !w-28 text-sm"
                    inputMode="decimal"
                    placeholder={b.total_estimate?.toString() ?? "Amount"}
                    value={amounts[b.id] ?? ""}
                    onChange={(e) => setAmounts({ ...amounts, [b.id]: e.target.value })}
                  />
                  <button disabled={busy === b.id} onClick={() => record(b)} className="btn btn-primary !py-2 !px-4 text-sm">
                    {busy === b.id ? <Loader2 size={14} className="animate-spin" /> : "Received"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* payment history */}
      <section className="card mt-8 p-6">
        <h2 className="font-display text-xl">Payment history</h2>
        <div className="mt-4 overflow-x-auto thin-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-greige border-b border-line">
                <th className="pb-2 pr-4">Booking</th>
                <th className="pb-2 pr-4">Service</th>
                <th className="pb-2 pr-4">Date</th>
                <th className="pb-2 pr-4">Amount</th>
                <th className="pb-2 pr-4">Received</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-greige">No payments recorded yet.</td></tr>
              )}
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-line/60 last:border-0">
                  <td className="py-3 pr-4 font-semibold">#{p.bookings?.booking_ref ?? "—"}</td>
                  <td className="py-3 pr-4 text-greige">{p.bookings?.service_name ?? "—"}</td>
                  <td className="py-3 pr-4 text-greige">{p.bookings ? formatDateShort(p.bookings.booking_date) : "—"}</td>
                  <td className="py-3 pr-4 font-semibold">{formatINR(Number(p.amount))}</td>
                  <td className="py-3 pr-4 text-greige">{p.received_at ? formatDateShort(p.received_at.slice(0, 10)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
