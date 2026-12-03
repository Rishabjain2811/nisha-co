"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "./supabase/admin";
import { verifyAdminAction } from "./auth";
import { statusWaMessage, waLink } from "./whatsapp";
import type { Booking } from "./types";
import type { BookingStatus } from "./constants";
import type { WeeklyHours } from "./types";

async function adminOrNull() {
  return verifyAdminAction();
}

export async function adminUpdateBookingStatus(
  bookingId: string,
  status: BookingStatus,
  adminNotes?: string
): Promise<{ ok?: boolean; error?: string; waUrl?: string }> {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();

  const { data: booking } = await db.from("bookings").select("*").eq("id", bookingId).single();
  if (!booking) return { error: "Booking not found" };
  const b = booking as Booking;

  const patch: Record<string, unknown> = { status };
  if (status === "CONFIRMED") patch.confirmed_at = new Date().toISOString();
  if (["CANCELLED", "REJECTED", "EXPIRED"].includes(status)) {
    patch.cancelled_at = new Date().toISOString();
    patch.hold_expires_at = null;
  }
  if (status === "COMPLETED") patch.completed_at = new Date().toISOString();
  if (adminNotes !== undefined) patch.admin_notes = adminNotes;

  const { error } = await db.from("bookings").update(patch).eq("id", bookingId);
  if (error) return { error: error.message };

  // log notification + build WhatsApp link for Nisha to send to customer
  let waUrl: string | undefined;
  try {
    const { data: profile } = await db.from("profiles").select("full_name, phone").eq("id", b.user_id).single();
    const name = (profile as { full_name: string } | null)?.full_name || "there";
    const msg = statusWaMessage(
      status === "CONFIRMED" ? "confirmed" : status === "REJECTED" ? "rejected" : status === "COMPLETED" ? "completed" : "cancelled",
      { ...b, status },
      name
    );
    waUrl = waLink(msg);
    const customerPhone = (profile as { phone?: string } | null)?.phone;
    if (customerPhone) {
      const digits = customerPhone.replace(/\D/g, "");
      const intl = digits.length === 10 ? `91${digits}` : digits;
      waUrl = `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
    }
    await db.from("booking_notifications").insert({
      booking_id: bookingId,
      message: msg,
    });
  } catch {
    // notification logging is best-effort
  }

  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/dashboard");
  return { ok: true, waUrl };
}

export async function adminRescheduleBooking(
  bookingId: string,
  date: string,
  startTime: string,
  endTime: string,
  durationMinutes: number
) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  // check overlap excluding this booking
  const { data: conflicts } = await db
    .from("bookings")
    .select("id")
    .eq("booking_date", date)
    .in("status", ["CONFIRMED", "COMPLETED", "PENDING"])
    .neq("id", bookingId)
    .lt("start_time", endTime)
    .gt("end_time", startTime);
  const livePending = (conflicts ?? []).length;
  // refine: pending holds may be expired — do a fuller check
  if (livePending > 0) {
    const { data: all } = await db
      .from("bookings")
      .select("id, status, hold_expires_at")
      .eq("booking_date", date)
      .in("status", ["CONFIRMED", "COMPLETED", "PENDING"])
      .neq("id", bookingId)
      .lt("start_time", endTime)
      .gt("end_time", startTime);
    const now = new Date();
    const real = (all ?? []).filter(
      (b) => b.status !== "PENDING" || (b.hold_expires_at && new Date(b.hold_expires_at) > now)
    );
    if (real.length > 0) return { error: "New time conflicts with an existing booking." };
  }
  const { error } = await db
    .from("bookings")
    .update({ booking_date: date, start_time: startTime, end_time: endTime, duration_minutes: durationMinutes })
    .eq("id", bookingId);
  if (error) return { error: error.message };
  revalidatePath("/admin/bookings");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function adminUpdateBookingDetails(
  bookingId: string,
  fields: { service_charge?: number | null; travel_charge?: number | null; admin_notes?: string; total_estimate?: number | null }
) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const patch: Record<string, unknown> = {};
  if (fields.service_charge !== undefined) patch.service_charge = fields.service_charge;
  if (fields.travel_charge !== undefined) patch.travel_charge = fields.travel_charge;
  if (fields.admin_notes !== undefined) patch.admin_notes = fields.admin_notes;
  if (fields.total_estimate !== undefined) patch.total_estimate = fields.total_estimate;
  const { error } = await db.from("bookings").update(patch).eq("id", bookingId);
  if (error) return { error: error.message };
  revalidatePath("/admin/bookings");
  revalidatePath("/dashboard");
  return { ok: true };
}

// ---------- AVAILABILITY ----------

export async function adminSetWeeklyHours(hours: WeeklyHours) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = await db.from("availability_settings").update({ weekly_hours: hours }).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/admin/availability");
  return { ok: true };
}

export async function adminSetSlotSettings(slotInterval: number, holdHours: number) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = await db
    .from("availability_settings")
    .update({ slot_interval_minutes: slotInterval, hold_duration_hours: holdHours })
    .eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/admin/availability");
  return { ok: true };
}

export async function adminBlockDate(date: string, reason?: string, unblock = false) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = unblock
    ? await db.from("blocked_dates").delete().eq("block_date", date)
    : await db.from("blocked_dates").upsert({ block_date: date, reason: reason ?? null }, { onConflict: "block_date" });
  if (error) return { error: error.message };
  revalidatePath("/admin/availability");
  return { ok: true };
}

export async function adminBlockSlot(date: string, start: string, end: string, reason?: string, unblock = false) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = unblock
    ? await db.from("blocked_slots").delete().eq("block_date", date).eq("start_time", start)
    : await db.from("blocked_slots").insert({ block_date: date, start_time: start, end_time: end, reason: reason ?? null });
  if (error) return { error: error.message };
  revalidatePath("/admin/availability");
  return { ok: true };
}

// ---------- SERVICES ----------

export async function adminSaveServiceType(input: {
  id?: string;
  category_id: string;
  name: string;
  description?: string;
  price?: number | null;
  duration_minutes: number;
  fields?: { key: string; label: string; type?: string; required?: boolean }[];
  active?: boolean;
  sort_order?: number;
}) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const payload = {
    category_id: input.category_id,
    name: input.name,
    description: input.description ?? null,
    price: input.price ?? null,
    duration_minutes: input.duration_minutes,
    fields: input.fields ?? [],
    active: input.active ?? true,
    sort_order: input.sort_order ?? 0,
  };
  const { error } = input.id
    ? await db.from("service_types").update(payload).eq("id", input.id)
    : await db.from("service_types").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/services");
  revalidatePath("/services");
  revalidatePath("/");
  return { ok: true };
}

export async function adminDeleteServiceType(id: string) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = await db.from("service_types").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/services");
  return { ok: true };
}

export async function adminSaveCategory(input: {
  id?: string;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  image_url?: string;
  active?: boolean;
  sort_order?: number;
}) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const payload = {
    slug: input.slug,
    name: input.name,
    tagline: input.tagline ?? null,
    description: input.description ?? null,
    image_url: input.image_url ?? null,
    active: input.active ?? true,
    sort_order: input.sort_order ?? 0,
  };
  const { error } = input.id
    ? await db.from("service_categories").update(payload).eq("id", input.id)
    : await db.from("service_categories").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/services");
  revalidatePath("/");
  return { ok: true };
}

// ---------- TRAVEL & SETTINGS ----------

export async function adminSetTravelSettings(input: {
  travel_mode: "FIXED" | "AREA" | "MANUAL" | "TBC";
  fixed_travel_charge?: number | null;
}) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = await db
    .from("availability_settings")
    .update({ travel_mode: input.travel_mode, fixed_travel_charge: input.fixed_travel_charge ?? null })
    .eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function adminSaveAreaCharge(area_name: string, charge: number, id?: string) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = id
    ? await db.from("area_travel_charges").update({ area_name, charge }).eq("id", id)
    : await db.from("area_travel_charges").upsert({ area_name, charge }, { onConflict: "area_name" });
  if (error) return { error: error.message };
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function adminDeleteAreaCharge(id: string) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { error } = await db.from("area_travel_charges").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/settings");
  return { ok: true };
}

// ---------- PAYMENTS (cash) ----------

export async function adminRecordPayment(bookingId: string, amount: number) {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized" };
  const db = createAdminClient();
  const { data: existing } = await db.from("payments").select("id").eq("booking_id", bookingId).maybeSingle();
  const payload = {
    booking_id: bookingId,
    amount,
    method: "cash",
    status: "received",
    received_at: new Date().toISOString(),
    recorded_by: admin.id,
  };
  const { error } = existing
    ? await db.from("payments").update(payload).eq("id", (existing as { id: string }).id)
    : await db.from("payments").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/payments");
  revalidatePath("/admin/bookings");
  return { ok: true };
}

export async function adminListPayments() {
  const admin = await adminOrNull();
  if (!admin) return { error: "Unauthorized", payments: [] };
  const db = createAdminClient();
  const { data } = await db
    .from("payments")
    .select("*, bookings(booking_ref, service_name, booking_date, status, user_id)")
    .order("created_at", { ascending: false });
  return { payments: data ?? [] };
}
