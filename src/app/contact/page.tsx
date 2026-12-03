import type { Metadata } from "next";
import { MapPin, MessageCircle, Clock } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { waLink, generalWaMessage } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 md:px-8 py-16 md:py-24">
      <Reveal>
        <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Contact</p>
        <h1 className="font-display text-4xl md:text-6xl mt-3">Say hello</h1>
        <p className="mt-4 text-greige max-w-xl">
          The easiest way to reach Nisha is WhatsApp — she replies personally to every message.
        </p>
      </Reveal>

      <div className="mt-12 grid sm:grid-cols-3 gap-5">
        {[
          { icon: MessageCircle, label: "WhatsApp", value: WHATSAPP_NUMBER, href: waLink(generalWaMessage()) },
          { icon: MapPin, label: "Service Area", value: "Home visits in your city", href: null },
          { icon: Clock, label: "Availability", value: "See live slots when booking", href: "/book" },
        ].map((c, i) => {
          const inner = (
            <div className="card p-7 h-full">
              <c.icon size={22} className="text-taupe" />
              <p className="mt-4 text-[11px] font-bold tracking-[0.2em] uppercase text-greige">{c.label}</p>
              <p className="mt-1 font-semibold text-charcoal">{c.value}</p>
            </div>
          );
          return (
            <Reveal key={c.label} delay={i * 80}>
              {c.href ? (
                <a href={c.href} target="_blank" rel="noopener noreferrer" className="block hover:shadow-md transition-shadow rounded-3xl">
                  {inner}
                </a>
              ) : (
                inner
              )}
            </Reveal>
          );
        })}
      </div>

      <Reveal delay={200}>
        <div className="mt-10 card p-8 md:p-12 text-center">
          <h2 className="font-display text-2xl md:text-3xl">Ready when you are</h2>
          <p className="mt-2 text-sm text-greige">Book online for confirmed slots, or message first — either way, Nisha will take care of you.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
            <a href={waLink(generalWaMessage())} target="_blank" rel="noopener noreferrer" className="btn btn-taupe">
              WhatsApp Nisha
            </a>
            <a href="/book" className="btn btn-primary">Book an Appointment</a>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
