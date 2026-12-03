"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { getProfile } from "./auth";
import { estimateTravelCharge } from "./data";
import type { Address, Booking, ServiceType } from "./types";

// ---------- AUTH ----------

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function completeProfile(input: { full_name: string; phone: string }) {
  const profile = await getProfile();
  if (!profile) return { error: "Not signed in" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: input.full_name, phone: input.phone })
    .eq("id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- BOOKING ----------

export interface BookingInput {
  serviceTypeId: string;
  date: string;
  startTime: string;
  endTime: string;
  peopleCount?: number;
  eventType?: string;
  preferredStyle?: string;
  details: Record<string, string>;
  addressId?: string;
  newAddress?: Omit<Address, "id" | "user_id" | "is_default">;
  customerNotes?: string;
}

export async function createBooking(input: BookingInput): Promise<{ booking?: Booking; error?: string }> {
  const profile = await getProfile();
  if (!profile || profile.role !== "customer") return { error: "Please sign in to book." };

  const supabase = await createClient();

  // resolve service type
  const { data: st } = await supabase.from("service_types").select("*").eq("id", input.serviceTypeId).single();
  if (!st) return { error: "Service not found." };
  const service = st as ServiceType;
  const { data: cat } = await supabase.from("service_categories").select("slug").eq("id", service.category_id).single();

  // resolve address
  let addressText = "";
  let addressId: string | null = null;
  if (input.addressId) {
    const { data: addr } = await supabase.from("addresses").select("*").eq("id", input.addressId).eq("user_id", profile.id).single();
    if (!addr) return { error: "Address not found." };
    addressText = formatAddress(addr as Address);
    addressId = addr.id;
  } else if (input.newAddress) {
    const { data: addr, error } = await supabase
      .from("addresses")
      .insert({ ...input.newAddress, user_id: profile.id })
      .select()
      .single();
    if (error) return { error: error.message };
    addressText = formatAddress(addr as Address);
    addressId = addr.id;
  }
  if (!addressText) return { error: "Please provide your address." };

  // pricing: service price may be null → TBD by Nisha
  const serviceCharge = service.price;
  const travelCharge = await estimateTravelCharge(input.newAddress?.area ?? null);
  const total =
    serviceCharge != null || travelCharge != null
      ? (serviceCharge ?? 0) + (travelCharge ?? 0)
      : null;

  const admin = createAdminClient();
  const { data: settings } = await admin.from("availability_settings").select("hold_duration_hours").eq("id", 1).single();

  const { data, error } = await supabase.rpc("create_booking", {
    p_user_id: profile.id,
    p_service_type_id: service.id,
    p_category_slug: (cat as { slug: string } | null)?.slug ?? "",
    p_service_name: service.name,
    p_booking_date: input.date,
    p_start_time: input.startTime,
    p_end_time: input.endTime,
    p_duration_minutes: service.duration_minutes,
    p_people_count: input.peopleCount ?? null,
    p_event_type: input.eventType ?? null,
    p_preferred_style: input.preferredStyle ?? null,
    p_details: input.details ?? {},
    p_address_text: addressText,
    p_address_id: addressId,
    p_service_charge: serviceCharge,
    p_travel_charge: travelCharge,
    p_total_estimate: total,
    p_customer_notes: input.customerNotes ?? null,
    p_hold_hours: settings?.hold_duration_hours ?? 24,
  });

  if (error) {
    if (error.message.includes("SLOT_UNAVAILABLE"))
      return { error: "That time slot is no longer available. Please choose another." };
    return { error: error.message };
  }
  revalidatePath("/dashboard");
  return { booking: data as Booking };
}

export async function requestCancellation(bookingId: string, reason?: string) {
  const profile = await getProfile();
  if (!profile) return { error: "Not signed in" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ customer_notes: reason ? `Cancellation requested: ${reason}` : "Cancellation requested" })
    .eq("id", bookingId)
    .eq("user_id", profile.id)
    .in("status", ["PENDING", "CONFIRMED"]);
  // actual cancellation must be approved by admin; flag via note
  if (error) return { error: error.message };
  return { ok: true, note: "Cancellation request sent to Nisha for approval." };
}

export async function requestReschedule(bookingId: string, preferredDate: string, preferredTime: string) {
  const profile = await getProfile();
  if (!profile) return { error: "Not signed in" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      reschedule_requested_at: new Date().toISOString(),
      customer_notes: `Reschedule requested: ${preferredDate} ${preferredTime}`,
    })
    .eq("id", bookingId)
    .eq("user_id", profile.id)
    .in("status", ["PENDING", "CONFIRMED"]);
  if (error) return { error: error.message };
  return { ok: true };
}

export async function getTravelEstimate(area: string | null | undefined) {
  return estimateTravelCharge(area);
}

// ---------- ADDRESSES ----------

export async function saveAddress(input: Partial<Address> & { id?: string }) {
  const profile = await getProfile();
  if (!profile) return { error: "Not signed in" };
  const supabase = await createClient();
  if (input.is_default) {
    await supabase.from("addresses").update({ is_default: false }).eq("user_id", profile.id);
  }
  const payload = { ...input, user_id: profile.id };
  delete (payload as Record<string, unknown>).id;
  const { error } = input.id
    ? await supabase.from("addresses").update(payload).eq("id", input.id).eq("user_id", profile.id)
    : await supabase.from("addresses").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteAddress(id: string) {
  const profile = await getProfile();
  if (!profile) return { error: "Not signed in" };
  const supabase = await createClient();
  const { error } = await supabase.from("addresses").delete().eq("id", id).eq("user_id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  return { ok: true };
}

function formatAddress(a: Address): string {
  return [
    a.house_no,
    a.street,
    a.area,
    a.city,
    a.pincode ? `PIN ${a.pincode}` : null,
    a.landmark ? `Landmark: ${a.landmark}` : null,
  ]
    .filter(Boolean)
    .join(", ");
}
