import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { AdminActionButton } from "../components/AdminActionButton";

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

      <div className="overflow-hidden rounded-2xl border border-[#ebe5dc] bg-white shadow-[0_8px_28px_rgba(68,53,46,0.045)]">
        {loading ? (
          <p className="p-8 text-center text-gray-500">Memuat data pengguna...</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="bg-[#fbfaf7] text-xs uppercase tracking-wide text-[#81766d]">
                    <th className="p-4 border-b">Nama</th>
                    <th className="p-4 border-b">Email</th>
                    <th className="p-4 border-b">Role</th>
                    <th className="p-4 border-b">Terdaftar</th>
                    <th className="p-4 border-b text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-[#f1eee9] transition-colors hover:bg-[#fdfbf8]">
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
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Jangan biarkan admin menghapus dirinya sendiri */}
                          {currentUser?.id !== u.id ? (
                            <>
                              <AdminActionButton label={`Ubah role ${u.name}`} icon="shield" tone="info" onClick={() => handleRoleChange(u.id, u.role.name)} />
                              <AdminActionButton label={`Hapus pengguna ${u.name}`} icon="delete" tone="danger" onClick={() => handleDelete(u.id)} />
                            </>
                          ) : (
                            <span className="text-gray-400 italic text-xs">Akun Anda</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-3 xl:hidden">
              {users.map((u) => (
                <article key={u.id} className="rounded-xl border border-[#eee8df] bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-[#49382f]">{u.name}</h3>
                      <p className="mt-1 break-all text-sm text-gray-600">{u.email}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${u.role.name === "SUPER_ADMIN" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700"}`}>{u.role.name}</span>
                        <span className="text-xs text-gray-500">{new Date(u.createdAt).toLocaleDateString("id-ID")}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {currentUser?.id !== u.id ? (
                        <>
                          <AdminActionButton label={`Ubah role ${u.name}`} icon="shield" tone="info" onClick={() => handleRoleChange(u.id, u.role.name)} />
                          <AdminActionButton label={`Hapus pengguna ${u.name}`} icon="delete" tone="danger" onClick={() => handleDelete(u.id)} />
                        </>
                      ) : <span className="text-xs italic text-gray-400">Akun Anda</span>}
                    </div>
                  </div>
                </article>
              ))}
              {users.length === 0 && <p className="p-6 text-center text-sm text-gray-500">Belum ada pengguna.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
