"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Loader2, MapPin, Plus } from "lucide-react";
import { createBooking, getTravelEstimate } from "@/lib/actions";
import { computeSlots, formatDate, formatINR, formatTime } from "@/lib/availability";
import { bookingWaMessage, waLink } from "@/lib/whatsapp";
import { cn, formatDateLong } from "@/lib/utils";
import type {
  Address,
  AvailabilitySettings,
  Booking,
  ServiceCategory,
  ServiceType,
  TimeSlot,
} from "@/lib/types";

const STEPS = ["Service", "Details", "Address", "Schedule", "Review"];

interface Props {
  categories: ServiceCategory[];
  types: ServiceType[];
  addresses: Address[];
  settings: AvailabilitySettings | null;
  blockedDates: string[];
  blockedSlots: { block_date: string; start_time: string; end_time: string }[];
  existingBookings: Pick<Booking, "booking_date" | "start_time" | "end_time" | "status" | "hold_expires_at">[];
  customerName: string;
  customerPhone: string;
  isLoggedIn: boolean;
  preselectedServiceId: string | null;
}

const COOKING_FIELDS = [
  { key: "foodPreference", label: "Food preference", options: ["Veg", "Jain"] },
  { key: "cuisine", label: "Cuisine preference", options: ["Indian", "North Indian", "South Indian", "Continental", "Chinese", "Multi-cuisine", "Custom"] },
  { key: "dishes", label: "Number of dishes", options: ["1–2", "3–4", "5–6", "7+"] },
];
const MAKEUP_FIELDS = [
  { key: "eventType", label: "Type of event", options: ["Birthday", "Wedding function", "Engagement", "Reception", "Festival", "Photoshoot", "Other"] },
  { key: "preferredStyle", label: "Preferred makeup style", options: ["Natural / Minimal", "Soft glam", "Bold / Dramatic", "Bridal", "HD", "Airbrush", "Custom"] },
];

