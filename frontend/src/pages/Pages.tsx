import { useEffect, useState } from "react";
import { api } from "../lib/api";
import ReactQuill from "react-quill-new"; // <-- Pakai library baru
import "react-quill-new/dist/quill.snow.css"; // <-- CSS baru

export function Pages() {
  const [pages, setPages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ title: "", slug: "", content: "" });
  const [editId, setEditId] = useState<number | null>(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const loadPages = () => {
    api.get("/pages").then((res) => setPages(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPages();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      if (editId) {
        await api.put(`/admin/pages/${editId}`, formData);
        setMsg({ type: "success", text: "Halaman berhasil diupdate!" });
      } else {
        await api.post("/admin/pages", formData);
        setMsg({ type: "success", text: "Halaman berhasil ditambahkan!" });
      }
      setFormData({ title: "", slug: "", content: "" });
      setEditId(null);
      loadPages();
    } catch (err: any) {
      setMsg({ type: "error", text: err.response?.data?.message || "Gagal menyimpan halaman" });
    }
  };

  const handleEdit = (page: any) => {
    setEditId(page.id);
    setFormData({ title: page.title, slug: page.slug, content: page.content });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Yakin ingin menghapus halaman ini?")) return;
    try {
      await api.delete(`/admin/pages/${id}`);
      loadPages();
    } catch (err) {
      alert("Gagal menghapus halaman");
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-terracotta">Kelola Halaman</h1>
        <p className="text-gray-500 mt-1">Tambah dan edit halaman statis website.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <div className="p-5 border-b border-gray-100 bg-gray-50/50">
          <h2 className="font-bold text-lg text-dark-brown">{editId ? "Edit Halaman" : "Tambah Halaman Baru"}</h2>
        </div>
        <div className="p-6">
          {msg.text && <div className={`p-3 mb-4 rounded-lg text-sm ${msg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{msg.text}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Judul Halaman</label>
                <input type="text" required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full border rounded-lg px-4 py-2" placeholder="Misal: Visi Misi" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Slug (URL)</label>
                <input type="text" required value={formData.slug} onChange={(e) => setFormData({...formData, slug: e.target.value})} className="w-full border rounded-lg px-4 py-2" placeholder="Misal: visi-misi" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Konten Halaman</label>
              <div className="bg-white">
                <ReactQuill 
                  theme="snow" 
                  value={formData.content} 
                  onChange={(value) => setFormData({...formData, content: value})} 
                  className="h-64 mb-12" 
                />
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <button type="submit" className="bg-terracotta text-white px-6 py-2 rounded-lg font-medium hover:bg-dark-brown transition">{editId ? "Update" : "Simpan"}</button>
              {editId && (
                <button type="button" onClick={() => { setEditId(null); setFormData({ title: "", slug: "", content: "" }); }} className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg font-medium hover:bg-gray-300 transition">Batal</button>
              )}
            </div>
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
                <th className="p-4 border-b">Judul</th>
                <th className="p-4 border-b">Slug</th>
                <th className="p-4 border-b text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-medium">{p.title}</td>
                  <td className="p-4 text-sm text-gray-600">/{p.slug}</td>
                  <td className="p-4 text-sm text-center flex gap-2 justify-center">
                    <button onClick={() => handleEdit(p)} className="text-blue-600 hover:underline font-medium">Edit</button>
                    <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:underline font-medium">Hapus</button>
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