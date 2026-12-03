import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChefHat, Sparkles, MapPin, MessageCircle, Star } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { getCatalog } from "@/lib/data";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { waLink, generalWaMessage } from "@/lib/whatsapp";

const IMG = {
  cooking: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1400&q=80",
  makeup: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=1400&q=80",
  about: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1200&q=80",
};

const STEPS = [
  {
    n: "01",
    title: "Choose your service",
    text: "Pick home cooking or makeup, then tell us exactly what you have in mind.",
  },
  {
    n: "02",
    title: "Pick a date & time",
    text: "See real-time availability and choose a slot that works for you.",
  },
  {
    n: "03",
    title: "Nisha confirms",
    text: "Every request is reviewed personally. Once confirmed, you're all set.",
  },
  {
    n: "04",
    title: "Relax at home",
    text: "Nisha arrives at your doorstep. Pay cash after the service — simple.",
  },
];

const WHY = [
  { title: "Made for your home", text: "No salons, no commute. Everything happens where you're most comfortable." },
  { title: "Personal attention", text: "Every meal and every look is customised to you — never one-size-fits-all." },
  { title: "Transparent & honest", text: "Clear pricing, cash after service, and a real human on WhatsApp whenever you need." },
  { title: "Trusted & verified", text: "Bookings are confirmed personally by Nisha before anything is finalised." },
];

const TESTIMONIALS = [
  { name: "Sample review", quote: "The home cooking was wonderful — restaurant quality, without leaving my kitchen.", place: "Home Cooking" },
  { name: "Sample review", quote: "My bridal makeup was absolutely stunning. Calm, professional and so personal.", place: "Bridal Makeup" },
  { name: "Sample review", quote: "Booking online was effortless and Nisha confirmed within the hour.", place: "Overall experience" },
];

const FAQS = [
  {
    q: "How do I book a service?",
    a: "Choose a service, pick your preferred date and time, share your address and requirements, and submit. Nisha reviews every request and confirms it personally — usually within a few hours.",
  },
  {
    q: "Is my booking confirmed immediately?",
    a: "No. Every booking starts as a request. The slot is held for a short period while Nisha reviews and accepts or declines it. You'll see the status update in your account.",
  },
  {
    q: "How does payment work?",
    a: "It's simple — cash after the service is completed. There are no advance payments or online transactions.",
  },
  {
    q: "Are there travel charges?",
    a: "Travel charges depend on your area and are confirmed by Nisha. If a charge applies, it will be shown clearly in your booking summary — or marked 'to be confirmed'.",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. You can request a reschedule or cancellation from your dashboard, or message Nisha directly on WhatsApp.",
  },
];