export function BookingWizard(props: Props) {
  const [step, setStep] = useState(
    props.types.some((t) => t.id === props.preselectedServiceId) ? 1 : 0
  );
  const [serviceTypeId, setServiceTypeId] = useState<string | null>(
    props.types.find((t) => t.id === props.preselectedServiceId)?.id ?? null
  );
  const [form, setForm] = useState<Record<string, string>>({});
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [addressMode, setAddressMode] = useState<"saved" | "new">(props.addresses.length ? "saved" : "new");
  const [addressId, setAddressId] = useState<string>(props.addresses.find((a) => a.is_default)?.id ?? props.addresses[0]?.id ?? "");
  const [newAddr, setNewAddr] = useState({
    label: "Home", house_no: "", street: "", area: "", city: "", pincode: "", landmark: "", maps_url: "",
  });
  const [travelEstimate, setTravelEstimate] = useState<number | null | "loading">(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ booking: Booking | null; waMsg: string; guest: boolean } | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");

  const service = props.types.find((t) => t.id === serviceTypeId) ?? null;
  const category = props.categories.find((c) => c.id === service?.category_id) ?? null;
  const isCooking = category?.slug === "home-cooking";

  // ---- dates: next 60 days that are enabled in weekly hours ----
  const availableDates = useMemo(() => {
    if (!props.settings) return [];
    const out: string[] = [];
    const today = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const day = d.getDay();
      const cfg = props.settings.weekly_hours[String(day)];
      if (cfg?.active && !props.blockedDates.includes(iso)) out.push(iso);
    }
    return out;
  }, [props.settings, props.blockedDates]);

  const slots: TimeSlot[] = useMemo(() => {
    if (!date || !service || !props.settings) return [];
    return computeSlots({
      date,
      durationMinutes: service.duration_minutes,
      settings: props.settings,
      blockedDates: props.blockedDates,
      blockedSlots: props.blockedSlots,
      bookings: props.existingBookings,
    });
  }, [date, service, props.settings, props.blockedDates, props.blockedSlots, props.existingBookings]);

  // travel estimate when area changes
  async function estimateForArea(area: string) {
    setTravelEstimate("loading");
    const v = await getTravelEstimate(area);
    setTravelEstimate(v);
  }

  function update(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
    if (k === "area") estimateForArea(v);
  }

  function validateStep(): string | null {
    if (step === 0 && !serviceTypeId) return "Please choose a service.";
    if (step === 1) {
      if (!props.isLoggedIn && (!guestName.trim() || guestPhone.replace(/\D/g, "").length < 10))
        return "Please enter your name and a valid mobile number.";
      if (!form.peopleCount) return "Please enter the number of people.";
      if (isCooking) {
        for (const f of [...COOKING_FIELDS.map((x) => x.key), ...service!.fields.map((x) => x.key)]) {
          if (!form[f]) return `Please select ${f.replace(/([A-Z])/g, " $1").toLowerCase()}.`;
        }
      } else {
        for (const f of [...MAKEUP_FIELDS.map((x) => x.key), ...service!.fields.map((x) => x.key)]) {
          if (!form[f]) return `Please select ${f.replace(/([A-Z])/g, " $1").toLowerCase()}.`;
        }
      }
    }
    if (step === 2) {
      if (addressMode === "saved" && !addressId) return "Please choose a saved address or add a new one.";
      if (addressMode === "new") {
        if (!newAddr.house_no.trim() && !newAddr.street.trim()) return "Please enter your house number / street.";
        if (!newAddr.area.trim() || !newAddr.city.trim()) return "Please enter area and city.";
        if (!newAddr.pincode.trim() || !/^\d{6}$/.test(newAddr.pincode)) return "Please enter a valid 6-digit PIN code.";
      }
    }
    if (step === 3) {
      if (!date) return "Please choose a date.";
      if (!slot) return "Please choose a time slot.";
    }
    return null;
  }

  function next() {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function guestBookingObject(): Booking {
    const saved = props.addresses.find((a) => a.id === addressId);
    const addressLine = addressMode === "saved" ? (saved ? addrText(saved) : "") : addrText(newAddr as unknown as Address);
    return {
      id: "guest", booking_ref: "WA-" + Date.now().toString(36).toUpperCase(),
      user_id: "", service_type_id: service?.id ?? null,
      category_slug: category?.slug ?? "", service_name: service?.name ?? "",
      booking_date: date, start_time: slot!.start, end_time: slot!.end,
      duration_minutes: service?.duration_minutes ?? 0,
      people_count: form.peopleCount ? parseInt(form.peopleCount, 10) : null,
      event_type: isCooking ? null : form.eventType || null,
      preferred_style: isCooking ? null : form.preferredStyle || null,
      details: {}, address_text: addressLine, address_id: null,
      service_charge: service?.price ?? null,
      travel_charge: typeof travelEstimate === "number" ? travelEstimate : null,
      total_estimate: service?.price != null || typeof travelEstimate === "number"
        ? (service?.price ?? 0) + (typeof travelEstimate === "number" ? travelEstimate : 0)
        : null,
      status: "PENDING", admin_notes: null, customer_notes: null,
      hold_expires_at: null, reschedule_requested_at: null,
      created_at: "", updated_at: "",
    };
  }

  async function submit() {
    if (!service || !slot || !date) return;
    setError(null);

    // Guest path — straight to WhatsApp, no account needed
    if (!props.isLoggedIn) {
      const b = guestBookingObject();
      const name = guestName.trim() || "Customer";
      const phone = guestPhone.trim() || "Not shared";
      const msg = bookingWaMessage(b, name, phone)
        .replace("Booking ID:", "WhatsApp Booking:")
        .replace("Booking Status: PENDING", "Booking Status: NEW REQUEST (via website)");
      window.open(waLink(msg), "_blank", "noopener");
      setDone({ booking: b, waMsg: msg, guest: true });
      window.scrollTo({ top: 0 });
      return;
    }

    setSubmitting(true);
    const res = await createBooking({
      serviceTypeId: service.id,
      date,
      startTime: slot.start,
      endTime: slot.end,
      peopleCount: form.peopleCount ? parseInt(form.peopleCount, 10) : undefined,
      eventType: isCooking ? undefined : form.eventType || form.typeOfEvent,
      preferredStyle: isCooking ? undefined : form.preferredStyle,
      details: Object.fromEntries(
        Object.entries(form).filter(([k]) => !["peopleCount", "eventType", "preferredStyle"].includes(k) && k !== "area")
      ),
      addressId: addressMode === "saved" ? addressId : undefined,
      newAddress: addressMode === "new" ? { ...newAddr } : undefined,
      customerNotes: form.specialInstructions || form.additionalRequirements || undefined,
    });
    setSubmitting(false);
    if (res.error) { setError(res.error); return; }
    const b = res.booking!;
    const msg = bookingWaMessage(b, props.customerName, props.customerPhone || guestPhone);
    // hand off to WhatsApp immediately — user just presses Send
    window.open(waLink(msg), "_blank", "noopener");
    setDone({ booking: b, waMsg: msg, guest: false });
    window.scrollTo({ top: 0 });
  }

  // ---------- SUCCESS ----------
  if (done) {
    const b = done.booking;
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 md:py-24 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-taupe/15 text-taupe flex items-center justify-center">
          <Check size={30} />
        </div>
        <h1 className="font-display text-4xl md:text-5xl mt-6">{done.guest ? "Almost there" : "Request received"}</h1>
        <p className="mt-4 text-greige leading-relaxed">
          {done.guest ? (
            <>WhatsApp should have opened with your booking details. <span className="font-semibold text-charcoal">Press Send</span> to deliver it to Nisha — she&rsquo;ll confirm your slot personally.</>
          ) : (
            <>Your booking <span className="font-bold text-charcoal">#{b?.booking_ref}</span> is saved as{" "}
            <span className="font-semibold text-taupe">PENDING</span> and WhatsApp opened with the details — press Send to notify Nisha. You&rsquo;ll see updates in your dashboard.</>
          )}
        </p>
        {b && (
          <div className="card mt-8 p-6 text-left space-y-3 text-sm">
            <Row k="Service" v={b.service_name} />
            <Row k="Date" v={formatDateLong(b.booking_date)} />
            <Row k="Time" v={`${formatTime(b.start_time)} – ${formatTime(b.end_time)}`} />
            <Row k="Address" v={b.address_text} />
            <Row k="Status" v={done.guest ? "Sent via WhatsApp" : "Pending Nisha's confirmation"} />
          </div>
        )}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <a href={waLink(done.waMsg)} target="_blank" rel="noopener noreferrer" className="btn btn-taupe">
            Open WhatsApp again
          </a>
          {!done.guest && <Link href="/dashboard" className="btn btn-primary">Go to My Account</Link>}
          {done.guest && <Link href="/auth/login" className="btn btn-primary">Create free account to track bookings</Link>}
        </div>
        <p className="mt-4 text-xs text-greige">
          Tip: opening WhatsApp doesn&rsquo;t send the message — press Send inside WhatsApp to deliver it to Nisha.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 md:px-8 py-12 md:py-16">
      {/* progress */}
      <div className="flex items-center gap-2 mb-10 overflow-x-auto thin-scroll">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 shrink-0">
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
              i < step ? "bg-taupe text-white" : i === step ? "bg-charcoal text-ivory" : "bg-beige text-greige"
            )}>
              {i < step ? <Check size={14} /> : i + 1}
            </div>
            <span className={cn("text-xs font-semibold tracking-wide uppercase hidden sm:block", i === step ? "text-charcoal" : "text-greige")}>{s}</span>
            {i < STEPS.length - 1 && <div className="w-6 h-px bg-line mx-1" />}
          </div>
        ))}
      </div>

      <h1 className="font-display text-3xl md:text-4xl">Book an appointment</h1>
      <p className="mt-2 text-sm text-greige">A few quick steps — Nisha confirms every request personally.</p>

      <div className="card mt-8 p-6 md:p-8">
        {/* STEP 1 — service */}
        {step === 0 && (
          <div className="space-y-8">
            {props.categories.map((cat) => {
              const catTypes = props.types.filter((t) => t.category_id === cat.id);
              return (
                <div key={cat.id}>
                  <h2 className="font-display text-xl">{cat.name}</h2>
                  <div className="mt-3 grid sm:grid-cols-2 gap-3">
                    {catTypes.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setServiceTypeId(t.id);
                          setError(null);
                          setStep(1);
                        }}
                        className={cn(
                          "w-full text-left p-4 rounded-2xl border transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-taupe",
                          serviceTypeId === t.id
                            ? "border-charcoal bg-charcoal text-ivory shadow-md"
                            : "border-line bg-white hover:border-taupe"
                        )}
                      >
                        <div className="font-semibold text-[15px]">{t.name}</div>
                        <div className={cn("text-xs mt-1 leading-relaxed", serviceTypeId === t.id ? "text-ivory/70" : "text-greige")}>
                          {t.description}
                        </div>
                        <div className={cn("text-[11px] font-bold tracking-wider uppercase mt-2", serviceTypeId === t.id ? "text-sand" : "text-taupe")}>
                          {t.price != null ? formatINR(t.price) : "Price on request"} · ~{Math.round(t.duration_minutes / 60 * 10) / 10} hrs
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 2 — details */}
        {step === 1 && service && (
          <div className="space-y-5">
            <h2 className="font-display text-xl">{service.name} — tell us more</h2>
            {!props.isLoggedIn && (
              <div className="rounded-2xl border border-taupe/30 bg-taupe/5 p-4 space-y-3">
                <p className="text-xs font-semibold text-taupe uppercase tracking-wider">Your contact details</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input className="input" placeholder="Full name *" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
                  <input className="input" placeholder="Mobile number *" inputMode="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} />
                </div>
                <p className="text-[11px] text-greige">Booking via WhatsApp — no account needed.</p>
              </div>
            )}
            <div>
              <label className="label">Number of people *</label>
              <input className="input" type="number" min={1} max={100} placeholder="e.g. 4" value={form.peopleCount ?? ""} onChange={(e) => update("peopleCount", e.target.value)} />
            </div>
            {(isCooking ? COOKING_FIELDS : MAKEUP_FIELDS).map((f) => (
              <div key={f.key}>
                <label className="label">{f.label} *</label>
                <div className="flex flex-wrap gap-2">
                  {f.options.map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => update(f.key, o)}
                      className={cn(
                        "px-4 py-2 rounded-full text-sm font-medium border transition-colors",
                        form[f.key] === o ? "bg-charcoal text-ivory border-charcoal" : "border-line bg-white hover:border-taupe"
                      )}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {service.fields.map((f) => (
              <div key={f.key}>
                <label className="label">{f.label}{f.required ? " *" : ""}</label>
                {f.type === "textarea" ? (
                  <textarea className="input min-h-[90px]" value={form[f.key] ?? ""} onChange={(e) => update(f.key, e.target.value)} />
                ) : (
                  <input className="input" value={form[f.key] ?? ""} onChange={(e) => update(f.key, e.target.value)} />
                )}
              </div>
            ))}
            <div>
              <label className="label">Special instructions / additional requirements</label>
              <textarea
                className="input min-h-[90px]"
                placeholder={isCooking ? "e.g. Less oil, no onion-garlic, specific dishes…" : "e.g. Sensitive skin, prefer matte finish, trial needed…"}
                value={form.specialInstructions ?? form.additionalRequirements ?? ""}
                onChange={(e) => update(isCooking ? "specialInstructions" : "additionalRequirements", e.target.value)}
              />
            </div>
          </div>
        )}

        {/* STEP 3 — address */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-display text-xl">Where should Nisha come?</h2>
            <div className="flex gap-2">
              {props.addresses.length > 0 && (
                <button onClick={() => setAddressMode("saved")} className={cn("px-4 py-2 rounded-full text-sm font-medium border", addressMode === "saved" ? "bg-charcoal text-ivory border-charcoal" : "border-line")}>
                  Saved address
                </button>
              )}
              <button onClick={() => setAddressMode("new")} className={cn("px-4 py-2 rounded-full text-sm font-medium border inline-flex items-center gap-1", addressMode === "new" ? "bg-charcoal text-ivory border-charcoal" : "border-line")}>
                <Plus size={14} /> New address
              </button>
            </div>

            {addressMode === "saved" && (
              <div className="space-y-2">
                {props.addresses.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setAddressId(a.id)}
                    className={cn(
                      "w-full text-left p-4 rounded-2xl border flex items-start gap-3 transition-colors",
                      addressId === a.id ? "border-charcoal bg-charcoal/5" : "border-line bg-white hover:border-taupe"
                    )}
                  >
                    <MapPin size={18} className="text-taupe mt-0.5 shrink-0" />
                    <span className="text-sm">
                      <span className="font-semibold">{a.label}</span>
                      <span className="block text-greige mt-0.5">
                        {[a.house_no, a.street, a.area, a.city, a.pincode].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {addressMode === "new" && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label className="label">Label</label>
                  <select className="input" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}>
                    {["Home", "Office", "Other"].map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div><label className="label">House / Flat no. *</label>
                  <input className="input" value={newAddr.house_no} onChange={(e) => setNewAddr({ ...newAddr, house_no: e.target.value })} placeholder="e.g. 12-3-456" />
                </div>
                <div className="sm:col-span-2"><label className="label">Street / Building *</label>
                  <input className="input" value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} placeholder="Street name, building, society" />
                </div>
                <div><label className="label">Area / Locality *</label>
                  <input className="input" value={newAddr.area} onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })} placeholder="e.g. Indiranagar" onBlur={(e) => estimateForArea(e.target.value)} />
                </div>
                <div><label className="label">City *</label>
                  <input className="input" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                </div>
                <div><label className="label">PIN code *</label>
                  <input className="input" inputMode="numeric" maxLength={6} value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, "") })} />
                </div>
                <div><label className="label">Landmark</label>
                  <input className="input" value={newAddr.landmark} onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })} placeholder="e.g. Near City Mall" />
                </div>
                <div className="sm:col-span-2"><label className="label">Google Maps link (optional)</label>
                  <input className="input" value={newAddr.maps_url} onChange={(e) => setNewAddr({ ...newAddr, maps_url: e.target.value })} placeholder="https://maps.google.com/…" />
                </div>
                {travelEstimate === "loading" && <p className="sm:col-span-2 text-xs text-greige">Checking travel charge…</p>}
                {typeof travelEstimate === "number" && (
                  <p className="sm:col-span-2 text-xs text-taupe font-semibold">Estimated travel charge for this area: {formatINR(travelEstimate)}</p>
                )}
                {travelEstimate === null && newAddr.area && (
                  <p className="sm:col-span-2 text-xs text-greige">Travel charges will be confirmed by Nisha.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — schedule */}
        {step === 3 && service && (
          <div className="space-y-6">
            <h2 className="font-display text-xl">Pick a date & time</h2>
            <div>
              <label className="label">Preferred date *</label>
              <div className="flex gap-2 overflow-x-auto thin-scroll pb-2">
                {availableDates.slice(0, 30).map((d) => (
                  <button
                    key={d}
                    onClick={() => { setDate(d); setSlot(null); }}
                    className={cn(
                      "shrink-0 px-4 py-2.5 rounded-xl border text-center transition-colors min-w-[76px]",
                      date === d ? "bg-charcoal text-ivory border-charcoal" : "border-line bg-white hover:border-taupe"
                    )}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider">{new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" })}</div>
                    <div className="text-sm font-semibold mt-0.5">{new Date(`${d}T00:00:00`).getDate()} {new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { month: "short" })}</div>
                  </button>
                ))}
              </div>
              {availableDates.length === 0 && <p className="text-sm text-greige">No available dates in the next 60 days — please contact Nisha on WhatsApp.</p>}
            </div>

            {date && (
              <div>
                <label className="label">Available slots for {formatDate(date)} *</label>
                {slots.length === 0 ? (
                  <p className="text-sm text-greige">No slots available on this date.</p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.start}
                        disabled={!s.available}
                        onClick={() => setSlot(s)}
                        title={s.reason}
                        className={cn(
                          "py-2.5 rounded-xl border text-sm font-semibold transition-colors",
                          !s.available && "opacity-35 line-through cursor-not-allowed bg-beige/50",
                          s.available && slot?.start === s.start ? "bg-charcoal text-ivory border-charcoal" : "border-line bg-white hover:border-taupe"
                        )}
                      >
                        {formatTime(s.start)}
                      </button>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-greige">Duration: ~{Math.round(service.duration_minutes / 60 * 10) / 10} hrs · Slot held for {props.settings?.hold_duration_hours ?? 24}h pending confirmation</p>
              </div>
            )}
          </div>
        )}

        {/* STEP 5 — review */}
        {step === 4 && service && slot && (
          <div className="space-y-5">
            <h2 className="font-display text-xl">Review your request</h2>
            <div className="divide-y divide-line text-sm">
              <Row k="Service" v={`${category?.name} — ${service.name}`} />
              <Row k="Date" v={formatDateLong(date)} />
              <Row k="Time" v={`${formatTime(slot.start)} – ${formatTime(slot.end)}`} />
              <Row k="People" v={String(form.peopleCount ?? "—")} />
              {!isCooking && form.eventType && <Row k="Event" v={form.eventType} />}
              <Row k="Address" v={addressMode === "saved" ? props.addresses.find((a) => a.id === addressId) ? addrText(props.addresses.find((a) => a.id === addressId)!) : "" : addrText(newAddr as unknown as Address)} />
            </div>
            <div className="rounded-2xl bg-beige/60 p-5 space-y-2 text-sm">
              <Row k="Service charges" v={service.price != null ? formatINR(service.price) : "To be confirmed by Nisha"} />
              <Row
                k="Travel charges"
                v={
                  travelEstimate === "loading" ? "Checking…"
                  : typeof travelEstimate === "number" ? formatINR(travelEstimate)
                  : "Travel charges will be confirmed by Nisha."
                }
              />
              <div className="border-t border-line pt-2 flex justify-between font-bold">
                <span>Total estimated</span>
                <span>
                  {service.price == null && typeof travelEstimate !== "number"
                    ? "To be confirmed"
                    : formatINR((service.price ?? 0) + (typeof travelEstimate === "number" ? travelEstimate : 0))}
                </span>
              </div>
            </div>
            <p className="text-xs text-greige">
              By submitting, you agree that Nisha will review and confirm your booking. Payment is cash after the service.
            </p>
          </div>
        )}

        {error && <p className="mt-5 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}

        {/* nav buttons */}
        {step > 0 && (
          <div className="mt-8 flex items-center justify-between">
            <button
              onClick={() => { setStep((s) => Math.max(s - 1, 0)); setError(null); }}
              className="btn btn-ghost !px-5"
            >
              <ArrowLeft size={16} /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button onClick={next} className="btn btn-primary">Continue <ArrowRight size={16} /></button>
            ) : (
              <button onClick={submit} disabled={submitting} className="btn btn-taupe">
                {submitting ? <Loader2 size={17} className="animate-spin" /> : props.isLoggedIn ? "Submit Booking Request" : "Book via WhatsApp"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <span className="text-greige shrink-0">{k}</span>
      <span className="font-medium text-right">{v || "—"}</span>
    </div>
  );
}

function addrText(a: Address): string {
  return [a.house_no, a.street, a.area, a.city, a.pincode ? `PIN ${a.pincode}` : null, a.landmark ? `Landmark: ${a.landmark}` : null]
    .filter(Boolean)
    .join(", ");
}
