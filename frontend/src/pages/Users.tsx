import { useEffect, useState } from "react";
import { api } from "../lib/api";

export function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const loadUsers = () => {
    api.get("/admin/users")
      .then((res) => setUsers(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
    loadUsers();
  }, []);

  const handleRoleChange = async (id: number, currentRole: string) => {
    const newRole = currentRole === "SUPER_ADMIN" ? "USER" : "SUPER_ADMIN";
    if (!window.confirm(`Yakin ingin mengubah role pengguna ini menjadi ${newRole}?`)) return;

    try {
      await api.patch(`/admin/users/${id}/role`, { roleName: newRole });
      loadUsers();
    } catch (err) {
      alert("Gagal mengubah role");
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Yakin ingin menghapus pengguna ini secara permanen?")) return;
    try {
      await api.delete(`/admin/users/${id}`);
      loadUsers();
    } catch (err) {
      alert("Gagal menghapus pengguna");
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-terracotta">Kelola Pengguna</h1>
        <p className="text-gray-500 mt-1">Lihat daftar akun yang terdaftar, ubah hak akses, atau hapus akun.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-gray-500">Memuat data pengguna...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-sm text-gray-600">
                  <th className="p-4 border-b">Nama</th>
                  <th className="p-4 border-b">Email</th>
                  <th className="p-4 border-b">Role</th>
                  <th className="p-4 border-b">Terdaftar</th>
                  <th className="p-4 border-b text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b hover:bg-gray-50">
                    <td className="p-4 font-medium">{u.name}</td>
                    <td className="p-4 text-sm text-gray-600">{u.email}</td>
                    <td className="p-4 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.role.name === "SUPER_ADMIN" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700"}`}>
                        {u.role.name}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-500">
                      {new Date(u.createdAt).toLocaleDateString("id-ID")}
                    </td>
                    <td className="p-4 text-sm flex gap-3 justify-center">
                      {/* Jangan biarkan admin menghapus dirinya sendiri */}
                      {currentUser?.id !== u.id ? (
                        <>
                          <button 
                            onClick={() => handleRoleChange(u.id, u.role.name)} 
                            className="text-blue-600 hover:underline font-medium"
                          >
                            Ubah Role
                          </button>
                          <button 
                            onClick={() => handleDelete(u.id)} 
                            className="text-red-600 hover:underline font-medium"
                          >
                            Hapus
                          </button>
                        </>
                      ) : (
                        <span className="text-gray-400 italic text-xs">Akun Anda</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}