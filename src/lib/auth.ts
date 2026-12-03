import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import type { Profile } from "./types";

export async function getSessionUser() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

export async function getProfile(): Promise<Profile | null> {
  try {
    const user = await getSessionUser();
    if (!user) return null;
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, phone, email, role")
      .eq("id", user.id)
      .single();
    return (data as Profile) ?? null;
  } catch {
    return null;
  }
}

export async function requireCustomer() {
  const profile = await getProfile();
  if (!profile || profile.role !== "customer") return null;
  return profile;
}

export async function requireAdmin() {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return null;
  return profile;
}

// Verify admin via service-role client for server actions (avoids RLS recursion issues)
export async function verifyAdminAction(): Promise<Profile | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const admin = createAdminClient();
    const { data } = await admin
      .from("profiles")
      .select("id, full_name, phone, email, role")
      .eq("id", user.id)
      .single();
    if (!data || data.role !== "admin") return null;
    return data as Profile;
  } catch {
    return null;
  }
}
