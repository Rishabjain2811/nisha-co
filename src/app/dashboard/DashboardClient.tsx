"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckCircle2, Clock, MapPin, MessageCircle, Plus, Trash2, XCircle } from "lucide-react";
import { deleteAddress, requestCancellation, requestReschedule, saveAddress, signOut } from "@/lib/actions";
import { bookingWaMessage, waLink } from "@/lib/whatsapp";
import { cn, formatDateLong, formatINR, formatTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";
import type { Address, Booking, Profile } from "@/lib/types";
import { Loader2 } from "lucide-react";

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-700",
  COMPLETED: "bg-charcoal text-ivory",
  CANCELLED: "bg-beige text-greige",
  EXPIRED: "bg-beige text-greige",
};

export function DashboardClient({
  profile,
  bookings,
  addresses,
}: {
  profile: Profile;
  bookings: Booking[];
  addresses: Address[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"upcoming" | "past" | "addresses">("upcoming");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({ label: "Home", house_no: "", street: "", area: "", city: "", pincode: "", landmark: "", maps_url: "" });

  const today = new Date().toISOString().slice(0, 10);
  const live = bookings.filter((b) => ["PENDING", "CONFIRMED"].includes(b.status) && b.booking_date >= today);
  const past = bookings.filter((b) => !live.includes(b));
  const upcoming = [...live].sort((a, b) => `${a.booking_date}${a.start_time}`.localeCompare(`${b.booking_date}${b.start_time}`));

  async function act(id: string, fn: () => Promise<{ error?: string; note?: string }>) {
    setBusy(id); setNotice(null);
    const res = await fn();
    setBusy(null);
    if (res.error) setNotice(res.error);
    else { setNotice(res.note ?? "Done."); router.refresh(); }
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    setBusy("addr");
    const res = await saveAddress({ ...addrForm });
    setBusy(null);
    if (res.error) setNotice(res.error);
    else { setShowAddrForm(false); setAddrForm({ label: "Home", house_no: "", street: "", area: "", city: "", pincode: "", landmark: "", maps_url: "" }); router.refresh(); }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 md:px-8 py-12 md:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-[0.3em] uppercase text-taupe">My Account</p>
          <h1 className="font-display text-3xl md:text-5xl mt-2">
            {profile.full_name ? `Hello, ${profile.full_name.split(" ")[0]}` : "Welcome"}
          </h1>
          <p className="mt-1 text-sm text-greige">{profile.phone || profile.email}</p>
        </div>
        <div className="flex gap-3">
          <Link href="/book" className="btn btn-primary !py-2.5 !px-5 text-sm">New Booking</Link>
          <button onClick={() => signOut()} className="btn btn-ghost !py-2.5 !px-5 text-sm">Sign out</button>
        </div>
      </div>

      {notice && <p className="mt-5 text-sm bg-beige/70 border border-line rounded-xl px-4 py-3">{notice}</p>}

      {/* tabs */}
      <div className="mt-8 flex gap-2 border-b border-line">
        {([["upcoming", "Upcoming", upcoming.length], ["past", "Past", past.length], ["addresses", "Addresses", addresses.length]] as const).map(([k, label, count]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              "px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors",
              tab === k ? "border-charcoal text-charcoal" : "border-transparent text-greige hover:text-charcoal"
            )}
          >
            {label} <span className="text-greige font-normal">({count})</span>
          </button>
        ))}
      </div>

      {/* BOOKINGS */}
      {(tab === "upcoming" || tab === "past") && (
        <div className="mt-6 space-y-4">
          {(tab === "upcoming" ? upcoming : past).length === 0 && (
            <div className="card p-12 text-center">
              <CalendarDays size={32} className="mx-auto text-sand" />
              <p className="mt-4 font-display text-xl">No {tab} bookings</p>
              <p className="mt-1 text-sm text-greige">{tab === "upcoming" ? "Book your first service with Nisha." : "Your completed and past bookings will appear here."}</p>
              {tab === "upcoming" && <Link href="/book" className="btn btn-primary mt-6 !py-2.5">Book Now</Link>}
            </div>
          )}
          {(tab === "upcoming" ? upcoming : past).map((b) => {
            const open = expanded === b.id;
            return (
              <div key={b.id} className="card overflow-hidden">
                <button onClick={() => setExpanded(open ? null : b.id)} className="w-full p-5 md:p-6 text-left flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-bold text-charcoal">#{b.booking_ref}</span>
                      <span className={cn("text-[10px] font-bold tracking-[0.15em] uppercase px-2.5 py-1 rounded-full", STATUS_STYLE[b.status])}>
                        {STATUS_LABELS[b.status]}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold">{b.service_name}</p>
                    <p className="text-sm text-greige mt-0.5">
                      {formatDateLong(b.booking_date)} · {formatTime(b.start_time)} – {formatTime(b.end_time)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-bold">{b.total_estimate != null ? formatINR(b.total_estimate) : "TBC"}</p>
                    <p className="text-[11px] text-greige uppercase tracking-wider">est. total</p>
                  </div>
                </button>

                {open && (
                  <div className="border-t border-line p-5 md:p-6 bg-cream/60 space-y-5">
                    <div className="grid sm:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                      <Info k="Service" v={b.service_name} />
                      <Info k="Date & time" v={`${formatDateLong(b.booking_date)}, ${formatTime(b.start_time)}`} />
                      <Info k="Duration" v={`${Math.round(b.duration_minutes / 60 * 10) / 10} hrs`} />
                      {b.people_count && <Info k="People" v={String(b.people_count)} />}
                      <Info k="Address" v={b.address_text} />
                      <Info k="Service charges" v={formatINR(b.service_charge)} />
                      <Info k="Travel charges" v={formatINR(b.travel_charge)} />
                      <Info k="Total estimated" v={formatINR(b.total_estimate)} />
                      {b.customer_notes && <Info k="Your notes" v={b.customer_notes} />}
                      {b.admin_notes && <Info k="Note from Nisha" v={b.admin_notes} />}
                    </div>

                    {b.reschedule_requested_at && ["PENDING", "CONFIRMED"].includes(b.status) && (
                      <p className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2">
                        Reschedule requested — Nisha will confirm the new slot shortly.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-3 pt-1">
                      <a
                        href={waLink(bookingWaMessage(b, profile.full_name, profile.phone || profile.email || ""))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost !py-2 !px-4 text-sm"
                      >
                        <MessageCircle size={15} /> WhatsApp Nisha
                      </a>
                      {["PENDING", "CONFIRMED"].includes(b.status) && (
                        <>
                          <button
                            disabled={busy === b.id}
                            onClick={() => {
                              const d = prompt("Preferred new date (YYYY-MM-DD):");
                              const t = prompt("Preferred new time (HH:MM):");
                              if (d && t) act(b.id, () => requestReschedule(b.id, d, t));
                            }}
                            className="btn btn-ghost !py-2 !px-4 text-sm"
                          >
                            <Clock size={15} /> Request reschedule
                          </button>
                          <button
                            disabled={busy === b.id}
                            onClick={() => {
                              const reason = prompt("Reason for cancellation (optional):");
                              if (reason !== null) act(b.id, () => requestCancellation(b.id, reason || undefined));
                            }}
                            className="btn !py-2 !px-4 text-sm bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                          >
                            <XCircle size={15} /> Request cancellation
                          </button>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-greige">Reschedule & cancellation requests are reviewed and confirmed by Nisha.</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ADDRESSES */}
      {tab === "addresses" && (
        <div className="mt-6 space-y-4">
          {addresses.map((a) => (
            <div key={a.id} className="card p-5 flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <MapPin size={18} className="text-taupe mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">{a.label} {a.is_default && <span className="text-[10px] font-bold uppercase tracking-wider text-taupe ml-1">Default</span>}</p>
                  <p className="text-sm text-greige mt-0.5">
                    {[a.house_no, a.street, a.area, a.city, a.pincode].filter(Boolean).join(", ")}
                  </p>
                  {a.landmark && <p className="text-xs text-greige mt-0.5">Landmark: {a.landmark}</p>}
                </div>
              </div>
              <button
                onClick={() => act(a.id, async () => { const r = await deleteAddress(a.id); return { error: r.error }; })}
                className="text-greige hover:text-red-600 transition-colors"
                aria-label="Delete address"
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          {addresses.length === 0 && <p className="text-sm text-greige">No saved addresses yet.</p>}

          {!showAddrForm ? (
            <button onClick={() => setShowAddrForm(true)} className="btn btn-ghost">
              <Plus size={16} /> Add address
            </button>
          ) : (
            <form onSubmit={addAddress} className="card p-6 grid sm:grid-cols-2 gap-4">
              <div><label className="label">Label</label>
                <select className="input" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}>
                  {["Home", "Office", "Other"].map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div><label className="label">House / Flat no.</label>
                <input className="input" value={addrForm.house_no} onChange={(e) => setAddrForm({ ...addrForm, house_no: e.target.value })} />
              </div>
              <div className="sm:col-span-2"><label className="label">Street / Building</label>
                <input className="input" value={addrForm.street} onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })} />
              </div>
              <div><label className="label">Area</label>
                <input className="input" value={addrForm.area} onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })} />
              </div>
              <div><label className="label">City</label>
                <input className="input" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} />
              </div>
              <div><label className="label">PIN code</label>
                <input className="input" inputMode="numeric" maxLength={6} value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, "") })} />
              </div>
              <div><label className="label">Landmark</label>
                <input className="input" value={addrForm.landmark} onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })} />
              </div>
              <div className="sm:col-span-2"><label className="label">Google Maps link</label>
                <input className="input" value={addrForm.maps_url} onChange={(e) => setAddrForm({ ...addrForm, maps_url: e.target.value })} />
              </div>
              <div className="sm:col-span-2 flex gap-3">
                <button type="submit" disabled={busy === "addr"} className="btn btn-primary !py-2.5">
                  {busy === "addr" ? <Loader2 size={16} className="animate-spin" /> : <><CheckCircle2 size={16} /> Save address</>}
                </button>
                <button type="button" onClick={() => setShowAddrForm(false)} className="btn btn-ghost !py-2.5">Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-greige">{k}</p>
      <p className="mt-0.5">{v}</p>
    </div>
  );
}
