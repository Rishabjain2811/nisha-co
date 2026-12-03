import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAdminCatalog } from "@/lib/data";
import { ServicesClient } from "./ServicesClient";

export const metadata: Metadata = { title: "Services" };

export default async function AdminServicesPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const { categories, types } = await getAdminCatalog();
  return <ServicesClient categories={categories} types={types} />;
}
