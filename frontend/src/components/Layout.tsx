import { Link, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

export function Layout() {
  const [user, setUser] = useState<any>(null);
  const [menus, setMenus] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false); // State Hamburger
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
    
    api.get("/settings").then(res => setSettings((prev: any) => ({...prev, ...res.data}))).catch(() => {});
    api.get("/menus").then(res => setMenus(res.data)).catch(() => {});
  }, [navigate]);

  useEffect(() => {
    if (settings.color_primary) document.documentElement.style.setProperty('--color-terracotta', settings.color_primary);
    if (settings.color_dark) document.documentElement.style.setProperty('--color-dark-brown', settings.color_dark);
    if (settings.color_accent) document.documentElement.style.setProperty('--color-gold', settings.color_accent);
  }, [settings]);

  return (
    <div className="min-h-screen flex flex-col w-full overflow-x-hidden">
      
      {/* HEADER & NAVBAR */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 md:py-4 flex items-center justify-between">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            {settings.site_logo ? (
              <img src={settings.site_logo} alt="Logo" className="w-8 h-8 object-contain" />
            ) : (
              <span className="text-2xl">🍲</span>
            )}
            <span className="font-serif text-xl text-terracotta font-bold">{settings.site_name}</span>
          </Link>

          {/* MENU DESKTOP */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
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

          {/* TOMBOL HAMBURGER (MOBILE) */}
          <button 
            className="md:hidden text-gray-700 p-2 focus:outline-none z-50"
            onClick={() => setIsOpen(!isOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* OVERLAY: Menutupi layar jika menu terbuka, klik overlay untuk menutup menu */}
        {isOpen && (
          <div 
            className="fixed inset-0 bg-black/20 z-40 md:hidden backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          ></div>
        )}

        {/* MENU MOBILE */}
        {isOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 absolute w-full shadow-lg z-50">
            <div className="flex flex-col px-4 py-4 space-y-4 text-sm font-medium">
              {menus.map((menu) => (
                <Link 
                  key={menu.id} 
                  to={menu.path} 
                  className="hover:text-terracotta transition-colors block"
                  onClick={() => setIsOpen(false)}
                >
                  {menu.label}
                </Link>
              ))}
              <hr className="border-gray-200" />
              {user ? (
                <Link 
                  to="/dashboard" 
                  className="bg-terracotta text-white px-4 py-2 rounded-lg text-center hover:opacity-80 transition"
                  onClick={() => setIsOpen(false)}
                >
                  Dashboard
                </Link>
              ) : (
                <Link 
                  to="/login" 
                  className="border border-terracotta text-terracotta px-4 py-2 rounded-lg text-center hover:bg-terracotta hover:text-white transition"
                  onClick={() => setIsOpen(false)}
                >
                  Masuk
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
      
      {/* KONTEN UTAMA */}
      <main className="flex-1 w-full"><Outlet /></main>
      
      {/* FOOTER */}
      <footer className="bg-dark-brown text-ivory text-center py-6 text-xs md:text-sm px-4">
        © {new Date().getFullYear()} {settings.site_name} — {settings.footer_text}
      </footer>
    </div>
  );
}