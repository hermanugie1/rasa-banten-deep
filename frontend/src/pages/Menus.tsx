import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../lib/api";

type Destination = "PAGE" | "CUSTOM_URL" | "NONE";
type Interaction = "TOGGLE" | "NAVIGATE_AND_TOGGLE" | "NAVIGATE";
type Menu = {
  id: number; label: string; path: string; parentId: number | null;
  destinationType: Destination; pageId: number | null; customUrl: string | null;
  interactionType: Interaction; order: number; isActive: boolean;
  page?: { id: number; title: string; slug: string; status: string } | null;
};
type PageOption = { id: number; title: string; slug: string; status: string };

const blank = {
  label: "", parentId: "", destinationType: "CUSTOM_URL" as Destination,
  pageId: "", customUrl: "", interactionType: "NAVIGATE" as Interaction,
  order: "0", isActive: true,
};

function buildTree(items: Menu[]) {
  const map = new Map<number, Menu & { children: (Menu & { children: any[] })[] }>();
  items.forEach((item) => map.set(item.id, { ...item, children: [] }));
  const roots: any[] = [];
  map.forEach((node) => {
    if (node.parentId !== null && map.has(node.parentId)) map.get(node.parentId)!.children.push(node);
    else roots.push(node);
  });
  const sort = (nodes: any[]) => {
    nodes.sort((a, b) => a.order - b.order || a.id - b.id);
    nodes.forEach((node) => sort(node.children));
  };
  sort(roots);
  return roots;
}

