import { useEffect, useState } from "react";
import { api } from "../lib/api";

export function Menus() {
  const [menus, setMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ label: "", path: "", order: "1" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const loadMenus = () => {
    api.get("/menus").then((res) => setMenus(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMenus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      await api.post("/admin/menus", formData);
      setMsg({ type: "success", text: "Menu berhasil ditambahkan!" });
      setFormData({ label: "", path: "", order: "1" });
      loadMenus();
    } catch (err: any) {
      setMsg({ type: "error", text: err.response?.data?.message || "Gagal menambah menu" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Yakin ingin menghapus menu ini?")) return;
    try {
      await api.delete(`/admin/menus/${id}`);
      loadMenus();
    } catch (err) {
      alert("Gagal menghapus menu");
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-terracotta">Kelola Menu Navigasi</h1>
        <p className="text-gray-500 mt-1">Atur menu apa saja yang muncul di bagian atas website.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="p-5 border-b border-gray-100 bg-gray-50/50">
          <h2 className="font-bold text-lg text-dark-brown">Tambah Menu Baru</h2>
        </div>
        <div className="p-6">
          {msg.text && <div className={`p-3 mb-4 rounded-lg text-sm ${msg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{msg.text}</div>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-1">Nama Menu</label>
              <input type="text" required value={formData.label} onChange={(e) => setFormData({...formData, label: e.target.value})} className="w-full border rounded-lg px-4 py-2" placeholder="Misal: Galeri" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Link URL (Path)</label>
              <input type="text" required value={formData.path} onChange={(e) => setFormData({...formData, path: e.target.value})} className="w-full border rounded-lg px-4 py-2" placeholder="/galeri" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Urutan</label>
              <input type="number" required value={formData.order} onChange={(e) => setFormData({...formData, order: e.target.value})} className="w-full border rounded-lg px-4 py-2" />
            </div>
            <button type="submit" className="bg-terracotta text-white px-6 py-2 rounded-lg font-medium hover:bg-dark-brown transition h-10">Tambah</button>
          </form>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-gray-500">Memuat data...</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-sm text-gray-600">
                <th className="p-4 border-b">Urutan</th>
                <th className="p-4 border-b">Nama Menu</th>
                <th className="p-4 border-b">Link (Path)</th>
                <th className="p-4 border-b text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {menus.map((m) => (
                <tr key={m.id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-medium">{m.order}</td>
                  <td className="p-4 font-medium">{m.label}</td>
                  <td className="p-4 text-sm text-gray-600">{m.path}</td>
                  <td className="p-4 text-sm text-center">
                    <button onClick={() => handleDelete(m.id)} className="text-red-600 hover:underline font-medium">Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}