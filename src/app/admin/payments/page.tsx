import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { PaymentsClient } from "./PaymentsClient";

export const metadata: Metadata = { title: "Payments" };

export default async function AdminPaymentsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const db = createAdminClient();
  const [{ data: payments }, { data: bookings }] = await Promise.all([
    db.from("payments").select("*, bookings(booking_ref, service_name, booking_date, user_id)").order("created_at", { ascending: false }),
    db.from("bookings").select("id, booking_ref, service_name, booking_date, status, total_estimate").eq("status", "COMPLETED").order("booking_date", { ascending: false }),
  ]);

  return (
    <PaymentsClient
      payments={(payments ?? []) as never[]}
      completedBookings={(bookings ?? []) as never[]}
    />
  );
}
