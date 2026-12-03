"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Search,
  XCircle,
} from "lucide-react";
import {
  adminRecordPayment,
  adminRescheduleBooking,
  adminUpdateBookingDetails,
  adminUpdateBookingStatus,
} from "@/lib/admin-actions";
import { formatDateLong, formatINR, formatTime, cn } from "@/lib/utils";
import { computeSlots } from "@/lib/availability";
import { BOOKING_STATUSES, STATUS_LABELS, type BookingStatus } from "@/lib/constants";
import type { Booking, ServiceType } from "@/lib/types";

const FILTERS = ["all", ...BOOKING_STATUSES];

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-700",
  COMPLETED: "bg-charcoal text-ivory",
  CANCELLED: "bg-beige text-greige",
  EXPIRED: "bg-beige text-greige",
};

interface Props {
  bookings: Booking[];
  serviceTypes: ServiceType[];
  initialStatus: string;
  initialOpen: string | null;
  availability: {
    settings: { weekly_hours: Record<string, { active: boolean; start: string; end: string }>; slot_interval_minutes: number; hold_duration_hours: number; travel_mode: string; fixed_travel_charge: number | null } | null;
    blockedDates: string[];
    blockedSlots: { block_date: string; start_time: string; end_time: string }[];
    bookings: Pick<Booking, "booking_date" | "start_time" | "end_time" | "status" | "hold_expires_at">[];
  };
}

