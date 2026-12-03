import { getProfile } from "@/lib/auth";
import { AdminShell } from "./AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  const isAdmin = profile?.role === "admin";
  // login page renders without shell
  if (!isAdmin) {
    return <>{children}</>;
  }
  return <AdminShell profile={profile}>{children}</AdminShell>;
}
