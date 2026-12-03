import type { Metadata } from "next";
import { getProfile } from "@/lib/auth";
import { getCatalog, getUserAddresses, getAvailabilityBundle } from "@/lib/data";
import { BookingWizard } from "./BookingWizard";

export const metadata: Metadata = { title: "Book an Appointment" };

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const profile = await getProfile(); // null for guests — booking still works via WhatsApp
  const sp = await searchParams;
  const preselected = typeof sp.service === "string" ? sp.service : null;

  const isCustomer = !!profile && profile.role === "customer";

  const [{ categories, types }, addresses, bundle] = await Promise.all([
    getCatalog(),
    isCustomer ? getUserAddresses(profile.id) : Promise.resolve([]),
    getAvailabilityBundle(),
  ]);

  return (
    <BookingWizard
      categories={categories}
      types={types}
      addresses={addresses}
      settings={bundle.settings}
      blockedDates={bundle.blockedDates}
      blockedSlots={bundle.blockedSlots}
      existingBookings={bundle.bookings}
      customerName={isCustomer ? profile.full_name : ""}
      customerPhone={isCustomer ? profile.phone : ""}
      isLoggedIn={isCustomer}
      preselectedServiceId={preselected}
    />
  );
}
