import { Link, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

export function Layout() {
  const [user, setUser] = useState<any>(null);
  const [menus, setMenus] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({ 
    site_name: "RASA BANTEN", 
    site_logo: "",
    color_primary: "#9B4935",
    color_dark: "#603B2C",
    color_accent: "#C49A54",
    footer_text: "Melestarikan Rasa, Mengenalkan Budaya." 
  });
  const navigate = useNavigate();

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) setUser(JSON.parse(savedUser));
    else setUser(null);
    
    // Ambil setting & menu dari database
    api.get("/settings").then(res => setSettings((prev: any) => ({...prev, ...res.data}))).catch(() => {});
    api.get("/menus").then(res => setMenus(res.data)).catch(() => {});
  }, [navigate]);

  // Suntikkan warna ke CSS Variables
  useEffect(() => {
    if (settings.color_primary) document.documentElement.style.setProperty('--color-terracotta', settings.color_primary);
    if (settings.color_dark) document.documentElement.style.setProperty('--color-dark-brown', settings.color_dark);
    if (settings.color_accent) document.documentElement.style.setProperty('--color-gold', settings.color_accent);
  }, [settings]);

  return (
    // PERBAIKAN: Tambah overflow-x-hidden agar tidak ada scroll horizontal
    <div className="min-h-screen flex flex-col w-full overflow-x-hidden">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        
        {/* PERBAIKAN: flex-col untuk HP, md:flex-row untuk desktop */}
        <div className="max-w-6xl mx-auto px-4 py-3 md:py-4 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-0">
          
          <Link to="/" className="flex items-center gap-2">
            {settings.site_logo ? (
              <img src={settings.site_logo} alt="Logo" className="w-8 h-8 object-contain" />
            ) : (
              <span className="text-2xl">🍲</span>
            )}
            <span className="font-serif text-xl text-terracotta font-bold">{settings.site_name}</span>
          </Link>
          
          {/* PERBAIKAN: flex-wrap agar menu turun ke bawah jika layar sempit, gap lebih kecil di HP */}
          <nav className="flex flex-wrap items-center justify-center gap-3 md:gap-6 text-xs md:text-sm font-medium w-full md:w-auto">
            {/* Render Menu Dinamis */}
            {menus.map((menu) => (
              <Link key={menu.id} to={menu.path} className="hover:text-terracotta transition-colors">
                {menu.label}
              </Link>
            ))}
            
            {user ? (
              <Link to="/dashboard" className="bg-terracotta text-white px-3 py-1.5 md:px-4 md:py-2 rounded-lg hover:opacity-80 transition">
                Dashboard
              </Link>
            ) : (
              <Link to="/login" className="border border-terracotta text-terracotta px-3 py-1.5 md:px-4 md:py-2 rounded-lg hover:bg-terracotta hover:text-white transition">
                Masuk
              </Link>
            )}
          </nav>
        </div>
      </header>
      
      <main className="flex-1 w-full"><Outlet /></main>
      
      <footer className="bg-dark-brown text-ivory text-center py-6 text-xs md:text-sm px-4">
        © {new Date().getFullYear()} {settings.site_name} — {settings.footer_text}
      </footer>
    </div>
  );
}