import { useState, useEffect } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { logoutUser } from "../lib/api";

export function AdminLayout() {
  const [user, setUser] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      navigate("/login");
    } else {
      setUser(JSON.parse(savedUser));
    }
  }, [navigate]);

  const handleLogout = async () => {
    await logoutUser();
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (!user) return null;

  // ==========================================
  // MENU DASAR (Semua Role Bisa Melihat)
  // ==========================================
  const menuItems = [
    { name: "Ringkasan", path: "/dashboard", icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
    )},
    { name: "Data Kuliner", path: "/dashboard/culinary", icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
    )},
    { name: "Pengaturan", path: "/dashboard/settings", icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
    )},
  ];

  // ==========================================
  // MENU TAMBAHAN (Hanya SUPER ADMIN)
  // ==========================================
  if (user.role === "SUPER_ADMIN") {
    menuItems.splice(2, 0, // Sisipkan sebelum menu Pengaturan
      { name: "Revisi Kuliner", path: "/dashboard/culinary?view=revisions", icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      )},
      { name: "Kategori & Wilayah", path: "/dashboard/categories", icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
      )},
      { name: "Menu Navigasi", path: "/dashboard/menus", icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" /></svg>
      )},
      { name: "Halaman Web", path: "/dashboard/pages", icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
      )},
      { name: "Kelola Pengguna", path: "/dashboard/users", icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
      )}
    );
  } else {
    menuItems.splice(2, 0, {
      name: "Riwayat Revisi",
      path: "/dashboard/culinary?view=my-revisions",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      )
    });
  }

  return (
    <div className="min-h-screen flex bg-[#fbfaf8] font-sans text-[#44352e]">
      
      {/* SIDEBAR */}
      <aside className={`fixed min-[900px]:static inset-y-0 left-0 z-50 w-[248px] min-[900px]:w-[260px] min-[900px]:shrink-0 bg-[#fbfaf8] border-r border-[#e9e3da] transform ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} min-[900px]:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col`}>
        
        {/* Header Sidebar (Logo) */}
        <div className="h-[72px] flex items-center px-6 mb-2">
          <Link to="/" className="flex items-center gap-2 group">
            <span className="text-2xl group-hover:rotate-12 transition-transform">🍲</span>
            <span className="font-semibold text-gray-900 tracking-tight text-lg">RASA BANTEN</span>
          </Link>
        </div>

        {/* Tombol New (Khusus Admin) */}
        <div className="px-4 mb-5">
          <Link 
            to="/dashboard/culinary" 
            className="flex items-center gap-2 w-full bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2.5 rounded-xl font-medium transition-colors text-sm"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Tambah Kuliner
          </Link>
        </div>

        {/* Menu Navigasi */}
        <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = item.path.includes("?") ? `${location.pathname}${location.search}` === item.path : location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive 
                    ? "bg-[#efe8df] text-[#603b2c]" 
                    : "text-gray-600 hover:bg-[#f1ede7] hover:text-[#603b2c]"
                }`}
                onClick={() => setIsSidebarOpen(false)}
              >
                <div className={`${isActive ? "text-gray-900" : "text-gray-400"}`}>
                  {item.icon}
                </div>
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Profil & Logout (Bawah) */}
        <div className="p-4 mt-auto border-t border-[#e9e3da]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-terracotta text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                {user.name.charAt(0)}
              </div>
              <div className="truncate">
                <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.role.replace("_", " ")}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors p-2" title="Keluar">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </aside>

      {/* AREA KONTEN (KANAN) */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Topbar (Mobile) */}
        <header className="min-[900px]:hidden bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label={isSidebarOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={isSidebarOpen}
            className="text-gray-600 p-2 hover:bg-gray-100 rounded-lg"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span className="font-semibold text-gray-800">RASA BANTEN</span>
          <div className="w-10"></div>
        </header>

        {/* Konten Halaman */}
        <main className="flex-1 min-w-0 overflow-x-hidden overflow-y-auto p-5 sm:p-6 min-[900px]:p-8 xl:p-9 bg-[#fbfaf8]">
          <div className="mx-auto w-full min-w-0 max-w-[1600px]"><Outlet /></div>
        </main>
      </div>
      
      {/* Overlay saat sidebar dibuka di HP */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-40 min-[900px]:hidden backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>
      )}
    </div>
  );
}