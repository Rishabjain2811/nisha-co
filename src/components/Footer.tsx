import Link from "next/link";
import { Logo } from "./Logo";
import { WHATSAPP_URL, WHATSAPP_NUMBER } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="bg-charcoal text-ivory">
      <div className="mx-auto max-w-7xl px-5 md:px-8 py-16 md:py-20">
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-10 md:gap-12">
          <div>
            <Logo light />
            <p className="mt-5 text-sm text-ivory/60 max-w-sm leading-relaxed">
              Thoughtful home cooking and beautiful makeup experiences — crafted by Nisha and delivered
              right to your doorstep.
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-sand hover:text-ivory transition-colors"
            >
              WhatsApp: {WHATSAPP_NUMBER}
            </a>
          </div>

          <div>
            <h4 className="text-[11px] font-bold tracking-[0.2em] uppercase text-ivory/40 mb-5">Explore</h4>
            <ul className="space-y-3 text-sm text-ivory/70">
              <li><Link href="/services" className="hover:text-ivory transition-colors">Services</Link></li>
              <li><Link href="/#how-it-works" className="hover:text-ivory transition-colors">How It Works</Link></li>
              <li><Link href="/#about" className="hover:text-ivory transition-colors">About Nisha</Link></li>
              <li><Link href="/#faq" className="hover:text-ivory transition-colors">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-ivory transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-bold tracking-[0.2em] uppercase text-ivory/40 mb-5">Account</h4>
            <ul className="space-y-3 text-sm text-ivory/70">
              <li><Link href="/auth/login" className="hover:text-ivory transition-colors">Login</Link></li>
              <li><Link href="/book" className="hover:text-ivory transition-colors">Book an Appointment</Link></li>
              <li><Link href="/dashboard" className="hover:text-ivory transition-colors">My Bookings</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t-2 border-ivory/20 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-ivory/40 tracking-wide">© 2026 NISHA & CO. All rights reserved.</p>
          <p className="text-xs text-ivory/40 tracking-wide">Cash after service · Home visits across your city</p>
        </div>
      </div>
    </footer>
  );
}