export function Menus() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [pages, setPages] = useState<PageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(blank);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [menuRes, pageRes] = await Promise.all([api.get("/admin/menus"), api.get("/admin/pages")]);
      setMenus(menuRes.data);
      setPages(pageRes.data);
      setError("");
    } catch (e: any) {
      setError(e.response?.data?.message || "Gagal memuat data CMS. Periksa sesi dan koneksi backend.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const tree = useMemo(() => buildTree(menus.filter((m) => showInactive || m.isActive)), [menus, showInactive]);
  const filteredTree = useMemo(() => {
    if (!query.trim()) return tree;
    const q = query.toLowerCase();
    const filter = (nodes: any[]): any[] => nodes.map((n) => ({ ...n, children: filter(n.children) }))
      .filter((n) => n.label.toLowerCase().includes(q) || n.path.toLowerCase().includes(q) || n.children.length);
    return filter(tree);
  }, [tree, query]);

  const startNew = () => { setEditingId(null); setForm(blank); setMessage(""); setError(""); };
  const startEdit = (m: Menu) => {
    setEditingId(m.id);
    setForm({
      label: m.label, parentId: m.parentId ? String(m.parentId) : "",
      destinationType: m.destinationType, pageId: m.pageId ? String(m.pageId) : "",
      customUrl: m.customUrl || "", interactionType: m.interactionType,
      order: String(m.order), isActive: m.isActive,
    });
    setMessage(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setError(""); setMessage("");
    const payload = {
      label: form.label.trim(), parentId: form.parentId ? Number(form.parentId) : null,
      destinationType: form.destinationType,
      pageId: form.destinationType === "PAGE" ? Number(form.pageId) : null,
      customUrl: form.destinationType === "CUSTOM_URL" ? form.customUrl.trim() : null,
      interactionType: form.interactionType, order: Number(form.order), isActive: form.isActive,
    };
    try {
      if (editingId) await api.put(`/admin/menus/${editingId}`, payload);
      else await api.post("/admin/menus", payload);
      const successMessage = editingId ? "Perubahan menu berhasil disimpan." : "Menu baru berhasil dibuat.";
      startNew();
      setMessage(successMessage);
      await load();
    } catch (e: any) { setError(e.response?.data?.message || "Menu gagal disimpan."); }
    finally { setSaving(false); }
  };

  const toggleActive = async (m: Menu) => {
    try { await api.patch(`/admin/menus/${m.id}/status`, { isActive: !m.isActive }); await load(); }
    catch (e: any) { setError(e.response?.data?.message || "Status menu gagal diubah."); }
  };
  const remove = async (m: Menu) => {
    if (!window.confirm(`Hapus menu "${m.label}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try { await api.delete(`/admin/menus/${m.id}`); setMessage("Menu berhasil dihapus."); await load(); }
    catch (e: any) { setError(e.response?.data?.message || "Menu gagal dihapus. Pindahkan/hapus submenu terlebih dahulu."); }
  };

  const renderNodes = (nodes: any[], depth = 0): ReactNode => nodes.map((m) => (
    <div key={m.id}>
      <div className={`group flex flex-col gap-3 rounded-xl border bg-white p-4 transition hover:border-[#c98b72] sm:flex-row sm:items-center ${!m.isActive ? "opacity-60" : ""}`} style={{ marginLeft: depth ? Math.min(depth * 18, 54) : 0 }}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f5eee8] text-[#8f4d39]">{m.children.length ? "⌄" : "↳"}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#49362e]">{m.label}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.isActive ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>{m.isActive ? "Aktif" : "Nonaktif"}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
              <span>{m.destinationType}</span><span>{m.interactionType}</span><span>Urutan {m.order}</span>
              <span className="truncate">{m.destinationType === "PAGE" ? (m.page?.title || m.path) : m.destinationType === "NONE" ? "Tanpa tujuan" : m.customUrl || m.path}</span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button type="button" onClick={() => toggleActive(m)} className="rounded-lg border px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">{m.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
          <button type="button" onClick={() => startEdit(m)} className="rounded-lg bg-[#f5eee8] px-3 py-2 text-xs font-semibold text-[#8f4d39] hover:bg-[#eddfd5]">Edit</button>
          <button type="button" onClick={() => remove(m)} className="rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50">Hapus</button>
        </div>
      </div>
      {m.children.length > 0 && <div className="mt-2 space-y-2">{renderNodes(m.children, depth + 1)}</div>}
    </div>
  ));

  return <div className="mx-auto max-w-7xl space-y-6">
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b54]">Content management system</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#49362e]">Navigasi Website</h1>
        <p className="mt-1 text-sm text-gray-500">Atur struktur menu, tujuan halaman, dan perilaku navigasi publik.</p></div>
      <button onClick={startNew} className="rounded-xl bg-[#96513b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#75402f]">＋ Tambah menu</button>
    </header>

    {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
    {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

    <section className="rounded-2xl border border-[#ece5dd] bg-white shadow-sm">
      <div className="border-b border-[#eee8e1] px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold text-[#49362e]">{editingId ? "Edit konfigurasi menu" : "Buat menu baru"}</h2>
          <p className="mt-1 text-xs text-gray-500">Pilih tujuan dan perilaku menu sesuai struktur CMS.</p></div>
          {editingId && <button onClick={startNew} className="text-sm font-medium text-gray-500 hover:text-gray-800">Batal edit</button>}</div>
      </div>
      <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
        <label className="text-sm font-medium text-gray-700">Nama menu
          <input required maxLength={100} value={form.label} onChange={e => setForm({...form,label:e.target.value})} placeholder="Contoh: Tentang Kami" className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-[#a66b54] focus:ring-2 focus:ring-[#a66b54]/10"/>
        </label>
        <label className="text-sm font-medium text-gray-700">Menu induk
          <select value={form.parentId} onChange={e => setForm({...form,parentId:e.target.value})} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-normal">
            <option value="">Menu utama (root)</option>{menus.filter(m=>m.id!==editingId).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">Jenis tujuan
          <select value={form.destinationType} onChange={e=>setForm({...form,destinationType:e.target.value as Destination})} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-normal">
            <option value="PAGE">Halaman CMS (PAGE)</option><option value="CUSTOM_URL">URL khusus (CUSTOM_URL)</option><option value="NONE">Tanpa tujuan (NONE)</option>
          </select>
        </label>
        {form.destinationType==="PAGE" && <label className="text-sm font-medium text-gray-700">Halaman tujuan
          <select required value={form.pageId} onChange={e=>setForm({...form,pageId:e.target.value})} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-normal">
            <option value="">Pilih halaman</option>{pages.map(p=><option key={p.id} value={p.id}>{p.title} · {p.status}</option>)}
          </select></label>}
        {form.destinationType==="CUSTOM_URL" && <label className="text-sm font-medium text-gray-700">URL / Path
          <input required value={form.customUrl} onChange={e=>setForm({...form,customUrl:e.target.value})} placeholder="/katalog atau https://..." className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal"/></label>}
        <label className="text-sm font-medium text-gray-700">Perilaku interaksi
          <select value={form.interactionType} onChange={e=>setForm({...form,interactionType:e.target.value as Interaction})} className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-normal">
            <option value="TOGGLE">TOGGLE · Buka/tutup submenu</option><option value="NAVIGATE_AND_TOGGLE">NAVIGATE_AND_TOGGLE · Navigasi + submenu</option><option value="NAVIGATE">NAVIGATE · Navigasi langsung</option>
          </select></label>
        <label className="text-sm font-medium text-gray-700">Urutan
          <input type="number" min="0" step="1" required value={form.order} onChange={e=>setForm({...form,order:e.target.value})} className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal"/></label>
        <label className="flex items-center gap-3 self-end rounded-xl border border-gray-200 px-3 py-3 text-sm text-gray-700"><input type="checkbox" checked={form.isActive} onChange={e=>setForm({...form,isActive:e.target.checked})} className="h-4 w-4 accent-[#96513b]"/> Tampilkan di navigasi publik</label>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
          <button disabled={saving} className="rounded-xl bg-[#96513b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#75402f] disabled:opacity-50">{saving ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Buat menu"}</button>
          <button type="button" onClick={startNew} className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">Reset</button>
        </div>
      </form>
    </section>

    <section className="rounded-2xl border border-[#ece5dd] bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[#eee8e1] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div><h2 className="font-bold text-[#49362e]">Struktur navigasi</h2><p className="mt-1 text-xs text-gray-500">{menus.length} item menu · tersusun berdasarkan hierarki</p></div>
        <div className="flex flex-wrap gap-2">
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari menu..." className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm sm:w-48"/>
          <label className="flex items-center gap-2 text-xs text-gray-600"><input type="checkbox" checked={showInactive} onChange={e=>setShowInactive(e.target.checked)}/> Tampilkan nonaktif</label>
          <button onClick={()=>void load()} className="rounded-lg border px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50">Muat ulang</button>
        </div>
      </div>
      <div className="space-y-2 p-4 sm:p-6">
        {loading ? <p className="py-10 text-center text-sm text-gray-500">Memuat struktur menu...</p> :
          filteredTree.length ? renderNodes(filteredTree) : <div className="rounded-xl bg-[#faf8f5] py-12 text-center text-sm text-gray-500">Belum ada menu yang cocok dengan pencarian.</div>}
      </div>
    </section>
  </div>;
}
