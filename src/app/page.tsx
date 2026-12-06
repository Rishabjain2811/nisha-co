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
  about: "/nishaimage.png",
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
      <section className="neo-yellow relative overflow-hidden border-b-2 border-black">
        <div className="mx-auto grid min-h-[calc(100svh-80px)] max-w-7xl items-center gap-14 px-5 py-16 md:grid-cols-2 md:px-8 lg:py-20">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0_#000]">
              <span className="h-2 w-2 rounded-full bg-beige" />
              Personal home services
            </p>
            <h1 className="mt-7 max-w-[10ch] font-display text-6xl leading-[0.88] tracking-tighter sm:text-7xl lg:text-8xl">
              Care that comes <span className="text-transparent [-webkit-text-stroke:2px_#000]">home.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-charcoal/80">
              Thoughtful home cooking and makeup artistry, personally tailored and delivered right to your doorstep.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link href="/book" className="btn btn-primary min-h-14 !px-7 !shadow-[8px_8px_0_#000]">
                Book a service <ArrowRight size={18} />
              </Link>
              <Link href="/services" className="hero-cta-secondary btn min-h-14 !px-7">
                Explore services
              </Link>
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-charcoal/70">
              Home visits · Nisha confirms every request · Cash after service
            </p>
          </div>

          <section className="border-b-2 border-black bg-white py-16 md:py-20">
            <div className="mx-auto grid max-w-7xl gap-6 px-5 md:grid-cols-2 md:px-8">
              <div className="neo-problem p-7 opacity-80 md:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-greige">A busy day</p>
                <h2 className="mt-4 font-display text-3xl">Your plans shouldn’t start with another trip across town.</h2>
                <p className="mt-4 text-sm leading-relaxed text-greige">Finding time for a meal or getting ready for an occasion can make an already full day feel even fuller.</p>
              </div>
              <div className="neo-solution p-7 md:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.18em]">A more personal way</p>
                <h2 className="mt-4 font-display text-3xl">Thoughtful service, right where you are.</h2>
                <p className="mt-4 text-sm leading-relaxed text-charcoal/80">Choose home cooking or makeup artistry, share what you need, and Nisha will review your request personally.</p>
              </div>
            </div>
          </section>

          <div className="booking-mockup animate-fade-up mx-auto w-full max-w-xl" aria-label="Choose a service to explore">
            <div className="mockup-topbar">
              <span className="mockup-dot" />
              <span className="mockup-dot" />
              <span className="mockup-dot" />
              <span className="ml-auto text-xs font-semibold tracking-wide text-white/80">NISHA &amp; CO. / BOOKING</span>
            </div>
            <div className="p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-greige">Your next step</p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl">Choose your experience</h2>
                </div>
                <div className="grid h-11 w-11 shrink-0 place-items-center border-2 border-black bg-beige">
                  <Sparkles size={20} />
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Link
                  href="/services#home-cooking"
                  aria-label="Explore home cooking services"
                  className="group border-2 border-black bg-beige p-4 transition-transform hover:translate-x-1 hover:translate-y-1 hover:shadow-[4px_4px_0_#000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  <ChefHat size={20} />
                  <p className="mt-5 text-sm font-bold uppercase tracking-wide">Home cooking</p>
                  <p className="mt-1 text-xs text-charcoal/70">Made in your kitchen</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide">
                    Explore <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
                <Link
                  href="/services#makeup"
                  aria-label="Explore makeup artistry services"
                  className="group border-2 border-black bg-ivory p-4 shadow-[4px_4px_0_#000] transition-transform hover:translate-x-1 hover:translate-y-1 hover:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  <Sparkles size={20} />
                  <p className="mt-5 text-sm font-bold uppercase tracking-wide">Makeup artistry</p>
                  <p className="mt-1 text-xs text-charcoal/70">For your special moment</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide">
                    Explore <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </div>
              <div className="mt-4 flex items-center justify-between border-2 border-black bg-charcoal p-4 text-white">
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/70">A simple promise</p>
                  <p className="mt-1 font-semibold">Personal care, at home.</p>
                </div>
                <span className="grid h-9 w-9 place-items-center border-2 border-black bg-ivory text-charcoal">
                  <ArrowRight size={18} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="neo-marquee" aria-label="Home cooking, makeup artistry, personal home visits, and booking with care">
        <div className="neo-marquee-track" aria-hidden="true">
          {Array.from({ length: 2 }).map((_, index) => (
            <div className="flex" key={index}>
              {["Home Cooking", "Makeup Artistry", "Personal Home Visits", "Booked With Care", "Cash After Service"].map((item) => (
                <span className="neo-marquee-item" key={item}>{item} <span className="text-ivory">✳</span></span>
              ))}
            </div>
          ))}
        </div>
      </div>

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
                className="group relative block rounded-xl overflow-hidden min-h-[480px] border-2 border-black shadow-[8px_8px_0_#000] transition-transform duration-200 hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
              >
                <Image src={IMG.cooking} alt="Home cooking by Nisha" fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width:768px) 100vw, 50vw" />
                <div className="absolute inset-0 bg-charcoal/55" />
                <div className="absolute bottom-0 p-7 md:p-9 w-full">
                  <div className="flex items-center gap-3 text-white mb-3">
                    <ChefHat size={20} />
                    <span className="text-[11px] font-bold tracking-[0.25em] uppercase">Home Cooking</span>
                  </div>
                  <h3 className="font-display text-2xl md:text-3xl text-white">Freshly prepared meals, made with care in the comfort of your home.</h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {cookingTypes.map((t) => (
                      <li key={t.id} className="text-xs font-semibold text-white bg-charcoal/60 backdrop-blur px-3 py-1.5 rounded-full">
                        {t.name}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white group-hover:gap-3 transition-all">
                    Explore Cooking Services <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            </Reveal>

            {/* Makeup card */}
            <Reveal delay={120}>
              <Link
                href="/services#makeup"
                className="group relative block rounded-xl overflow-hidden min-h-[480px] border-2 border-black shadow-[8px_8px_0_#000] transition-transform duration-200 hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
              >
                <Image src={IMG.makeup} alt="Makeup artistry by Nisha" fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width:768px) 100vw, 50vw" />
                <div className="absolute inset-0 bg-charcoal/55" />
                <div className="absolute bottom-0 p-7 md:p-9 w-full">
                  <div className="flex items-center gap-3 text-white mb-3">
                    <Sparkles size={20} />
                    <span className="text-[11px] font-bold tracking-[0.25em] uppercase">Makeup Services</span>
                  </div>
                  <h3 className="font-display text-2xl md:text-3xl text-white">
                    Feel confident and beautiful with makeup experiences tailored to your special moments.
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {makeupTypes.map((t) => (
                      <li key={t.id} className="text-xs font-semibold text-white bg-charcoal/60 backdrop-blur px-3 py-1.5 rounded-full">
                        {t.name}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white group-hover:gap-3 transition-all">
                    Explore Makeup Services <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section id="how-it-works" className="neo-dark-section border-y-2 border-black bg-charcoal py-20 text-ivory md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">How It Works</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3">Simple, considered, effortless</h2>
          </Reveal>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 100} className="neo-step-line">
                <div className="relative z-10 border-t-2 border-white/20 pt-6">
                  <span className="grid h-14 w-14 place-items-center rounded-full border-4 border-beige bg-charcoal font-display text-xl text-ivory">
                    {s.n}
                  </span>
                  <h3 className="font-display text-xl mt-3">{s.title}</h3>
                  <p className="mt-2 text-sm text-ivory/75 leading-relaxed">{s.text}</p>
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
            <div className="relative aspect-[4/5] overflow-hidden border-2 border-black bg-ivory shadow-[8px_8px_0_#000]">
              <Image src={IMG.about} alt="Nisha, founder of NISHA & CO." fill className="object-contain object-bottom" sizes="(max-width:768px) 100vw, 50vw" />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Meet the Founder</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3 leading-tight">
              Meet Nisha, the founder behind <span className="italic text-taupe">NISHA &amp; CO.</span>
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
      <section className="neo-yellow border-y-2 border-black py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-charcoal">Why Choose Nisha</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3">The NISHA & CO. standard</h2>
          </Reveal>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY.map((w, i) => (
              <Reveal key={w.title} delay={i * 80}>
                <div className="neo-feature group h-full p-6">
                  <div className="neo-icon-box">
                    <span className="font-display text-lg">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-6 font-display text-xl">{w.title}</h3>
                  <p className="mt-2 text-sm text-greige leading-relaxed">{w.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Made for real life</p>
            <h2 className="mt-3 max-w-3xl font-display text-4xl md:text-6xl">A little more care, for every kind of day.</h2>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <Link href="/services#home-cooking" className="neo-feature neo-persona-sage group p-7 md:p-8">
              <span className="inline-flex border-2 border-black bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider">Everyday</span>
              <ChefHat className="mt-10" size={30} />
              <h3 className="mt-5 font-display text-3xl">Bring everyone to the table.</h3>
              <p className="mt-3 text-sm leading-relaxed">Choose home cooking for thoughtful meals made in your own kitchen.</p>
              <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold">Explore cooking <ArrowRight size={16} /></span>
            </Link>
            <Link href="/services#makeup" className="neo-feature neo-persona-yellow group p-7 md:p-8">
              <span className="inline-flex border-2 border-black bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider">Celebrations</span>
              <Sparkles className="mt-10" size={30} />
              <h3 className="mt-5 font-display text-3xl">Make your moment yours.</h3>
              <p className="mt-3 text-sm leading-relaxed">Find a makeup experience shaped around your event and personal style.</p>
              <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold">Explore makeup <ArrowRight size={16} /></span>
            </Link>
            <Link href="/book" className="neo-feature neo-persona-dark group p-7 text-white md:p-8">
              <span className="inline-flex border-2 border-black bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-charcoal">At home</span>
              <MapPin className="mt-10 text-beige" size={30} />
              <h3 className="mt-5 font-display text-3xl">Make space for what matters.</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">Book a personal visit and enjoy the comfort of being at home.</p>
              <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-ivory">Book a service <ArrowRight size={16} /></span>
            </Link>
          </div>
        </div>
      </section>

      {/* ============ TESTIMONIALS ============ */}
      <section className="bg-beige py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Reveal>
            <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">Kind Words</p>
            <h2 className="font-display text-3xl md:text-5xl mt-3">What clients say</h2>
            <p className="mt-3 text-xs text-greige tracking-wide">Sample reviews shown as placeholders until verified customer stories are added.</p>
          </Reveal>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={i} delay={i * 100}>
                <figure className="neo-testimonial p-8 h-full flex flex-col">
                  <div className="flex gap-1 text-[#f4c2c2] mb-5">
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
      <section id="faq" className="py-20 md:py-28 bg-ivory">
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
      <section className="neo-yellow border-t-2 border-black py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-5 md:px-8 text-center">
          <Reveal>
            <MessageCircle size={36} className="mx-auto text-charcoal" />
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
