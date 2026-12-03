import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { getAvailabilitySettings, getAvailabilityBundle } from "@/lib/data";
import { AvailabilityClient } from "./AvailabilityClient";

export const metadata: Metadata = { title: "Availability" };

export default async function AdminAvailabilityPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const supabase = await createClient();
  const settings = await getAvailabilitySettings();
  const bundle = await getAvailabilityBundle();
  const { data: blockedDates } = await supabase.from("blocked_dates").select("*").order("block_date");
  const { data: blockedSlots } = await supabase.from("blocked_slots").select("*").order("block_date").order("start_time");
  const { data: bookings } = await supabase
    .from("bookings")
    .select("booking_date, start_time, end_time, status, service_name, booking_ref")
    .gte("booking_date", new Date().toISOString().slice(0, 10))
    .in("status", ["PENDING", "CONFIRMED"])
    .order("booking_date");

  return (
    <AvailabilityClient
      settings={settings}
      blockedDates={blockedDates ?? []}
      blockedSlots={blockedSlots ?? []}
      upcomingBookings={(bookings ?? []) as { booking_date: string; start_time: string; end_time: string; status: string; service_name: string; booking_ref: string }[]}
      bundle={bundle}
    />
  );
}
