import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchCulinary, fetchCategories, fetchRegions, type Culinary, type Category, type Region } from "../lib/api";
import { CulinaryCard } from "../components/CulinaryCard";

export function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [items, setItems] = useState<Culinary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  
  // Ambil nilai awal dari URL (jika ada)
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [region, setRegion] = useState(searchParams.get("region") || "");
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCategories().then(setCategories);
    fetchRegions().then(setRegions);
  }, []);

  // Debounce pencarian dan batalkan request lama agar hasil tidak saling menimpa.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);

    const timer = window.setTimeout(() => {
      fetchCulinary({ q: q.trim(), category, region, page, limit: 12 }, controller.signal)
        .then((result) => {
          if (!active) return;
          setItems(result.data);
          setTotalPages(result.meta.totalPages);
        })
        .catch((error) => {
          if (active && error.code !== "ERR_CANCELED") {
            console.error("Gagal memuat katalog kuliner:", error);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, q ? 250 : 0);

    // URL tetap bisa dibagikan sesuai filter aktif.
    const params: Record<string, string> = {};
    if (q.trim()) params.q = q.trim();
    if (category) params.category = category;
    if (region) params.region = region;
    setSearchParams(params, { replace: true });

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, category, region, page, setSearchParams]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="font-serif text-3xl font-bold mb-6">Katalog Kuliner</h1>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
        <input
          type="search"
          placeholder="Cari kuliner..."
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-terracotta"
        />
        <select 
          value={category} 
          onChange={(e) => { setCategory(e.target.value); setPage(1); }} 
          className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-terracotta"
        >
          <option value="">Semua Kategori</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select 
          value={region} 
          onChange={(e) => { setRegion(e.target.value); setPage(1); }} 
          className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-terracotta"
        >
          <option value="">Semua Wilayah</option>
          {regions.map((r) => <option key={r.id} value={r.slug}>{r.name}</option>)}
        </select>
      </div>

      {/* Hasil */}
      {loading ? (
        <p className="text-center py-20 text-gray-500">Memuat...</p>
      ) : items.length === 0 ? (
        <p className="text-center py-20 text-gray-500">Tidak ada kuliner ditemukan.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => <CulinaryCard key={item.id} item={item} />)}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-10">
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="px-4 py-2 border rounded-lg disabled:opacity-50">Sebelumnya</button>
              <span className="px-4 py-2">Halaman {page} dari {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="px-4 py-2 border rounded-lg disabled:opacity-50">Selanjutnya</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}