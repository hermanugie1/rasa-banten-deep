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
    <div className="min-h-screen flex flex-col">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            {settings.site_logo ? (
              <img src={settings.site_logo} alt="Logo" className="w-8 h-8 object-contain" />
            ) : (
              <span className="text-2xl">🍲</span>
            )}
            <span className="font-serif text-xl text-terracotta font-bold">{settings.site_name}</span>
          </Link>
          
          <nav className="flex items-center gap-6 text-sm font-medium">
            {/* Render Menu Dinamis */}
            {menus.map((menu) => (
              <Link key={menu.id} to={menu.path} className="hover:text-terracotta transition-colors">
                {menu.label}
              </Link>
            ))}
            
            {user ? (
              <Link to="/dashboard" className="bg-terracotta text-white px-4 py-2 rounded-lg hover:opacity-80 transition ml-2">Dashboard</Link>
            ) : (
              <Link to="/login" className="border border-terracotta text-terracotta px-4 py-2 rounded-lg hover:bg-terracotta hover:text-white transition ml-2">Masuk</Link>
            )}
          </nav>
        </div>
      </header>
      
      <main className="flex-1"><Outlet /></main>
      
      <footer className="bg-dark-brown text-ivory text-center py-6 text-sm">
        © {new Date().getFullYear()} {settings.site_name} — {settings.footer_text}
      </footer>
    </div>
  );
}