import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAdminBookings, getAdminCatalog, getAvailabilityBundle } from "@/lib/data";
import { BookingsClient } from "./BookingsClient";

export const metadata: Metadata = { title: "Bookings" };

export default async function AdminBookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const sp = await searchParams;
  const [bookings, { types }, bundle] = await Promise.all([
    getAdminBookings(),
    getAdminCatalog(),
    getAvailabilityBundle(),
  ]);

  return (
    <BookingsClient
      bookings={bookings}
      serviceTypes={types}
      initialStatus={typeof sp.status === "string" ? sp.status : "all"}
      initialOpen={typeof sp.open === "string" ? sp.open : null}
      availability={bundle}
    />
  );
}
