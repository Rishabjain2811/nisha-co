export const BRAND = "NISHA & CO.";
export const WHATSAPP_NUMBER = "+91 98844 43604";
export const WHATSAPP_E164 = "919884443604";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_E164}`;
export const CONTACT_EMAIL = "hello@nishaco.in";

export const BOOKING_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  REJECTED: "Declined",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};
