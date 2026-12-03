import type { Booking } from "./types";
import { WHATSAPP_URL } from "./constants";
import { formatDate, formatINR, formatTime } from "./availability";

export function waLink(message: string): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}

export function generalWaMessage(): string {
  return `Hello NISHA & CO., I would like to know more about your services.`;
}

export function bookingWaMessage(b: Booking, customerName: string, customerPhone: string): string {
  const lines = [
    "NEW BOOKING REQUEST",
    "NISHA & CO.",
    `Booking ID: #${b.booking_ref}`,
    `Customer Name: ${customerName}`,
    `Phone Number: ${customerPhone}`,
    `Service: ${b.category_slug === "home-cooking" ? "Home Cooking" : "Makeup Services"}`,
    `Service Type: ${b.service_name}`,
    `Date: ${formatDate(b.booking_date)}`,
    `Time: ${formatTime(b.start_time)} – ${formatTime(b.end_time)}`,
    `Duration: ${Math.round(b.duration_minutes / 60 * 10) / 10} hrs`,
    `Customer Address: ${b.address_text}`,
  ];
  if (b.people_count) lines.push(`Number of People: ${b.people_count}`);
  if (b.event_type) lines.push(`Event Type: ${b.event_type}`);
  if (b.preferred_style) lines.push(`Preferred Style: ${b.preferred_style}`);
  lines.push(
    `Service Charges: ${formatINR(b.service_charge)}`,
    `Travel Charges: ${b.travel_charge != null ? formatINR(b.travel_charge) : "To be confirmed"}`,
    `Total Estimated Amount: ${b.total_estimate != null ? formatINR(b.total_estimate) : "To be confirmed"}`,
    "",
    "Additional Requirements:",
    Object.entries(b.details ?? {})
      .filter(([, v]) => v !== "" && v != null)
      .map(([k, v]) => `• ${k}: ${v}`)
      .join("\n") || "None",
    "",
    `Booking Status: ${b.status}`,
  );
  return lines.join("\n");
}

export function statusWaMessage(
  kind: "confirmed" | "rejected" | "rescheduled" | "cancelled" | "completed",
  b: Booking,
  customerName: string
): string {
  const head: Record<string, string> = {
    confirmed: "BOOKING CONFIRMED",
    rejected: "BOOKING UPDATE",
    rescheduled: "BOOKING RESCHEDULED",
    cancelled: "BOOKING CANCELLED",
    completed: "SERVICE COMPLETED — thank you!",
  };
  return [
    head[kind],
    "NISHA & CO.",
    `Hi ${customerName},`,
    `Your booking #${b.booking_ref} (${b.service_name}) on ${formatDate(b.booking_date)} at ${formatTime(b.start_time)} has been ${kind === "confirmed" ? "confirmed" : kind === "rejected" ? "declined — Nisha will reach out with alternatives" : kind}.`,
    `Status: ${b.status}`,
    "",
    "Questions? Just reply here on WhatsApp.",
    `https://wa.me/${b.booking_ref}`,
  ].join("\n");
}