export function BookingsClient({ bookings, serviceTypes, initialStatus, initialOpen, availability }: Props) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "service">("date");
  const [openId, setOpenId] = useState<string | null>(initialOpen);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);

  // reschedule state
  const [resched, setResched] = useState<{ date: string; slot: string | null } | null>(null);
  const [priceForm, setPriceForm] = useState<{ service: string; travel: string; notes: string } | null>(null);
  const [payAmount, setPayAmount] = useState("");

  const filtered = useMemo(() => {
    let list = bookings;
    if (statusFilter !== "all") list = list.filter((b) => b.status === statusFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (b) =>
          b.booking_ref.toLowerCase().includes(q) ||
          b.service_name.toLowerCase().includes(q) ||
          b.address_text.toLowerCase().includes(q) ||
          b.booking_date.includes(q)
      );
    }
    return [...list].sort((a, b) =>
      sortBy === "date"
        ? `${a.booking_date}${a.start_time}`.localeCompare(`${b.booking_date}${b.start_time}`)
        : a.service_name.localeCompare(b.service_name)
    );
  }, [bookings, statusFilter, query, sortBy]);

  const open = bookings.find((b) => b.id === openId) ?? null;

  const reschedDate = resched?.date;
  const reschedSlots = useMemo(() => {
    if (!reschedDate || !open || !availability.settings) return [];
    return computeSlots({
      date: reschedDate,
      durationMinutes: open.duration_minutes,
      settings: availability.settings as never,
      blockedDates: availability.blockedDates,
      blockedSlots: availability.blockedSlots,
      bookings: availability.bookings,
    });
  }, [reschedDate, open, availability]);

  async function setStatus(b: Booking, status: BookingStatus) {
    const label =
      status === "CONFIRMED" ? "Accept" : status === "REJECTED" ? "Reject" : status === "COMPLETED" ? "Mark completed" : "Cancel";
    if (!["CONFIRMED", "COMPLETED"].includes(status) && !confirm(`${label} booking #${b.booking_ref}?`)) return;
    setBusy(b.id); setMsg(null); setWaUrl(null);
    const res = await adminUpdateBookingStatus(b.id, status);
    setBusy(null);
    if (res.error) setMsg(res.error);
    else {
      setMsg(`${label}ed #${b.booking_ref}.`);
      if (res.waUrl) setWaUrl(res.waUrl);
      router.refresh();
    }
  }

  async function doReschedule(b: Booking) {
    if (!resched?.date || !resched.slot) return;
    const slot = reschedSlots.find((s) => s.start === resched.slot && s.available);
    if (!slot) { setMsg("Choose an available slot."); return; }
    setBusy(b.id); setMsg(null);
    const res = await adminRescheduleBooking(b.id, resched.date, slot.start, slot.end, b.duration_minutes);
    setBusy(null);
    if (res.error) setMsg(res.error);
    else { setMsg(`Rescheduled #${b.booking_ref}.`); setResched(null); router.refresh(); }
  }

  async function savePrices(b: Booking) {
    if (!priceForm) return;
    setBusy(b.id); setMsg(null);
    const service = priceForm.service === "" ? null : parseFloat(priceForm.service);
    const travel = priceForm.travel === "" ? null : parseFloat(priceForm.travel);
    const total =
      service != null || travel != null ? (service ?? 0) + (travel ?? 0) : null;
    const res = await adminUpdateBookingDetails(b.id, {
      service_charge: service,
      travel_charge: travel,
      admin_notes: priceForm.notes || undefined,
      total_estimate: total,
    });
    setBusy(null);
    if (res.error) setMsg(res.error);
    else { setMsg("Pricing updated."); setPriceForm(null); router.refresh(); }
  }

  async function recordPayment(b: Booking) {
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) { setMsg("Enter a valid cash amount."); return; }
    setBusy(b.id); setMsg(null);
    const res = await adminRecordPayment(b.id, amount);
    setBusy(null);
    if (res.error) setMsg(res.error);
    else { setMsg(`Payment of ${formatINR(amount)} recorded for #${b.booking_ref}.`); setPayAmount(""); router.refresh(); }
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl">Bookings</h1>
          <p className="mt-1 text-sm text-greige">{filtered.length} request{filtered.length === 1 ? "" : "s"}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-greige" />
            <input
              className="input !pl-9 !py-2.5 w-full sm:w-56 text-sm"
              placeholder="Search ref, service, address…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select className="input !py-2.5 w-auto text-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value as "date" | "service")}>
            <option value="date">Sort: date</option>
            <option value="service">Sort: service</option>
          </select>
        </div>
      </div>

      {/* status filters */}
      <div className="mt-6 flex gap-2 overflow-x-auto thin-scroll pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={cn(
              "shrink-0 px-4 py-2 rounded-full text-xs font-bold tracking-wider uppercase border transition-colors",
              statusFilter === f ? "bg-charcoal text-ivory border-charcoal" : "border-line bg-white text-greige hover:border-taupe"
            )}
          >
            {f === "all" ? "All" : STATUS_LABELS[f as BookingStatus]}
          </button>
        ))}
      </div>

      {msg && (
        <div className="mt-5 flex items-center justify-between gap-3 bg-beige/70 border border-line rounded-xl px-4 py-3 text-sm">
          <span>{msg}</span>
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-taupe !py-1.5 !px-4 text-xs shrink-0">
              <MessageCircle size={14} /> Notify customer
            </a>
          )}
        </div>
      )}

      {/* list */}
      <div className="mt-6 space-y-3">
        {filtered.length === 0 && (
          <div className="card p-12 text-center text-greige text-sm">No bookings match this filter.</div>
        )}
        {filtered.map((b) => (
          <div key={b.id} className="card p-5">
            <button onClick={() => { setOpenId(openId === b.id ? null : b.id); setResched(null); setPriceForm(null); }} className="w-full text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold">#{b.booking_ref}</span>
                    <span className={cn("text-[10px] font-bold tracking-[0.15em] uppercase px-2.5 py-1 rounded-full", STATUS_STYLE[b.status])}>
                      {STATUS_LABELS[b.status]}
                    </span>
                    {b.reschedule_requested_at && ["PENDING", "CONFIRMED"].includes(b.status) && (
                      <span className="text-[10px] font-bold tracking-[0.15em] uppercase px-2.5 py-1 rounded-full bg-sky-100 text-sky-800">Reschedule requested</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold">{b.service_name}</p>
                  <p className="text-xs text-greige mt-0.5">
                    {formatDateLong(b.booking_date)} · {formatTime(b.start_time)} · {b.address_text.split(",")[0]}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold">{formatINR(b.total_estimate)}</p>
                  <p className="text-[10px] text-greige uppercase tracking-wider">est. total</p>
                </div>
              </div>
            </button>

            {openId === b.id && (
              <div className="mt-5 pt-5 border-t border-line space-y-5">
                {/* details grid */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                  <D k="Customer" v={b.user_id.slice(0, 8) + "…"} />
                  <D k="Service type" v={serviceTypes.find((t) => t.id === b.service_type_id)?.name ?? b.service_name} />
                  <D k="Duration" v={`${Math.round(b.duration_minutes / 60 * 10) / 10} hrs`} />
                  {b.people_count && <D k="People" v={String(b.people_count)} />}
                  {b.event_type && <D k="Event" v={b.event_type} />}
                  {b.preferred_style && <D k="Style" v={b.preferred_style} />}
                  <D k="Address" v={b.address_text} wide />
                  <D k="Service charges" v={formatINR(b.service_charge)} />
                  <D k="Travel charges" v={b.travel_charge != null ? formatINR(b.travel_charge) : "To be confirmed"} />
                  <D k="Total" v={formatINR(b.total_estimate)} />
                  {Object.entries(b.details ?? {}).filter(([, v]) => v).map(([k, v]) => (
                    <D key={k} k={k.replace(/([A-Z])/g, " $1")} v={String(v)} />
                  ))}
                  {b.customer_notes && <D k="Customer notes" v={b.customer_notes} wide />}
                  {b.admin_notes && <D k="Admin notes" v={b.admin_notes} wide />}
                </div>

                {/* actions */}
                <div className="flex flex-wrap gap-2">
                  {b.status === "PENDING" && (
                    <>
                      <button disabled={busy === b.id} onClick={() => setStatus(b, "CONFIRMED")} className="btn btn-primary !py-2 !px-4 text-sm">
                        {busy === b.id ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Accept
                      </button>
                      <button disabled={busy === b.id} onClick={() => setStatus(b, "REJECTED")} className="btn !py-2 !px-4 text-sm bg-red-50 text-red-700 border border-red-200 hover:bg-red-100">
                        <XCircle size={15} /> Reject
                      </button>
                    </>
                  )}
                  {b.status === "CONFIRMED" && (
                    <>
                      <button disabled={busy === b.id} onClick={() => setStatus(b, "COMPLETED")} className="btn btn-primary !py-2 !px-4 text-sm">
                        <CheckCircle2 size={15} /> Mark completed
                      </button>
                      <button disabled={busy === b.id} onClick={() => setStatus(b, "CANCELLED")} className="btn !py-2 !px-4 text-sm bg-red-50 text-red-700 border border-red-200 hover:bg-red-100">
                        <XCircle size={15} /> Cancel
                      </button>
                      <button onClick={() => { setResched({ date: "", slot: null }); setPriceForm(null); }} className="btn btn-ghost !py-2 !px-4 text-sm">
                        <CalendarDays size={15} /> Reschedule
                      </button>
                    </>
                  )}
                  {["PENDING", "CONFIRMED"].includes(b.status) && (
                    <button onClick={() => { setPriceForm({ service: b.service_charge?.toString() ?? "", travel: b.travel_charge?.toString() ?? "", notes: b.admin_notes ?? "" }); setResched(null); }} className="btn btn-ghost !py-2 !px-4 text-sm">
                      Edit pricing / notes
                    </button>
                  )}
                  {b.status === "COMPLETED" && (
                    <div className="flex items-center gap-2">
                      <input
                        className="input !py-2 !w-32 text-sm"
                        placeholder="Cash ₹"
                        inputMode="decimal"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                      />
                      <button disabled={busy === b.id} onClick={() => recordPayment(b)} className="btn btn-taupe !py-2 !px-4 text-sm">
                        Record cash payment
                      </button>
                    </div>
                  )}
                </div>

                {/* reschedule panel */}
                {resched && (
                  <div className="rounded-2xl border border-line bg-cream p-5 space-y-4">
                    <p className="text-sm font-semibold">Reschedule #{b.booking_ref}</p>
                    <div className="flex gap-2 overflow-x-auto thin-scroll">
                      {(() => {
                        const days: string[] = [];
                        const t = new Date();
                        for (let i = 0; i < 45; i++) {
                          const d = new Date(t); d.setDate(d.getDate() + i);
                          const iso = d.toISOString().slice(0, 10);
                          const cfg = availability.settings?.weekly_hours[String(d.getDay())];
                          if (cfg?.active && !availability.blockedDates.includes(iso)) days.push(iso);
                        }
                        return days.slice(0, 20).map((d) => (
                          <button key={d} onClick={() => setResched({ ...resched, date: d, slot: null })}
                            className={cn("shrink-0 px-3 py-2 rounded-lg border text-xs font-semibold", resched.date === d ? "bg-charcoal text-ivory border-charcoal" : "border-line bg-white")}>
                            {new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                          </button>
                        ));
                      })()}
                    </div>
                    {resched.date && (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {reschedSlots.filter((s) => s.available).length === 0 && <p className="text-xs text-greige">No open slots this day.</p>}
                        {reschedSlots.map((s) => (
                          <button key={s.start} disabled={!s.available}
                            onClick={() => setResched({ ...resched, slot: s.start })}
                            className={cn("py-2 rounded-lg border text-xs font-semibold", !s.available ? "opacity-30 line-through" : resched.slot === s.start ? "bg-charcoal text-ivory border-charcoal" : "border-line bg-white")}>
                            {formatTime(s.start)}
                          </button>
                        ))}
                      </div>
                    )}
                    <button disabled={!resched.slot || busy === b.id} onClick={() => doReschedule(b)} className="btn btn-primary !py-2 !px-5 text-sm">
                      {busy === b.id ? <Loader2 size={15} className="animate-spin" /> : "Confirm new slot"}
                    </button>
                  </div>
                )}

                {/* pricing panel */}
                {priceForm && (
                  <div className="rounded-2xl border border-line bg-cream p-5 space-y-4">
                    <p className="text-sm font-semibold">Pricing & notes — #{b.booking_ref}</p>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div><label className="label">Service charge ₹ (blank = TBD)</label>
                        <input className="input" inputMode="decimal" value={priceForm.service} onChange={(e) => setPriceForm({ ...priceForm, service: e.target.value })} placeholder="e.g. 2500" /></div>
                      <div><label className="label">Travel charge ₹ (blank = TBD)</label>
                        <input className="input" inputMode="decimal" value={priceForm.travel} onChange={(e) => setPriceForm({ ...priceForm, travel: e.target.value })} placeholder="e.g. 300" /></div>
                      <div><label className="label">Admin notes</label>
                        <input className="input" value={priceForm.notes} onChange={(e) => setPriceForm({ ...priceForm, notes: e.target.value })} /></div>
                    </div>
                    <div className="flex gap-3">
                      <button disabled={busy === b.id} onClick={() => savePrices(b)} className="btn btn-primary !py-2 !px-5 text-sm">
                        {busy === b.id ? <Loader2 size={15} className="animate-spin" /> : "Save"}
                      </button>
                      <button onClick={() => setPriceForm(null)} className="btn btn-ghost !py-2 !px-5 text-sm">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function D({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2 lg:col-span-3" : ""}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-greige">{k}</p>
      <p className="mt-0.5 text-sm">{v || "—"}</p>
    </div>
  );
}


