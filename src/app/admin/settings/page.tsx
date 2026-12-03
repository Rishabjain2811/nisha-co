import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { getAvailabilitySettings } from "@/lib/data";
import { SettingsClient } from "./SettingsClient";

export const metadata: Metadata = { title: "Travel & Settings" };

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const supabase = await createClient();
  const settings = await getAvailabilitySettings();
  const { data: areaCharges } = await supabase.from("area_travel_charges").select("*").order("area_name");

  return (
    <SettingsClient
      settings={settings}
      areaCharges={(areaCharges ?? []) as { id: string; area_name: string; charge: number }[]}
    />
  );
}
