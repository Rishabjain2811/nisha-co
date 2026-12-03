"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { adminDeleteAreaCharge, adminSaveAreaCharge, adminSetTravelSettings } from "@/lib/admin-actions";
import { formatINR } from "@/lib/utils";
import type { AvailabilitySettings } from "@/lib/types";

const MODES = [
  { value: "TBC", label: "To be confirmed", hint: "Travel is always confirmed by Nisha per booking." },
  { value: "FIXED", label: "Fixed charge", hint: "One flat travel fee added to every booking." },
  { value: "AREA", label: "Area-based", hint: "Travel fee matched to the customer's area." },
  { value: "MANUAL", label: "Manual only", hint: "Nisha sets travel per booking manually." },
] as const;

export function SettingsClient({
  settings,
  areaCharges,
}: {
  settings: AvailabilitySettings | null;
  areaCharges: { id: string; area_name: string; charge: number }[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState(settings?.travel_mode ?? "TBC");
  const [fixed, setFixed] = useState(settings?.fixed_travel_charge?.toString() ?? "");
  const [areaForm, setAreaForm] = useState({ area_name: "", charge: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(fn: () => Promise<{ error?: string }>, ok: string) {
    setBusy(true); setMsg(null);
    const res = await fn();
    setBusy(false);
    setMsg(res.error ?? ok);
    if (!res.error) router.refresh();
  }

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl">Travel charges & settings</h1>
      <p className="mt-1 text-sm text-greige">Control how travel fees are calculated for home visits.</p>
      {msg && <p className="mt-4 text-sm bg-beige/70 border border-line rounded-xl px-4 py-3">{msg}</p>}

      {/* travel mode */}
      <section className="card mt-8 p-6">
        <h2 className="font-display text-xl">Travel charge mode</h2>
        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          {MODES.map((m) => (
            <button
              key={m.value}
              onClick={() => setMode(m.value)}
              className={`text-left p-4 rounded-2xl border transition-all ${
                mode === m.value ? "border-charcoal bg-charcoal text-ivory" : "border-line bg-white hover:border-taupe"
              }`}
            >
              <p className="font-semibold text-sm">{m.label}</p>
              <p className={`text-xs mt-1 ${mode === m.value ? "text-ivory/60" : "text-greige"}`}>{m.hint}</p>
            </button>
          ))}
        </div>
        {mode === "FIXED" && (
          <div className="mt-4 max-w-xs">
            <label className="label">Fixed travel charge ₹</label>
            <input className="input" inputMode="decimal" placeholder="e.g. 200" value={fixed} onChange={(e) => setFixed(e.target.value)} />
          </div>
        )}
        <button
          disabled={busy}
          onClick={() => run(() => adminSetTravelSettings({ travel_mode: mode, fixed_travel_charge: fixed === "" ? null : parseFloat(fixed) }), "Travel settings saved.")}
          className="btn btn-primary !py-2.5 mt-5"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : "Save travel settings"}
        </button>
      </section>

      {/* area charges */}
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl">Area-based travel charges</h2>
        <p className="mt-1 text-xs text-greige">Used when mode is &ldquo;Area-based&rdquo;. Area names are matched to the customer&rsquo;s locality.</p>
        <div className="mt-4 grid sm:grid-cols-[1fr_140px_auto] gap-3">
          <input className="input" placeholder="Area / locality name" value={areaForm.area_name} onChange={(e) => setAreaForm({ ...areaForm, area_name: e.target.value })} />
          <input className="input" inputMode="decimal" placeholder="₹ charge" value={areaForm.charge} onChange={(e) => setAreaForm({ ...areaForm, charge: e.target.value })} />
          <button
            disabled={!areaForm.area_name || !areaForm.charge || busy}
            onClick={() => run(async () => {
              const res = await adminSaveAreaCharge(areaForm.area_name, parseFloat(areaForm.charge));
              if (!res.error) setAreaForm({ area_name: "", charge: "" });
              return res;
            }, "Area charge saved.")}
            className="btn btn-primary !py-2.5"
          >
            <Plus size={15} /> Add
          </button>
        </div>
        <div className="mt-4 space-y-2">
          {areaCharges.length === 0 && <p className="text-sm text-greige">No area charges configured yet.</p>}
          {areaCharges.map((a) => (
            <div key={a.id} className="flex items-center justify-between bg-beige/50 rounded-xl px-4 py-3">
              <span className="text-sm font-semibold">{a.area_name}</span>
              <div className="flex items-center gap-3">
                <span className="font-bold">{formatINR(Number(a.charge))}</span>
                <button onClick={() => run(() => adminDeleteAreaCharge(a.id), "Removed.")} className="text-greige hover:text-red-600"><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* payment info */}
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl">Payments</h2>
        <p className="mt-2 text-sm text-greige leading-relaxed">
          Payment method is <span className="font-semibold text-charcoal">cash only</span>, collected after the service.
          Record each payment from the <a href="/admin/payments" className="text-taupe font-semibold underline">Payments</a> page or from a completed booking.
          Only completed + paid bookings count toward collected revenue.
        </p>
      </section>
    </div>
  );
}
