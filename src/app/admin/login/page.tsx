import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoginForm } from "./AdminLoginForm";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Admin Login" };

export default function AdminLoginPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-5 py-16 bg-beige/40">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="flex justify-center"><Logo /></div>
          <p className="mt-3 text-xs font-bold tracking-[0.25em] uppercase text-taupe">Admin Access</p>
        </div>
        <Suspense>
          <AdminLoginForm />
        </Suspense>
      </div>
    </div>
  );
}
