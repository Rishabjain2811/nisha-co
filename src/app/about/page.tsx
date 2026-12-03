import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-16 md:py-24">
      <div className="grid md:grid-cols-2 gap-12 md:gap-20 items-center">
        <Reveal>
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1200&q=80"
              alt="Nisha's makeup artistry"
              fill
              className="object-cover"
              sizes="(max-width:768px) 100vw, 50vw"
            />
          </div>
        </Reveal>
        <Reveal delay={120}>
          <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">About Nisha</p>
          <h1 className="font-display text-4xl md:text-5xl mt-3 leading-tight">The person behind NISHA & CO.</h1>
          <div className="mt-6 space-y-4 text-greige leading-relaxed">
            <p>
              Nisha is an independent service provider who brings two passions to your home — the
              craft of cooking and the art of makeup. She believes the finest services are personal
              ones: a meal cooked with attention to your family&rsquo;s tastes, a look created for your
              face, your style, your moment.
            </p>
            <p>
              What began as word-of-mouth bookings over phone calls grew into NISHA & CO. — a small,
              considered brand built on trust, warmth and quiet excellence.
            </p>
            <p>
              Every booking request is reviewed personally. Every service is delivered with the same
              belief: you deserve care that feels like it was made only for you.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