export default async function HomePage() {
  const { categories, types } = await getCatalog();
  const cooking = categories.find((c) => c.slug === "home-cooking");
  const makeup = categories.find((c) => c.slug === "makeup");
  const cookingTypes = types.filter((t) => t.category_id === cooking?.id);
  const makeupTypes = types.filter((t) => t.category_id === makeup?.id);

  return (
    <div>
      {/* ============ HERO ============ */}
      <section className="relative isolate flex min-h-[min(900px,calc(100svh-72px))] items-start overflow-hidden bg-charcoal sm:min-h-[82svh] sm:items-center">
        <picture className="absolute inset-0">
          <source media="(max-width: 639px)" srcSet="/nishabg.png" />
          <Image
            src="/nishabgpc.png"
            alt=""
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
        </picture>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(36,27,22,0.12)_0%,rgba(36,27,22,0.3)_52%,rgba(36,27,22,0.62)_100%)] sm:bg-[linear-gradient(90deg,rgba(24,19,16,0.76)_0%,rgba(24,19,16,0.56)_42%,rgba(24,19,16,0.08)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/35 via-transparent to-charcoal/10 sm:hidden" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-6 pt-3 sm:px-8 sm:py-16 md:py-20">
          <div className="animate-fade-up -mx-3 rounded-[2rem] border border-white/40 bg-[#59483d]/35 px-5 py-[19px] shadow-[0_24px_80px_-32px_rgba(0,0,0,0.55)] backdrop-blur-[8px] sm:mx-0 sm:max-w-2xl sm:rounded-[2rem] sm:border-white/25 sm:bg-charcoal/35 sm:p-8 md:p-10 lg:max-w-[46rem]">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-ivory/95 backdrop-blur-md sm:mb-6 sm:text-xs sm:tracking-[0.25em]">
              <span className="h-1.5 w-1.5 rounded-full bg-sand shadow-[0_0_10px_rgba(217,205,189,0.8)]" />
              Home Cooking <span className="text-ivory/50">·</span> Makeup Artistry
            </p>
            <h1 className="max-w-[13ch] font-display text-[clamp(2.65rem,11vw,4.5rem)] font-medium leading-[0.99] tracking-[-0.035em] text-ivory sm:max-w-[14ch] sm:text-6xl sm:leading-[1.02] lg:text-7xl">
              Thoughtful care.
              <br />
              <span className="italic text-sand">Beautiful experiences.</span>
              <br />
              <span className="text-ivory">Right at your doorstep.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-6 text-ivory/85 sm:mt-6 sm:text-lg sm:leading-relaxed">
              From comforting home-cooked meals to beautifully curated makeup experiences, discover
              services designed around you.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:gap-4">
              <Link href="/services" className="btn min-h-12 w-full !bg-ivory !text-charcoal shadow-lg shadow-black/15 hover:!bg-white sm:w-auto">
                Explore Services <ArrowRight size={17} />
              </Link>
              <Link href="/book" className="btn min-h-12 w-full border border-white/45 bg-white/10 text-ivory backdrop-blur-md hover:bg-white/20 sm:w-auto">
                Book an Appointment
              </Link>
            </div>
            <div className="mt-6 flex items-center gap-2 text-[11px] font-medium tracking-wide text-ivory/70 sm:mt-7 sm:text-xs">
              <span className="h-px w-7 bg-sand/70" />
              Personal home visits · Booked with care
            </div>
          </div>
        </div>
      </section>

      {/* ============ SERVICES ============ */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Our Services</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3 max-w-2xl leading-tight">
              Two crafts, one standard of care
            </h2>
          </Reveal>

          <div className="mt-12 grid md:grid-cols-2 gap-6">
            {/* Cooking card */}
            <Reveal>
              <Link
                href="/services#home-cooking"
                className="group relative block rounded-3xl overflow-hidden min-h-[480px] card !border-0 shadow-sm hover:shadow-xl transition-shadow duration-500"
              >
                <Image src={IMG.cooking} alt="Home cooking by Nisha" fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width:768px) 100vw, 50vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent" />
                <div className="absolute bottom-0 p-7 md:p-9 w-full">
                  <div className="flex items-center gap-3 text-sand mb-3">
                    <ChefHat size={20} />
                    <span className="text-[11px] font-bold tracking-[0.25em] uppercase">Home Cooking</span>
                  </div>
                  <h3 className="font-display text-2xl md:text-3xl text-ivory">Freshly prepared meals, made with care in the comfort of your home.</h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {cookingTypes.map((t) => (
                      <li key={t.id} className="text-xs font-semibold text-ivory/80 bg-ivory/15 backdrop-blur px-3 py-1.5 rounded-full">
                        {t.name}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ivory group-hover:gap-3 transition-all">
                    Explore Cooking Services <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            </Reveal>

            {/* Makeup card */}
            <Reveal delay={120}>
              <Link
                href="/services#makeup"
                className="group relative block rounded-3xl overflow-hidden min-h-[480px] card !border-0 shadow-sm hover:shadow-xl transition-shadow duration-500"
              >
                <Image src={IMG.makeup} alt="Makeup artistry by Nisha" fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width:768px) 100vw, 50vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent" />
                <div className="absolute bottom-0 p-7 md:p-9 w-full">
                  <div className="flex items-center gap-3 text-sand mb-3">
                    <Sparkles size={20} />
                    <span className="text-[11px] font-bold tracking-[0.25em] uppercase">Makeup Services</span>
                  </div>
                  <h3 className="font-display text-2xl md:text-3xl text-ivory">
                    Feel confident and beautiful with makeup experiences tailored to your special moments.
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {makeupTypes.map((t) => (
                      <li key={t.id} className="text-xs font-semibold text-ivory/80 bg-ivory/15 backdrop-blur px-3 py-1.5 rounded-full">
                        {t.name}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ivory group-hover:gap-3 transition-all">
                    Explore Makeup Services <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section id="how-it-works" className="py-20 md:py-28 bg-beige/50">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">How It Works</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3">Simple, considered, effortless</h2>
          </Reveal>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 100}>
                <div className="border-t border-charcoal/15 pt-6">
                  <span className="font-display text-4xl text-taupe/60">{s.n}</span>
                  <h3 className="font-display text-xl mt-3">{s.title}</h3>
                  <p className="mt-2 text-sm text-greige leading-relaxed">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ ABOUT ============ */}
      <section id="about" className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8 grid md:grid-cols-2 gap-12 md:gap-20 items-center">
          <Reveal>
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden">
              <Image src={IMG.about} alt="Nisha — bridal makeup artistry" fill className="object-cover" sizes="(max-width:768px) 100vw, 50vw" />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">About Nisha</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3 leading-tight">
              A personal service, <span className="italic text-taupe">by design.</span>
            </h2>
            <p className="mt-6 text-greige leading-relaxed">
              Nisha is an independent service provider who believes the best experiences happen at home.
              Whether she&rsquo;s cooking a meal your family will remember or creating a look for your biggest
              day, she brings the same standard: attention to detail, warmth, and quiet excellence.
            </p>
            <p className="mt-4 text-greige leading-relaxed">
              Every booking is reviewed personally — because behind NISHA & CO. is one person who
              genuinely cares about your day.
            </p>
            <div className="mt-8 flex items-center gap-3 text-sm text-charcoal">
              <MapPin size={16} className="text-taupe" />
              <span>Home visits · Cash after service · Booked with care</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ WHY CHOOSE ============ */}
      <section className="py-20 md:py-24 bg-charcoal text-ivory">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-sand">Why Choose Nisha</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3">The NISHA & CO. standard</h2>
          </Reveal>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {WHY.map((w, i) => (
              <Reveal key={w.title} delay={i * 80}>
                <div>
                  <h3 className="font-display text-xl text-sand">{w.title}</h3>
                  <p className="mt-2 text-sm text-ivory/60 leading-relaxed">{w.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ TESTIMONIALS ============ */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Kind Words</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3">What clients say</h2>
            <p className="mt-3 text-xs text-greige tracking-wide">Sample reviews shown as placeholders until verified customer stories are added.</p>
          </Reveal>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={i} delay={i * 100}>
                <figure className="card p-8 h-full flex flex-col">
                  <div className="flex gap-1 text-taupe mb-5">
                    {Array.from({ length: 5 }).map((_, s) => <Star key={s} size={14} fill="currentColor" />)}
                  </div>
                  <blockquote className="font-display text-lg leading-relaxed flex-1">“{t.quote}”</blockquote>
                  <figcaption className="mt-6 text-xs font-bold tracking-[0.15em] uppercase text-greige">
                    {t.name} · {t.place}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section id="faq" className="py-20 md:py-28 bg-beige/50">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe text-center">FAQ</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3 text-center">Good to know</h2>
          </Reveal>
          <div className="mt-12 space-y-4">
            {FAQS.map((f, i) => (
              <Reveal key={i} delay={i * 60}>
                <details className="card group p-6">
                  <summary className="flex items-center justify-between cursor-pointer list-none font-semibold text-[15px]">
                    {f.q}
                    <span className="text-taupe text-xl leading-none group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <p className="mt-3 text-sm text-greige leading-relaxed">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ WHATSAPP CTA ============ */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-5 md:px-8 text-center">
          <Reveal>
            <MessageCircle size={36} className="mx-auto text-[#25D366]" />
            <h2 className="font-display text-3xl md:text-5xl mt-5">Prefer to chat first?</h2>
            <p className="mt-4 text-greige max-w-xl mx-auto">
              Message Nisha directly on WhatsApp for quick questions about availability, menus or looks.
            </p>
            <a
              href={waLink(generalWaMessage())}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-taupe mt-8 !px-8 !py-4"
            >
              Chat on WhatsApp · {WHATSAPP_NUMBER}
            </a>
            <p className="mt-4 text-xs text-greige">Payments are cash after service · Home visits</p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
