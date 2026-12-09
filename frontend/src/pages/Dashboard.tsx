import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CulinaryRevisions } from "./CulinaryRevisions";
import { api } from "../lib/api";
import { AdminActionButton } from "../components/AdminActionButton";

export function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const revisionView = new URLSearchParams(location.search).get("view");

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "", description: "", ingredients: "", steps: "", categoryId: "", regionId: ""
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>("");
  const [rejectTarget, setRejectTarget] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterRegion, setFilterRegion] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });

  const isAdmin = user?.role === "SUPER_ADMIN";

  // Data dashboard diambil dari backend sesuai pencarian, filter, dan halaman aktif.
  const loadData = () => {
    setLoading(true);
    const culinaryUrl = isAdmin ? "/admin/culinary" : "/user/culinary";
    const params = {
      q: searchTerm.trim(),
      categoryId: filterCategory,
      regionId: filterRegion,
      status: filterStatus,
      page: currentPage,
      limit: pageSize,
    };

    Promise.allSettled([
      api.get(culinaryUrl, { params }),
      api.get("/categories"),
      api.get("/regions")
    ]).then((results) => {
      // 1. Proses data kuliner
      if (results[0].status === "fulfilled") {
        const res = results[0].value;
        let dataArray = [];
        if (Array.isArray(res.data)) {
          dataArray = res.data;
          setPagination({ page: 1, limit: pageSize, total: dataArray.length, totalPages: dataArray.length ? 1 : 0 });
        } else if (res.data && Array.isArray(res.data.data)) {
          dataArray = res.data.data;
          if (res.data.meta) {
            setPagination(res.data.meta);
            if (res.data.meta.page !== currentPage) setCurrentPage(res.data.meta.page);
          }
        }
        setItems(dataArray);
      } else {
        console.error("Gagal load culinary:", results[0].reason);
      }

      // 2. Proses data kategori
      if (results[1].status === "fulfilled") {
        const categoryData = Array.isArray(results[1].value.data)
          ? results[1].value.data
          : [];
        setCategories(categoryData);
        setFormData((prev) => ({
          ...prev,
          categoryId: categoryData.some((c: any) => String(c.id) === prev.categoryId)
            ? prev.categoryId
            : (categoryData[0] ? String(categoryData[0].id) : "")
        }));
      }

      // 3. Proses data wilayah
      if (results[2].status === "fulfilled") {
        const regionData = Array.isArray(results[2].value.data)
          ? results[2].value.data
          : [];
        setRegions(regionData);
        setFormData((prev) => ({
          ...prev,
          regionId: regionData.some((r: any) => String(r.id) === prev.regionId)
            ? prev.regionId
            : (regionData[0] ? String(regionData[0].id) : "")
        }));
      }
    }).finally(() => {
      setLoading(false);
    });
  };

  // 1. Cek user login terlebih dahulu
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      navigate("/login");
    } else {
      setUser(JSON.parse(savedUser));
    }
  }, [navigate]);

  // Muat ulang data saat pencarian, filter, halaman, atau ukuran halaman berubah.
  useEffect(() => {
    if (!user || revisionView === "revisions" || revisionView === "my-revisions") return;
    const timer = window.setTimeout(() => loadData(), searchTerm ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [user, searchTerm, filterCategory, filterRegion, filterStatus, currentPage, pageSize, revisionView]);

  const handleEdit = (item: any) => {
    setEditId(item.id);
    setFormData({
      name: item.name,
      description: item.description,
      ingredients: item.ingredients || "",
      steps: item.steps || "",
      categoryId: item.categoryId.toString(),
      regionId: item.regionId.toString(),
    });
    setImageFile(null);
    setCurrentImageUrl(item.imageUrl || item.image_url || "");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent, isSubmitAction: boolean = false) => {
    e.preventDefault();

    const validCategory = categories.some(
      (category) => String(category.id) === formData.categoryId
    );
    if (!validCategory) {
      alert("Silakan pilih kategori yang valid.");
      return;
    }

    const validRegion = regions.some(
      (region) => String(region.id) === formData.regionId
    );
    if (!validRegion) {
      alert("Silakan pilih wilayah yang valid.");
      return;
    }

    try {
      const data = new FormData();
      data.append("name", formData.name);
      data.append("description", formData.description);
      data.append("ingredients", formData.ingredients);
      data.append("steps", formData.steps);
      data.append("categoryId", formData.categoryId);
      data.append("regionId", formData.regionId);

      if (!isAdmin) {
        data.append("isSubmit", isSubmitAction ? "true" : "false");
      }

      if (imageFile) data.append("image", imageFile);

      const url = isAdmin ? "/admin/culinary" : "/user/culinary";

      if (editId) {
        const response = await api.put(`${url}/${editId}`, data, { headers: { "Content-Type": "multipart/form-data" } });
        if (response.data?.revisionCreated === true) {
          alert(`Perubahan berhasil disimpan sebagai Revisi #${response.data.revisionId}. Versi terbit tetap tampil sampai Super Admin menyetujui revisi.`);
        } else {
          alert("Data berhasil diperbarui.");
        }
      } else {
        await api.post(url, data, { headers: { "Content-Type": "multipart/form-data" } });
        alert(isSubmitAction ? "Data berhasil diajukan ke Admin!" : "Data berhasil disimpan sebagai Draft!");
      }

      setShowForm(false);
      setEditId(null);
      setFormData({
        name: "", description: "", ingredients: "", steps: "",
        categoryId: categories[0] ? String(categories[0].id) : "",
        regionId: regions[0] ? String(regions[0].id) : ""
      });
      setImageFile(null);
      setCurrentImageUrl("");
      loadData();
    } catch (err) {
      alert("Gagal menyimpan data");
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    if (newStatus === "REJECTED") {
      const target = items.find((item) => item.id === id);
      if (!target) return;
      setRejectTarget(target);
      setRejectionReason("");
      return;
    }

    if (!window.confirm("Yakin ingin menyetujui dan memublikasikan kuliner ini?")) return;
    try {
      await api.patch(`/admin/culinary/${id}/status`, { status: "PUBLISHED" });
      alert("Kuliner berhasil disetujui dan dipublikasikan.");
      loadData();
    } catch (err) {
      alert("Gagal mengubah status");
    }
  };

  const handleConfirmReject = async () => {
    const reason = rejectionReason.trim();
    if (!rejectTarget) return;
    if (!reason) {
      alert("Catatan penolakan wajib diisi.");
      return;
    }

    try {
      await api.patch(`/admin/culinary/${rejectTarget.id}/status`, {
        status: "REJECTED",
        rejectionReason: reason,
      });
      setRejectTarget(null);
      setRejectionReason("");
      alert("Pengajuan ditolak. Catatan penolakan berhasil disimpan.");
      loadData();
    } catch (err) {
      alert("Gagal menolak pengajuan. Silakan coba kembali.");
    }
  };

  const handleFeature = async (id: number, currentStatus: boolean) => {
    try {
      await api.patch(`/admin/culinary/${id}/featured`, { isFeatured: !currentStatus });
      loadData();
    } catch (err) {
      alert("Gagal mengubah status unggulan");
    }
  };

  const handleSubmitPublish = async (id: number) => {
    if (!window.confirm("Ajukan data ini untuk dipublikasikan ke Admin?")) return;
    try {
      await api.patch(`/user/culinary/${id}/submit`);
      alert("Pengajuan berhasil! Menunggu persetujuan Admin.");
      loadData();
    } catch (err) {
      alert("Gagal mengajukan data");
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Yakin ingin menghapus data ini?")) return;
    try {
      await api.delete(`/admin/culinary/${id}`);
      loadData();
    } catch (err) {
      alert("Gagal menghapus data");
    }
  };

  if (!user) return null;
  if (revisionView === "revisions" || revisionView === "my-revisions") {
    return <CulinaryRevisions key={revisionView} />;
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl">
      <div className="mb-8 flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-serif font-bold text-terracotta">{isAdmin ? "Data Kuliner" : "Kuliner Saya"}</h1>
          <p className="text-gray-500 mt-1">{isAdmin ? "Kelola seluruh data kuliner." : "Kelola resep kuliner yang Anda buat."}</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditId(null);
            setImageFile(null);
            setCurrentImageUrl("");
            setFormData({
        name: "", description: "", ingredients: "", steps: "",
        categoryId: categories[0] ? String(categories[0].id) : "",
        regionId: regions[0] ? String(regions[0].id) : ""
      });
          }}
          className="bg-terracotta text-white px-5 py-2.5 rounded-lg font-medium hover:bg-dark-brown transition"
        >
          {showForm ? "Tutup Form" : "+ Tambah Kuliner"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
          <div className="p-6 bg-gray-50/50 border-b border-gray-100">
            <h3 className="font-bold text-dark-brown">{editId ? "Edit Kuliner" : "Tambah Kuliner Baru"}</h3>
          </div>
          <div className="p-6">
            <form className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2"><label className="block text-sm font-medium mb-1.5">Nama Kuliner</label><input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full border rounded-lg px-4 py-2.5" /></div>
              <div className="md:col-span-2"><label className="block text-sm font-medium mb-1.5">Deskripsi</label><textarea required rows={3} value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full border rounded-lg px-4 py-2.5" /></div>
              <div className="md:col-span-2"><label className="block text-sm font-medium mb-1.5">Bahan-bahan</label><textarea required rows={3} value={formData.ingredients} onChange={(e) => setFormData({...formData, ingredients: e.target.value})} className="w-full border rounded-lg px-4 py-2.5" /></div>
              <div className="md:col-span-2"><label className="block text-sm font-medium mb-1.5">Cara Pembuatan</label><textarea required rows={4} value={formData.steps} onChange={(e) => setFormData({...formData, steps: e.target.value})} className="w-full border rounded-lg px-4 py-2.5" /></div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1.5">
                  Foto Kuliner {editId && "(Biarkan kosong jika tidak diubah)"}
                </label>
                {editId && currentImageUrl && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-500 mb-2">Foto yang saat ini tersimpan:</p>
                    <img
                      src={currentImageUrl}
                      alt="Foto kuliner saat ini"
                      className="w-40 h-32 object-cover rounded-lg border border-gray-200"
                    />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full border rounded-lg px-4 py-2.5 bg-gray-50"
                />
                {editId && !currentImageUrl && (
                  <p className="text-xs text-amber-700 mt-2">
                    URL foto lama tidak ditemukan pada data yang dimuat.
                  </p>
                )}
              </div>
              <div><label className="block text-sm font-medium mb-1.5">Kategori</label><select required value={formData.categoryId} onChange={(e) => setFormData({...formData, categoryId: e.target.value})} className="w-full border rounded-lg px-4 py-2.5"><option value="" disabled>Pilih Kategori</option>{categories.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}</select></div>
              <div><label className="block text-sm font-medium mb-1.5">Wilayah</label><select required value={formData.regionId} onChange={(e) => setFormData({...formData, regionId: e.target.value})} className="w-full border rounded-lg px-4 py-2.5"><option value="" disabled>Pilih Wilayah</option>{regions.map(r => <option key={r.id} value={String(r.id)}>{r.name}</option>)}</select></div>

              <div className="md:col-span-2 flex justify-end gap-3 mt-2">
                <button type="button" onClick={() => { setShowForm(false); setEditId(null); setImageFile(null); setCurrentImageUrl(""); }} className="px-6 py-2.5 rounded-lg font-medium border border-gray-300 hover:bg-gray-50">Batal</button>

                {isAdmin ? (
                  <button type="button" onClick={(e) => handleSubmit(e, false)} className="bg-terracotta text-white px-6 py-2.5 rounded-lg font-medium hover:bg-dark-brown">Simpan Data</button>
                ) : (
                  <>
                    <button type="button" onClick={(e) => handleSubmit(e, false)} className="bg-gray-200 text-gray-800 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-300">Simpan Draft</button>
                    <button type="button" onClick={(e) => handleSubmit(e, true)} className="bg-terracotta text-white px-6 py-2.5 rounded-lg font-medium hover:bg-dark-brown shadow-sm">Simpan & Ajukan</button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="mb-4 grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="relative min-w-0 md:col-span-2 xl:col-span-1">
          <label htmlFor="culinary-search" className="sr-only">Cari kuliner</label>
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true">⌕</span>
          <input
            id="culinary-search"
            type="search"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            placeholder="Cari kuliner..."
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-dark-brown outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/15"
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="filter-category" className="sr-only">Filter kategori</label>
          <select
            id="filter-category"
            value={filterCategory}
            onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-dark-brown outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/15"
          >
            <option value="">Semua Kategori</option>
            {categories.map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="filter-region" className="sr-only">Filter wilayah</label>
          <select
            id="filter-region"
            value={filterRegion}
            onChange={(e) => { setFilterRegion(e.target.value); setCurrentPage(1); }}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-dark-brown outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/15"
          >
            <option value="">Semua Wilayah</option>
            {regions.map((region) => <option key={region.id} value={String(region.id)}>{region.name}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="filter-status" className="sr-only">Filter status</label>
          <select
            id="filter-status"
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-dark-brown outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/15"
          >
            <option value="">Semua Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-[#ebe5dc] bg-white shadow-[0_8px_28px_rgba(68,53,46,0.045)]">
        <div className="flex flex-col gap-2 border-b border-[#f0ece6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-semibold text-[#49382f]">Daftar Kuliner</h2><p className="mt-0.5 text-xs text-[#8a8179]">Kelola informasi, status, dan tindakan setiap kuliner.</p></div>
          <span className="w-fit rounded-full bg-[#f7f3eb] px-3 py-1 text-xs font-medium text-[#80634d]">{pagination.total} data</span>
        </div>
        {loading ? <p className="p-10 text-center text-sm text-gray-500">Memuat data...</p> : items.length === 0 ? (
          <div className="px-5 py-14 text-center"><div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f8f5ef] text-xl text-[#9b4935]">⌕</div><p className="font-medium text-[#51443b]">Belum ada data kuliner</p><p className="mt-1 text-sm text-gray-500">{searchTerm || filterCategory || filterRegion || filterStatus ? "Tidak ada kuliner yang sesuai dengan pencarian atau filter." : "Data kuliner yang ditambahkan akan muncul di sini."}</p></div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[760px] text-left">
                <thead><tr className="bg-[#fbfaf7] text-[11px] font-semibold uppercase tracking-[0.07em] text-[#81766d]"><th className="px-5 py-3.5">Kuliner</th><th className="px-4 py-3.5">Kategori & wilayah</th><th className="px-4 py-3.5">Status</th><th className="px-5 py-3.5 text-right">Aksi</th></tr></thead>
                <tbody>{items.map((item) => {
                  const image = item.imageUrl || item.image_url;
                  const statusTone = item.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : item.status === "REJECTED" ? "bg-red-50 text-red-700 ring-red-100" : item.status === "DRAFT" ? "bg-slate-100 text-slate-600 ring-slate-200" : "bg-amber-50 text-amber-700 ring-amber-100";
                  return <tr key={item.id} className="border-t border-[#f1eee9] transition-colors hover:bg-[#fdfbf8]">
                    <td className="px-5 py-3.5"><div className="flex min-w-0 items-center gap-3">{image ? <img src={image} alt="" loading="lazy" className="h-12 w-14 shrink-0 rounded-xl border border-[#eee8df] object-cover bg-[#f8f5ef]" /> : <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl bg-[#f8f5ef] text-lg">🍲</div>}<div className="min-w-0"><p className="truncate text-sm font-semibold text-[#49382f]">{item.name}</p><p className="mt-0.5 line-clamp-1 text-xs text-[#91877e]">{item.description || "Belum ada deskripsi"}</p></div></div></td>
                    <td className="px-4 py-3.5"><p className="text-sm text-[#594b42]">{item.category?.name || "-"}</p><p className="mt-0.5 text-xs text-[#958b82]">{item.region?.name || item.regionName || "Wilayah belum tersedia"}</p></td>
                    <td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide ring-1 ring-inset ${statusTone}`}>{item.status}</span>
                      {!isAdmin && item.status === "REJECTED" && <div className="mt-2 max-w-xs rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-800"><p className="mb-1 font-semibold">Catatan Penolakan Aktif:</p><p className="whitespace-pre-wrap">{item.rejectionReason || "Belum ada catatan penolakan dari Admin."}</p></div>}
                      {!isAdmin && Array.isArray(item.moderationHistory) && item.moderationHistory.length > 0 && <details className="mt-2 max-w-xs rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700"><summary className="cursor-pointer font-semibold">Riwayat Moderasi ({item.moderationHistory.length})</summary><div className="mt-2 space-y-2">{item.moderationHistory.map((entry: any) => <div key={entry.id} className="border-t border-gray-200 pt-2"><p className="font-semibold">{({ REJECTED: "Ditolak", APPROVED: "Disetujui", RESUBMITTED: "Diajukan ulang", SUBMITTED: "Diajukan" } as Record<string, string>)[entry.action] || entry.action}</p><p className="text-gray-500">{new Date(entry.createdAt).toLocaleString("id-ID")}{entry.actor?.name ? ` · ${entry.actor.name}` : ""}</p>{entry.reason && <p className="mt-1 whitespace-pre-wrap">Catatan: {entry.reason}</p>}</div>)}</div></details>}
                    </td>
                    <td className="px-5 py-3.5"><div className="flex items-center justify-end gap-1.5">
                      {isAdmin && item.status === "PENDING" && <><AdminActionButton label="Setujui dan publikasikan" icon="check" tone="success" onClick={() => handleStatusChange(item.id, "PUBLISHED")} /><AdminActionButton label="Tolak pengajuan" icon="close" tone="warning" onClick={() => handleStatusChange(item.id, "REJECTED")} /></>}
                      {isAdmin && item.status === "PUBLISHED" && <AdminActionButton label={item.isFeatured ? "Batalkan unggulan" : "Jadikan unggulan"} icon={item.isFeatured ? "star-off" : "star"} tone="warning" onClick={() => handleFeature(item.id, item.isFeatured)} />}
                      {!isAdmin && item.status === "DRAFT" && <AdminActionButton label="Ajukan untuk publikasi" icon="send" tone="info" onClick={() => handleSubmitPublish(item.id)} />}
                      <AdminActionButton label="Edit kuliner" icon="edit" tone="info" onClick={() => handleEdit(item)} />
                      {isAdmin && <AdminActionButton label="Hapus kuliner" icon="delete" tone="danger" onClick={() => handleDelete(item.id)} />}
                    </div></td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <div className="space-y-3 p-3 xl:hidden">{items.map((item) => {
              const image = item.imageUrl || item.image_url;
              const statusTone = item.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : item.status === "REJECTED" ? "bg-red-50 text-red-700" : item.status === "DRAFT" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700";
              return <article key={item.id} className="rounded-xl border border-[#eee8df] bg-white p-3 shadow-[0_2px_10px_rgba(68,53,46,0.035)]">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {image ? <img src={image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover sm:h-16 sm:w-16" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#f8f5ef] text-xl sm:h-16 sm:w-16">🍲</div>}
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-sm font-semibold text-[#49382f]">{item.name}</h3>
                      <p className="mt-1 text-xs text-[#82776e]">{item.category?.name || "-"} · {item.region?.name || item.regionName || "Wilayah belum tersedia"}</p>
                      <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusTone}`}>{item.status}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    {isAdmin && item.status === "PENDING" && <><AdminActionButton label="Setujui dan publikasikan" icon="check" tone="success" onClick={() => handleStatusChange(item.id, "PUBLISHED")} /><AdminActionButton label="Tolak pengajuan" icon="close" tone="warning" onClick={() => handleStatusChange(item.id, "REJECTED")} /></>}
                    {isAdmin && item.status === "PUBLISHED" && <AdminActionButton label={item.isFeatured ? "Batalkan unggulan" : "Jadikan unggulan"} icon={item.isFeatured ? "star-off" : "star"} tone="warning" onClick={() => handleFeature(item.id, item.isFeatured)} />}
                    {!isAdmin && item.status === "DRAFT" && <AdminActionButton label="Ajukan untuk publikasi" icon="send" tone="info" onClick={() => handleSubmitPublish(item.id)} />}
                    <AdminActionButton label="Edit kuliner" icon="edit" tone="info" onClick={() => handleEdit(item)} />
                    {isAdmin && <AdminActionButton label="Hapus kuliner" icon="delete" tone="danger" onClick={() => handleDelete(item.id)} />}
                  </div>
                </div>
                {!isAdmin && item.status === "REJECTED" && <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-800">{item.rejectionReason || "Belum ada catatan penolakan dari Admin."}</p>}
                {!isAdmin && Array.isArray(item.moderationHistory) && item.moderationHistory.length > 0 && <details className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700"><summary className="cursor-pointer font-semibold">Riwayat Moderasi ({item.moderationHistory.length})</summary><div className="mt-2 space-y-2">{item.moderationHistory.map((entry: any) => <div key={entry.id} className="border-t border-gray-200 pt-2"><p className="font-semibold">{({ REJECTED: "Ditolak", APPROVED: "Disetujui", RESUBMITTED: "Diajukan ulang", SUBMITTED: "Diajukan" } as Record<string, string>)[entry.action] || entry.action}</p><p className="text-gray-500">{new Date(entry.createdAt).toLocaleString("id-ID")}{entry.actor?.name ? ` · ${entry.actor.name}` : ""}</p>{entry.reason && <p className="mt-1 whitespace-pre-wrap">Catatan: {entry.reason}</p>}</div>)}</div></details>}
              </article>;
            })}</div>
          </>
        )}
        <div className="flex flex-col gap-3 border-t border-[#f0ece6] bg-[#fdfcf9] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 text-sm text-gray-500 sm:flex-row sm:items-center sm:gap-4"><label className="flex items-center gap-2"><span>Data per halaman</span><select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }} className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-dark-brown outline-none focus:border-terracotta">{[5, 10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select></label><span>{pagination.total === 0 ? "Menampilkan 0 dari 0 data" : `Menampilkan ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} dari ${pagination.total} data`}</span></div>
          <div className="flex items-center justify-between gap-1 sm:justify-end"><span className="mr-2 text-xs text-gray-500 sm:hidden">Halaman {pagination.totalPages ? pagination.page : 0}/{pagination.totalPages}</span>
            <button type="button" aria-label="Halaman pertama" title="Halaman pertama" disabled={pagination.page <= 1 || loading} onClick={() => setCurrentPage(1)} className="rounded-lg border border-gray-200 px-3 py-2 text-lg leading-none text-dark-brown hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40">«</button>
            <button type="button" aria-label="Halaman sebelumnya" title="Halaman sebelumnya" disabled={pagination.page <= 1 || loading} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="rounded-lg border border-gray-200 px-3 py-2 text-lg leading-none text-dark-brown hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40">‹</button>
            <span className="hidden px-2 text-sm text-gray-600 sm:inline">Halaman {pagination.totalPages ? pagination.page : 0} dari {pagination.totalPages}</span>
            <button type="button" aria-label="Halaman selanjutnya" title="Halaman selanjutnya" disabled={!pagination.totalPages || pagination.page >= pagination.totalPages || loading} onClick={() => setCurrentPage((page) => Math.min(pagination.totalPages, page + 1))} className="rounded-lg border border-gray-200 px-3 py-2 text-lg leading-none text-dark-brown hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40">›</button>
            <button type="button" aria-label="Halaman terakhir" title="Halaman terakhir" disabled={!pagination.totalPages || pagination.page >= pagination.totalPages || loading} onClick={() => setCurrentPage(pagination.totalPages)} className="rounded-lg border border-gray-200 px-3 py-2 text-lg leading-none text-dark-brown hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40">»</button>
          </div>
        </div>
      </div>

      {isAdmin && rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="border-b border-gray-100 p-5">
              <h2 className="text-lg font-bold text-dark-brown">Tolak Pengajuan Kuliner</h2>
              <p className="mt-1 text-sm text-gray-500">{rejectTarget.name}</p>
            </div>
            <div className="p-5">
              <label htmlFor="rejection-reason" className="mb-2 block text-sm font-medium text-gray-700">
                Catatan / alasan penolakan <span className="text-red-600">*</span>
              </label>
              <textarea
                id="rejection-reason"
                rows={5}
                required
                maxLength={2000}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Jelaskan alasan pengajuan ditolak dan apa yang perlu diperbaiki oleh User..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-terracotta focus:outline-none focus:ring-1 focus:ring-terracotta"
              />
              <p className="mt-1 text-right text-xs text-gray-400">{rejectionReason.length}/2000 karakter</p>
            </div>
            <div className="flex justify-end gap-3 border-t border-gray-100 p-5">
              <button
                type="button"
                onClick={() => { setRejectTarget(null); setRejectionReason(""); }}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={!rejectionReason.trim()}
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Tolak Pengajuan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}