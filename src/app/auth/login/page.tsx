import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "./AuthForm";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Email & Password Login" };

export default function AuthPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="flex justify-center"><Logo /></div>
          <p className="mt-3 text-sm text-greige">Sign in or create an account to manage your bookings</p>
        </div>
        <Suspense>
          <AuthForm />
        </Suspense>
      </div>
    </div>
  );
}
