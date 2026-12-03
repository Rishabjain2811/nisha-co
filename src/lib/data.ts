import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { computeSlots } from "./availability";
import type {
  Address,
  AvailabilitySettings,
  Booking,
  ServiceCategory,
  ServiceType,
  TimeSlot,
} from "./types";

const EMPTY = { categories: [] as ServiceCategory[], types: [] as ServiceType[] };

export async function getCatalog(): Promise<{
  categories: ServiceCategory[];
  types: ServiceType[];
}> {
  try {
    const supabase = await createClient();
    const [{ data: categories }, { data: types }] = await Promise.all([
      supabase.from("service_categories").select("*").eq("active", true).order("sort_order"),
      supabase.from("service_types").select("*").eq("active", true).order("sort_order"),
    ]);
    return {
      categories: (categories ?? []) as ServiceCategory[],
      types: (types ?? []) as ServiceType[],
    };
  } catch {
    return EMPTY;
  }
}

export async function getAdminCatalog() {
  try {
    const supabase = await createClient();
    const [{ data: categories }, { data: types }] = await Promise.all([
      supabase.from("service_categories").select("*").order("sort_order"),
      supabase.from("service_types").select("*").order("sort_order"),
    ]);
    return {
      categories: (categories ?? []) as ServiceCategory[],
      types: (types ?? []) as ServiceType[],
    };
  } catch {
    return EMPTY;
  }
}

export async function getAvailabilitySettings(): Promise<AvailabilitySettings | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("availability_settings").select("*").eq("id", 1).single();
    return (data as AvailabilitySettings & { id: number; updated_at: string }) ?? null;
  } catch {
    return null;
  }
}

export async function getAvailabilityBundle() {
  try {
  const supabase = await createClient();
  const [{ data: settings }, { data: blockedDates }, { data: blockedSlots }, { data: bookings }] =
    await Promise.all([
      supabase.from("availability_settings").select("*").eq("id", 1).single(),
      supabase.from("blocked_dates").select("block_date"),
      supabase.from("blocked_slots").select("block_date, start_time, end_time"),
      supabase.from("bookings").select("booking_date, start_time, end_time, status, hold_expires_at"),
    ]);
  return {
    settings: settings as (AvailabilitySettings & { hold_duration_hours: number }) | null,
    blockedDates: (blockedDates ?? []).map((b) => b.block_date as string),
    blockedSlots: (blockedSlots ?? []) as { block_date: string; start_time: string; end_time: string }[],
    bookings: (bookings ?? []) as Pick<
      Booking,
      "booking_date" | "start_time" | "end_time" | "status" | "hold_expires_at"
    >[],
  };
  } catch {
    return { settings: null, blockedDates: [], blockedSlots: [], bookings: [] };
  }
}

export async function getSlotsForDate(date: string, durationMinutes: number): Promise<TimeSlot[]> {
  const bundle = await getAvailabilityBundle();
  if (!bundle.settings) return [];
  return computeSlots({
    date,
    durationMinutes,
    settings: bundle.settings,
    blockedDates: bundle.blockedDates,
    blockedSlots: bundle.blockedSlots,
    bookings: bundle.bookings,
  });
}

export async function getUserAddresses(userId: string): Promise<Address[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("addresses").select("*").eq("user_id", userId).order("is_default", { ascending: false });
    return (data ?? []) as Address[];
  } catch {
    return [];
  }
}

export async function getUserBookings(userId: string): Promise<Booking[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("bookings")
      .select("*")
      .eq("user_id", userId)
      .order("booking_date", { ascending: false });
    return (data ?? []) as Booking[];
  } catch {
    return [];
  }
}

export async function estimateTravelCharge(area: string | null | undefined): Promise<number | null> {
  if (!area) return null;
  try {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("availability_settings")
    .select("travel_mode, fixed_travel_charge")
    .eq("id", 1)
    .single();
  if (!settings) return null;
  if (settings.travel_mode === "FIXED") return settings.fixed_travel_charge ?? null;
  const { data: areaRow } = await supabase
    .from("area_travel_charges")
    .select("charge")
    .ilike("area_name", area.trim())
    .maybeSingle();
  if (areaRow) return areaRow.charge as number;
  return null; // TBC / MANUAL → Nisha confirms
  } catch {
    return null;
  }
}

// ---------- admin data ----------

export async function getAdminBookings(): Promise<Booking[]> {
  try {
    const admin = createAdminClient();
    await admin.rpc("expire_stale_holds");
    const { data } = await admin.from("bookings").select("*").order("booking_date", { ascending: false });
    return (data ?? []) as Booking[];
  } catch {
    return [];
  }
}

export async function getAdminStats() {
  try {
  const admin = createAdminClient();
  await admin.rpc("expire_stale_holds");
  const { data: bookings } = await admin.from("bookings").select("*");
  const all = (bookings ?? []) as Booking[];
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const sum = (rows: Booking[]) =>
    rows.reduce((s, b) => s + (b.status === "COMPLETED" ? (b.service_charge ?? 0) + (b.travel_charge ?? 0) : 0), 0);
  const paid = all.filter((b) => b.status === "COMPLETED");
  return {
    total: all.length,
    todayBookings: all.filter((b) => b.booking_date === today).length,
    upcoming: all.filter((b) => b.booking_date >= today && ["PENDING", "CONFIRMED"].includes(b.status)).length,
    pending: all.filter((b) => b.status === "PENDING").length,
    confirmed: all.filter((b) => b.status === "CONFIRMED").length,
    completed: all.filter((b) => b.status === "COMPLETED").length,
    cancelled: all.filter((b) => ["CANCELLED", "REJECTED", "EXPIRED"].includes(b.status)).length,
    todayEarnings: sum(paid.filter((b) => b.booking_date === today)),
    monthlyEarnings: sum(paid.filter((b) => b.booking_date.startsWith(month))),
  };
  } catch {
    return { total: 0, todayBookings: 0, upcoming: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0, todayEarnings: 0, monthlyEarnings: 0 };
  }
}
