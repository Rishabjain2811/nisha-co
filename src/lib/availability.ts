import type { AvailabilitySettings, Booking, BlockedSlot, TimeSlot, WeeklyHours } from "./types";

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHHMM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Compute bookable slots for a date.
 * Considers: weekly working hours, blocked dates, blocked slots,
 * confirmed/completed bookings, and unexpired PENDING holds.
 */
export function computeSlots(args: {
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  settings: AvailabilitySettings;
  blockedDates: string[];
  blockedSlots: BlockedSlot[];
  bookings: Pick<Booking, "booking_date" | "start_time" | "end_time" | "status" | "hold_expires_at">[];
  now?: Date;
}): TimeSlot[] {
  const { date, durationMinutes, settings } = args;
  const now = args.now ?? new Date();
  const day = new Date(`${date}T00:00:00`).getDay(); // 0=Sun

  const weekly: WeeklyHours = settings.weekly_hours ?? {};
  const dayCfg = weekly[String(day)];
  if (!dayCfg || !dayCfg.active) return [];

  // don't offer past dates
  const todayStr = now.toISOString().slice(0, 10);
  // compare in local-safe way: if date < today, no slots
  if (date < todayStr) return [];

  const open = toMin(dayCfg.start);
  const close = toMin(dayCfg.end);
  const interval = settings.slot_interval_minutes || 60;

  const dayBlocked = args.blockedDates.includes(date);
  const dayBlockedSlots = args.blockedSlots.filter((s) => s.block_date === date);

  const booked: { s: number; e: number }[] = [];
  for (const b of args.bookings) {
    if (b.booking_date !== date) continue;
    const active =
      b.status === "CONFIRMED" ||
      b.status === "COMPLETED" ||
      (b.status === "PENDING" && b.hold_expires_at && new Date(b.hold_expires_at) > now);
    if (!active) continue;
    booked.push({ s: toMin(b.start_time.slice(0, 5)), e: toMin(b.end_time.slice(0, 5)) });
  }
  for (const bs of dayBlockedSlots) {
    booked.push({ s: toMin(bs.start_time.slice(0, 5)), e: toMin(bs.end_time.slice(0, 5)) });
  }

  const slots: TimeSlot[] = [];
  for (let start = open; start + durationMinutes <= close; start += interval) {
    const end = start + durationMinutes;
    let reason: string | undefined;
    if (dayBlocked) reason = "Day blocked";
    else {
      const hit = booked.find((b) => overlaps(start, end, b.s, b.e));
      if (hit) reason = "Booked";
      // same-day past time check
      else if (date === todayStr) {
        const slotDate = new Date(`${date}T${toHHMM(start)}:00`);
        if (slotDate.getTime() <= now.getTime() + 60 * 60 * 1000) reason = "Past";
      }
    }
    slots.push({ start: toHHMM(start), end: toHHMM(end), available: !reason, reason });
  }
  return slots;
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "To be confirmed";
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(t: string): string {
  const [h, m] = t.slice(0, 5).split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ampm}`;
}
