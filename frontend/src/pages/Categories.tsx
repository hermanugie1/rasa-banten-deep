import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { AdminActionButton } from "../components/AdminActionButton";

export function Categories() {
  const [activeTab, setActiveTab] = useState<"kategori" | "wilayah">("kategori");
  const [categories, setCategories] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // State Form
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "", type: "kabupaten" });
  const [showForm, setShowForm] = useState(false);

  const loadData = () => {
    Promise.all([api.get("/categories"), api.get("/regions")])
      .then(([catRes, regRes]) => {
        setCategories(catRes.data);
        setRegions(regRes.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeTab === "kategori") {
        if (editId) {
          await api.put(`/admin/categories/${editId}`, formData);
        } else {
          await api.post("/admin/categories", formData);
        }
      } else {
        if (editId) {
          await api.put(`/admin/regions/${editId}`, formData);
        } else {
          await api.post("/admin/regions", formData);
        }
      }
      setShowForm(false);
      setEditId(null);
      setFormData({ name: "", description: "", type: "kabupaten" });
      loadData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Terjadi kesalahan");
    }
  };

  // PERBAIKAN: Menghapus parameter 'type' yang tidak terpakai
  const handleEdit = (item: any) => {
    setEditId(item.id);
    setFormData({
      name: item.name,
      description: item.description || "",
      type: item.type || "kabupaten"
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number, type: "kategori" | "wilayah") => {
    if (!window.confirm(`Yakin ingin menghapus ${type} ini?`)) return;
    try {
      if (type === "kategori") await api.delete(`/admin/categories/${id}`);
      else await api.delete(`/admin/regions/${id}`);
      loadData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Gagal menghapus data.");
    }
  };

  const currentData = activeTab === "kategori" ? categories : regions;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-terracotta">Kategori & Wilayah</h1>
        <p className="text-gray-500 mt-1">Kelola daftar jenis kuliner dan daerah asal.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-4 border-b border-gray-200 mb-6">
        <button
          onClick={() => { setActiveTab("kategori"); setShowForm(false); }}
          className={`pb-3 px-2 text-sm font-medium transition-colors ${activeTab === "kategori" ? "border-b-2 border-terracotta text-terracotta" : "text-gray-500 hover:text-gray-800"}`}
        >
          Daftar Kategori
        </button>
        <button
          onClick={() => { setActiveTab("wilayah"); setShowForm(false); }}
          className={`pb-3 px-2 text-sm font-medium transition-colors ${activeTab === "wilayah" ? "border-b-2 border-terracotta text-terracotta" : "text-gray-500 hover:text-gray-800"}`}
        >
          Daftar Wilayah
        </button>
      </div>

      {/* Konten */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h2 className="font-bold text-dark-brown capitalize">Data {activeTab}</h2>
          <button
            onClick={() => { setShowForm(!showForm); setEditId(null); setFormData({ name: "", description: "", type: "kabupaten" }); }}
            className="bg-terracotta text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-dark-brown transition shadow-sm"
          >
            {showForm ? "Batal" : `+ Tambah ${activeTab === "kategori" ? "Kategori" : "Wilayah"}`}
          </button>
        </div>

        {/* Form Input */}
        {showForm && (
          <div className="p-4 bg-gray-50 border-b border-gray-100">
            <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                <label className="block text-xs font-medium mb-1 text-gray-600">Nama</label>
                <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-terracotta focus:outline-none" placeholder="Nama..." />
              </div>

              {activeTab === "kategori" ? (
                <div className="flex-1 w-full">
                  <label className="block text-xs font-medium mb-1 text-gray-600">Deskripsi (Opsional)</label>
                  <input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-terracotta focus:outline-none" placeholder="Deskripsi singkat..." />
                </div>
              ) : (
                <div className="flex-1 w-full">
                  <label className="block text-xs font-medium mb-1 text-gray-600">Tipe</label>
                  <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-terracotta focus:outline-none">
                    <option value="kabupaten">Kabupaten</option>
                    <option value="kota">Kota</option>
                  </select>
                </div>
              )}

              <button type="submit" className="bg-terracotta text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-dark-brown transition h-[38px]">
                Simpan
              </button>
            </form>
          </div>
        )}

        {/* Tabel Data */}
        {loading ? (
          <p className="p-8 text-center text-gray-500">Memuat...</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="bg-white border-b text-xs text-gray-500">
                    <th className="p-4 font-semibold w-16">No</th>
                    <th className="p-4 font-semibold">Nama</th>
                    {activeTab === "wilayah" && <th className="p-4 font-semibold">Tipe</th>}
                    <th className="p-4 font-semibold text-center w-32">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {currentData.map((item, index) => (
                    <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="p-4 text-sm text-gray-500">{index + 1}</td>
                      <td className="p-4 font-medium text-dark-brown">{item.name}</td>
                      {activeTab === "wilayah" && <td className="p-4 text-sm text-gray-600 capitalize">{item.type}</td>}
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <AdminActionButton label={`Edit ${activeTab} ${item.name}`} icon="edit" tone="info" onClick={() => handleEdit(item)} />
                          <AdminActionButton label={`Hapus ${activeTab} ${item.name}`} icon="delete" tone="danger" onClick={() => handleDelete(item.id, activeTab)} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {currentData.length === 0 && (
                    <tr>
                      <td colSpan={activeTab === "wilayah" ? 4 : 3} className="p-8 text-center text-gray-500">Belum ada data.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-3 xl:hidden">
              {currentData.map((item, index) => (
                <article key={item.id} className="rounded-xl border border-[#eee8df] bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{activeTab === "kategori" ? "Kategori" : "Wilayah"} {index + 1}</p>
                      <h3 className="mt-1 break-words font-semibold text-dark-brown">{item.name}</h3>
                      {activeTab === "wilayah" && <p className="mt-1 text-xs capitalize text-gray-500">{item.type}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <AdminActionButton label={`Edit ${activeTab} ${item.name}`} icon="edit" tone="info" onClick={() => handleEdit(item)} />
                      <AdminActionButton label={`Hapus ${activeTab} ${item.name}`} icon="delete" tone="danger" onClick={() => handleDelete(item.id, activeTab)} />
                    </div>
                  </div>
                </article>
              ))}
              {currentData.length === 0 && <p className="p-6 text-center text-sm text-gray-500">Belum ada data.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
