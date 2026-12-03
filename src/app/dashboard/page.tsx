import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { getUserAddresses, getUserBookings } from "@/lib/data";
import { DashboardClient } from "./DashboardClient";

export const metadata: Metadata = { title: "My Account" };

export default async function DashboardPage() {
  const profile = await getProfile();
  if (!profile || profile.role !== "customer") redirect("/auth/login?next=/dashboard");

  const [bookings, addresses] = await Promise.all([
    getUserBookings(profile.id),
    getUserAddresses(profile.id),
  ]);

  return (
    <DashboardClient
      profile={profile}
      bookings={bookings}
      addresses={addresses}
    />
  );
}
