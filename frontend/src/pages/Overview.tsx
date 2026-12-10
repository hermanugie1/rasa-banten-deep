import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

export function Overview() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({
    totalCulinary: 0,
    totalUsers: 0,
    totalPending: 0,
    totalCategories: 0
  });
  const [pendingRevisions, setPendingRevisions] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    const currentUser = savedUser ? JSON.parse(savedUser) : null;
    if (currentUser) setUser(currentUser);

    const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
    const statsRequest = isSuperAdmin
      ? api.get("/admin/stats")
      : api.get("/user/stats");

    Promise.allSettled([
      statsRequest,
      isSuperAdmin
        ? api.get("/admin/culinary-revisions", { params: { status: "PENDING" } })
        : Promise.resolve(null)
    ]).then(([statsResult, revisionsResult]) => {
      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value.data);
        if (!isSuperAdmin) {
          setPendingRevisions(statsResult.value.data.pendingRevisions ?? 0);
        }
      } else {
        console.error("Gagal memuat statistik dashboard:", statsResult.reason);
      }

      if (isSuperAdmin && revisionsResult.status === "fulfilled") {
        const rows = revisionsResult.value?.data;
        setPendingRevisions(Array.isArray(rows) ? rows.length : 0);
      } else if (isSuperAdmin && revisionsResult.status === "rejected") {
        console.error("Gagal memuat antrean revisi:", revisionsResult.reason);
      }
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center py-20 text-gray-500">Memuat data statistik...</p>;

  // Data Card (Kotak Statistik)
  const statCards = [
    { title: "Total Kuliner", value: stats.totalCulinary, icon: "🍲", color: "bg-terracotta", revision: false },
    { title: "Menunggu Persetujuan", value: stats.totalPending, icon: "⏳", color: "bg-yellow-500", revision: false },
    { title: "Revisi Menunggu", value: pendingRevisions, icon: "📝", color: "bg-orange-500", revision: true },
    { title: "Total Kategori", value: stats.totalCategories, icon: "📁", color: "bg-blue-500", revision: false },
    ...(user?.role === "SUPER_ADMIN"
      ? [{ title: "Total Pengguna", value: stats.totalUsers, icon: "👥", color: "bg-green-600", revision: false }]
      : []),
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Sapaan */}
      <div className="mb-10">
        <h1 className="text-3xl font-serif font-bold text-terracotta">Halo, {user?.name}! 👋</h1>
        <p className="text-gray-500 mt-2">Selamat datang kembali di Dashboard Rasa Banten. Berikut adalah ringkasan hari ini.</p>
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-10">
        {statCards.map((card, index) => (
          <div key={index} title={card.revision ? "Antrean revisi berdasarkan maksimum 100 data yang dikembalikan API." : undefined} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl text-white ${card.color}`}>
              {card.icon}
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{card.title}</p>
              <h3 className="text-3xl font-bold text-gray-800">{card.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Tombol Aksi Cepat */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold text-dark-brown mb-4">Aksi Cepat</h2>
        <div className="flex gap-4 flex-wrap">
          <Link to="/dashboard/culinary" className="bg-terracotta text-white px-6 py-3 rounded-xl font-medium hover:bg-dark-brown transition">
            + Tambah Kuliner Baru
          </Link>
          {user?.role === "SUPER_ADMIN" && stats.totalPending > 0 && (
            <Link to="/dashboard/culinary" className="bg-yellow-100 text-yellow-700 px-6 py-3 rounded-xl font-medium hover:bg-yellow-200 transition">
              ⚠️ Ada {stats.totalPending} konten menunggu persetujuan
            </Link>
          )}
          {user?.role === "SUPER_ADMIN" && pendingRevisions > 0 && (
            <Link to="/dashboard/culinary?view=revisions" className="bg-orange-100 text-orange-800 px-6 py-3 rounded-xl font-medium hover:bg-orange-200 transition">
              📝 Tinjau {pendingRevisions} revisi kuliner
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
