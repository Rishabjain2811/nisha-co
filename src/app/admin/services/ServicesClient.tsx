"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { adminDeleteServiceType, adminSaveCategory, adminSaveServiceType } from "@/lib/admin-actions";
import { formatINR, cn } from "@/lib/utils";
import type { ServiceCategory, ServiceType } from "@/lib/types";

export function ServicesClient({ categories, types }: { categories: ServiceCategory[]; types: ServiceType[] }) {
  const router = useRouter();
  const [editingType, setEditingType] = useState<Partial<ServiceType> | null>(null);
  const [editingCat, setEditingCat] = useState<Partial<ServiceCategory> | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(fn: () => Promise<{ error?: string }>, ok: string) {
    setBusy(true); setMsg(null);
    const res = await fn();
    setBusy(false);
    setMsg(res.error ?? ok);
    if (!res.error) { router.refresh(); }
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl md:text-4xl">Services</h1>
          <p className="mt-1 text-sm text-greige">Manage categories, service types, prices and durations.</p>
        </div>
        <button onClick={() => setEditingCat({ slug: "", name: "", tagline: "", description: "", sort_order: categories.length + 1, active: true })} className="btn btn-ghost !py-2 !px-4 text-sm">
          <Plus size={15} /> New category
        </button>
      </div>
      {msg && <p className="mt-4 text-sm bg-beige/70 border border-line rounded-xl px-4 py-3">{msg}</p>}

      <div className="mt-8 space-y-8">
        {categories.map((cat) => {
          const catTypes = types.filter((t) => t.category_id === cat.id);
          return (
            <section key={cat.id} className="card p-6">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="font-display text-xl">{cat.name}</h2>
                  <p className="text-xs text-greige mt-0.5">/{cat.slug} · {catTypes.length} service{catTypes.length === 1 ? "" : "s"}{!cat.active ? " · hidden" : ""}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditingCat({ ...cat })} className="btn btn-ghost !py-1.5 !px-3 text-xs"><Pencil size={13} /> Edit</button>
                  <button onClick={() => setEditingType({ category_id: cat.id, name: "", description: "", price: null, duration_minutes: 120, fields: [], active: true, sort_order: catTypes.length + 1 })} className="btn btn-primary !py-1.5 !px-3 text-xs"><Plus size={13} /> Add service</button>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto thin-scroll">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-greige border-b border-line">
                      <th className="pb-2 pr-4">Service</th>
                      <th className="pb-2 pr-4">Price</th>
                      <th className="pb-2 pr-4">Duration</th>
                      <th className="pb-2 pr-4">Status</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {catTypes.map((t) => (
                      <tr key={t.id} className="border-b border-line/60 last:border-0">
                        <td className="py-3 pr-4 font-semibold">{t.name}</td>
                        <td className="py-3 pr-4">{t.price != null ? formatINR(t.price) : <span className="text-greige">On request</span>}</td>
                        <td className="py-3 pr-4 text-greige">{Math.round(t.duration_minutes / 60 * 10) / 10} hrs</td>
                        <td className="py-3 pr-4">
                          <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full", t.active ? "bg-emerald-100 text-emerald-800" : "bg-beige text-greige")}>
                            {t.active ? "Active" : "Hidden"}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button onClick={() => setEditingType({ ...t })} className="text-greige hover:text-charcoal p-1"><Pencil size={15} /></button>
                          <button
                            onClick={() => confirm(`Delete "${t.name}"?`) && run(() => adminDeleteServiceType(t.id), "Service deleted.")}
                            className="text-greige hover:text-red-600 p-1"
                          ><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>

      {/* service type modal */}
      {editingType && (
        <Modal title={editingType.id ? "Edit service" : "New service"} onClose={() => setEditingType(null)}>
          <ServiceTypeForm
            initial={editingType}
            categories={categories}
            busy={busy}
            onSubmit={(v) => run(async () => {
              const res = await adminSaveServiceType(v);
              if (!res.error) setEditingType(null);
              return res;
            }, "Service saved.")}
          />
        </Modal>
      )}

      {/* category modal */}
      {editingCat && (
        <Modal title={editingCat.id ? "Edit category" : "New category"} onClose={() => setEditingCat(null)}>
          <CategoryForm
            initial={editingCat}
            busy={busy}
            onSubmit={(v) => run(async () => {
              const res = await adminSaveCategory(v);
              if (!res.error) setEditingCat(null);
              return res;
            }, "Category saved.")}
          />
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-cream rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-xl">{title}</h3>
          <button onClick={onClose} className="p-1 text-greige hover:text-charcoal"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ServiceTypeForm({
  initial,
  categories,
  busy,
  onSubmit,
}: {
  initial: Partial<ServiceType>;
  categories: ServiceCategory[];
  busy: boolean;
  onSubmit: (v: Parameters<typeof adminSaveServiceType>[0]) => void;
}) {
  const [f, setF] = useState({
    id: initial.id,
    category_id: initial.category_id ?? categories[0]?.id ?? "",
    name: initial.name ?? "",
    description: initial.description ?? "",
    price: initial.price?.toString() ?? "",
    duration_minutes: initial.duration_minutes ?? 120,
    active: initial.active ?? true,
    sort_order: initial.sort_order ?? 0,
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...f,
          price: f.price === "" ? null : parseFloat(f.price),
          fields: initial.fields ?? [],
        });
      }}
    >
      <div><label className="label">Category</label>
        <select className="input" value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label">Name *</label>
        <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="label">Description</label>
        <textarea className="input min-h-[80px]" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className="label">Price ₹ (blank = on request)</label>
          <input className="input" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="e.g. 2500" /></div>
        <div><label className="label">Duration (mins)</label>
          <input className="input" type="number" min={15} value={f.duration_minutes} onChange={(e) => setF({ ...f, duration_minutes: parseInt(e.target.value) || 120 })} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="w-4 h-4 accent-charcoal" />
        Visible & bookable
      </label>
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? <Loader2 size={16} className="animate-spin" /> : "Save service"}
      </button>
    </form>
  );
}

function CategoryForm({
  initial,
  busy,
  onSubmit,
}: {
  initial: Partial<ServiceCategory>;
  busy: boolean;
  onSubmit: (v: Parameters<typeof adminSaveCategory>[0]) => void;
}) {
  const [f, setF] = useState({
    id: initial.id,
    slug: initial.slug ?? "",
    name: initial.name ?? "",
    tagline: initial.tagline ?? "",
    description: initial.description ?? "",
    image_url: initial.image_url ?? "",
    active: initial.active ?? true,
    sort_order: initial.sort_order ?? 0,
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(f);
      }}
    >
      <div className="grid grid-cols-2 gap-4">
        <div><label className="label">Name *</label>
          <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Slug *</label>
          <input className="input" required value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} placeholder="home-cooking" /></div>
      </div>
      <div><label className="label">Tagline</label>
        <input className="input" value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></div>
      <div><label className="label">Description</label>
        <textarea className="input min-h-[80px]" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div><label className="label">Image URL</label>
        <input className="input" value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="w-4 h-4 accent-charcoal" />
        Visible on website
      </label>
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? <Loader2 size={16} className="animate-spin" /> : "Save category"}
      </button>
    </form>
  );
}
