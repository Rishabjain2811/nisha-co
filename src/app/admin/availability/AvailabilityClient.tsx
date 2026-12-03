"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { adminBlockDate, adminBlockSlot, adminSetSlotSettings, adminSetWeeklyHours } from "@/lib/admin-actions";
import { formatDateLong, formatTime, cn } from "@/lib/utils";
import type { AvailabilitySettings, WeeklyHours } from "@/lib/types";

const DAYS = [
  { key: "1", label: "Monday" },
  { key: "2", label: "Tuesday" },
  { key: "3", label: "Wednesday" },
  { key: "4", label: "Thursday" },
  { key: "5", label: "Friday" },
  { key: "6", label: "Saturday" },
  { key: "0", label: "Sunday" },
];

interface Props {
  settings: AvailabilitySettings | null;
  blockedDates: { id: string; block_date: string; reason: string | null }[];
  blockedSlots: { id: string; block_date: string; start_time: string; end_time: string; reason: string | null }[];
  upcomingBookings: { booking_date: string; start_time: string; end_time: string; status: string; service_name: string; booking_ref: string }[];
  bundle: { bookings: unknown[] };
}

export function AvailabilityClient({ settings, blockedDates, blockedSlots, upcomingBookings }: Props) {
  const router = useRouter();
  const [hours, setHours] = useState<WeeklyHours>(settings?.weekly_hours ?? {});
  const [slotInterval, setSlotInterval] = useState(settings?.slot_interval_minutes ?? 60);
  const [holdHours, setHoldHours] = useState(settings?.hold_duration_hours ?? 24);
  const [blockDate, setBlockDate] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [slotForm, setSlotForm] = useState({ date: "", start: "10:00", end: "12:00", reason: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(fn: () => Promise<{ error?: string }>, ok: string) {
    setBusy(true); setMsg(null);
    const res = await fn();
    setBusy(false);
    setMsg(res.error ?? ok);
    if (!res.error) router.refresh();
  }

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl">Availability</h1>
      <p className="mt-1 text-sm text-greige">Working hours, blocked days and slots, and upcoming bookings.</p>
      {msg && <p className="mt-4 text-sm bg-beige/70 border border-line rounded-xl px-4 py-3">{msg}</p>}

      {/* weekly hours */}
      <section className="card mt-8 p-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="font-display text-xl">Weekly working hours</h2>
          <button
            disabled={busy}
            onClick={() => save(() => adminSetWeeklyHours(hours), "Working hours saved.")}
            className="btn btn-primary !py-2 !px-5 text-sm"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : "Save hours"}
          </button>
        </div>
        <div className="mt-5 space-y-3">
          {DAYS.map((d) => {
            const cfg = hours[d.key] ?? { active: false, start: "09:00", end: "18:00" };
            return (
              <div key={d.key} className="flex items-center gap-4 flex-wrap">
                <label className="flex items-center gap-2 w-32 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg.active}
                    onChange={(e) => setHours({ ...hours, [d.key]: { ...cfg, active: e.target.checked } })}
                    className="w-4 h-4 accent-charcoal"
                  />
                  <span className="text-sm font-semibold">{d.label}</span>
                </label>
                {cfg.active ? (
                  <div className="flex items-center gap-2 text-sm">
                    <input type="time" className="input !w-auto !py-1.5" value={cfg.start}
                      onChange={(e) => setHours({ ...hours, [d.key]: { ...cfg, start: e.target.value } })} />
                    <span className="text-greige">to</span>
                    <input type="time" className="input !w-auto !py-1.5" value={cfg.end}
                      onChange={(e) => setHours({ ...hours, [d.key]: { ...cfg, end: e.target.value } })} />
                  </div>
                ) : (
                  <span className="text-xs text-greige">Off</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* slot settings */}
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl">Booking rules</h2>
        <div className="mt-4 grid sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="label">Slot interval (mins)</label>
            <select className="input" value={slotInterval} onChange={(e) => setSlotInterval(parseInt(e.target.value))}>
              {[30, 60, 90, 120].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Pending hold (hours)</label>
            <input className="input" type="number" min={1} max={168} value={holdHours} onChange={(e) => setHoldHours(parseInt(e.target.value) || 24)} />
          </div>
          <button
            disabled={busy}
            onClick={() => save(() => adminSetSlotSettings(slotInterval, holdHours), "Booking rules saved.")}
            className="btn btn-primary !py-2.5"
          >
            Save
          </button>
        </div>
      </section>

      {/* block a date */}
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl">Block a full day</h2>
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <input type="date" className="input sm:w-48" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} />
          <input className="input flex-1" placeholder="Reason (optional — e.g. Holiday)" value={blockReason} onChange={(e) => setBlockReason(e.target.value)} />
          <button
            disabled={!blockDate || busy}
            onClick={() => save(() => adminBlockDate(blockDate, blockReason || undefined), "Date blocked.").then(() => { setBlockDate(""); setBlockReason(""); })}
            className="btn btn-primary !py-2.5"
          >
            Block date
          </button>
        </div>
        {blockedDates.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {blockedDates.map((d) => (
              <span key={d.id} className="inline-flex items-center gap-2 bg-beige text-charcoal text-xs font-semibold px-3 py-1.5 rounded-full">
                {formatDateLong(d.block_date)}{d.reason ? ` · ${d.reason}` : ""}
                <button onClick={() => save(() => adminBlockDate(d.block_date, undefined, true), "Unblocked.")} className="text-greige hover:text-red-600"><Trash2 size={13} /></button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* block a slot */}
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl">Block specific time slots</h2>
        <div className="mt-4 grid sm:grid-cols-4 gap-3">
          <input type="date" className="input" value={slotForm.date} onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })} />
          <input type="time" className="input" value={slotForm.start} onChange={(e) => setSlotForm({ ...slotForm, start: e.target.value })} />
          <input type="time" className="input" value={slotForm.end} onChange={(e) => setSlotForm({ ...slotForm, end: e.target.value })} />
          <input className="input" placeholder="Reason" value={slotForm.reason} onChange={(e) => setSlotForm({ ...slotForm, reason: e.target.value })} />
        </div>
        <button
          disabled={!slotForm.date || !slotForm.start || !slotForm.end || busy}
          onClick={() => save(() => adminBlockSlot(slotForm.date, slotForm.start, slotForm.end, slotForm.reason || undefined), "Slot blocked.")}
          className="btn btn-primary !py-2.5 mt-4"
        >
          <Plus size={15} /> Block slot
        </button>
        {blockedSlots.length > 0 && (
          <div className="mt-4 space-y-1.5">
            {blockedSlots.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-sm bg-beige/60 rounded-lg px-3 py-2">
                <span>{formatDateLong(s.block_date)} · {formatTime(s.start_time)} – {formatTime(s.end_time)}{s.reason ? ` · ${s.reason}` : ""}</span>
                <button onClick={() => save(() => adminBlockSlot(s.block_date, s.start_time, s.end_time, undefined, true), "Slot unblocked.")} className="text-greige hover:text-red-600"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* upcoming bookings calendar-ish list */}
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl">Upcoming confirmed & pending</h2>
        <div className="mt-4 space-y-2">
          {upcomingBookings.length === 0 && <p className="text-sm text-greige py-3 text-center">Nothing scheduled.</p>}
          {upcomingBookings.map((b, i) => (
            <div key={i} className="flex items-center justify-between text-sm bg-cream border border-line rounded-lg px-4 py-2.5">
              <span><span className="font-semibold">{formatDateLong(b.booking_date)}</span> · {formatTime(b.start_time)} · {b.service_name}</span>
              <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full", b.status === "CONFIRMED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>{b.status}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
