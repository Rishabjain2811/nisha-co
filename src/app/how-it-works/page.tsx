import type { Metadata } from "next";
import { CalendarCheck, MapPin, MessageCircle, Wallet } from "lucide-react";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "How It Works" };

const STEPS = [
  { icon: CalendarCheck, title: "Pick a service & slot", text: "Browse services, choose your date and time from real availability." },
  { icon: MessageCircle, title: "Submit your request", text: "Add details, address and requirements. Your request goes to Nisha as PENDING." },
  { icon: MapPin, title: "Nisha confirms", text: "Every request is reviewed personally. You'll see CONFIRMED in your dashboard." },
  { icon: Wallet, title: "Service at home · cash after", text: "Nisha arrives at your doorstep. Payment is cash, after the service." },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 md:px-8 py-16 md:py-24">
      <Reveal>
        <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">How It Works</p>
        <h1 className="font-display text-4xl md:text-6xl mt-3">Booking, beautifully simple</h1>
        <p className="mt-4 text-greige max-w-xl">
          No calls, no waiting on hold. A calm, organised way to book Nisha — from first request to final smile.
        </p>
      </Reveal>

      <div className="mt-14 space-y-0">
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 80}>
            <div className="flex gap-6 md:gap-10 py-8 border-t border-line">
              <div className="shrink-0 w-12 h-12 rounded-full bg-beige flex items-center justify-center text-taupe">
                <s.icon size={20} />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-[0.25em] uppercase text-taupe">Step {i + 1}</span>
                <h2 className="font-display text-2xl mt-1">{s.title}</h2>
                <p className="mt-2 text-greige leading-relaxed max-w-lg">{s.text}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
