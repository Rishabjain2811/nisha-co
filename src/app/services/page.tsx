import Link from "next/link";
import { ArrowRight, Clock, ChefHat, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/data";
import { formatINR } from "@/lib/utils";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesPage() {
  const { categories, types } = await getCatalog();

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-16 md:py-24">
      <Reveal>
        <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Services</p>
        <h1 className="font-display text-4xl md:text-6xl mt-3">What Nisha offers</h1>
        <p className="mt-4 text-greige max-w-2xl">
          Every service is delivered at your home, tailored to your needs, and confirmed personally by Nisha.
          Prices are set by Nisha — where pricing is &ldquo;on request&rdquo;, she&rsquo;ll confirm the exact amount when reviewing your booking.
        </p>
      </Reveal>

      <div className="mt-14 space-y-20">
        {categories.map((cat) => {
          const catTypes = types.filter((t) => t.category_id === cat.id);
          const Icon = cat.slug === "home-cooking" ? ChefHat : Sparkles;
          return (
            <section key={cat.id} id={cat.slug} className="scroll-mt-24">
              <Reveal>
                <div className="flex items-center gap-3 text-taupe mb-3">
                  <Icon size={20} />
                  <span className="text-[11px] font-bold tracking-[0.25em] uppercase">{cat.name}</span>
                </div>
                <h2 className="font-display text-3xl md:text-4xl">{cat.tagline}</h2>
                {cat.description && <p className="mt-3 text-greige max-w-2xl">{cat.description}</p>}
              </Reveal>

              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {catTypes.map((t, i) => (
                  <Reveal key={t.id} delay={i * 70}>
                    <Link
                      href={`/book?service=${t.id}`}
                      className="card group block p-7 h-full flex flex-col hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-taupe transition-shadow"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl">{t.name}</h3>
                        <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-taupe bg-beige px-2.5 py-1 rounded-full whitespace-nowrap">
                          {t.price != null ? formatINR(t.price) : "On request"}
                        </span>
                      </div>
                      {t.description && <p className="mt-2 text-sm text-greige leading-relaxed flex-1">{t.description}</p>}
                      <div className="mt-5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs text-greige">
                          <Clock size={13} /> ~{Math.round(t.duration_minutes / 60 * 10) / 10} hrs
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal link-line">
                          Book <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <Reveal>
        <div className="mt-16 md:mt-20 card p-6 sm:p-8 md:p-10 text-center !bg-charcoal !border-white/15 shadow-[0_24px_70px_-35px_rgba(36,35,33,0.65)]">
          <h2 className="font-display text-2xl md:text-3xl text-ivory">Not sure what you need?</h2>
          <p className="mt-2 text-sm leading-relaxed text-ivory/85">Tell Nisha about your occasion on WhatsApp and she&rsquo;ll help you choose.</p>
          <a
            href="https://wa.me/919884443604?text=Hello%20NISHA%20%26%20CO.%2C%20I%27d%20like%20help%20choosing%20a%20service."
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-taupe mt-6 min-h-12 w-full sm:w-auto"
          >
            Ask on WhatsApp
          </a>
        </div>
      </Reveal>
    </div>
  );
}
