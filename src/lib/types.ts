import type { BookingStatus } from "./constants";

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  role: "customer" | "admin";
}

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  active: boolean;
}

export interface ServiceType {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number | null;
  duration_minutes: number;
  fields: { key: string; label: string; type?: string; required?: boolean }[];
  active: boolean;
  sort_order: number;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  house_no: string | null;
  street: string | null;
  area: string | null;
  city: string | null;
  pincode: string | null;
  landmark: string | null;
  maps_url: string | null;
  is_default: boolean;
}

export interface Booking {
  id: string;
  booking_ref: string;
  user_id: string;
  service_type_id: string | null;
  category_slug: string;
  service_name: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  people_count: number | null;
  event_type: string | null;
  preferred_style: string | null;
  details: Record<string, unknown>;
  address_text: string;
  address_id: string | null;
  service_charge: number | null;
  travel_charge: number | null;
  total_estimate: number | null;
  status: BookingStatus;
  admin_notes: string | null;
  customer_notes: string | null;
  hold_expires_at: string | null;
  reschedule_requested_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeeklyDay {
  active: boolean;
  start: string; // "HH:MM"
  end: string;
}
export type WeeklyHours = Record<string, WeeklyDay>; // keys "0".."6" (Sun..Sat)

export interface AvailabilitySettings {
  weekly_hours: WeeklyHours;
  slot_interval_minutes: number;
  hold_duration_hours: number;
  travel_mode: "FIXED" | "AREA" | "MANUAL" | "TBC";
  fixed_travel_charge: number | null;
}

export interface BlockedSlot {
  block_date: string;
  start_time: string;
  end_time: string;
}

export interface TimeSlot {
  start: string; // "HH:MM"
  end: string;
  available: boolean;
  reason?: string;
}
