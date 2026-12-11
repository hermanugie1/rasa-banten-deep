import { Link, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, fetchPublicSettings } from "../lib/api";

type PublicMenu = { id:number; label:string; path:string; destinationType:"PAGE"|"CUSTOM_URL"|"NONE"; interactionType:"TOGGLE"|"NAVIGATE_AND_TOGGLE"|"NAVIGATE"; children?:PublicMenu[] };

function MenuDestination({ menu, className, onNavigate }: { menu:PublicMenu; className:string; onNavigate?:()=>void }) {
  if (menu.destinationType === "NONE" || menu.interactionType === "TOGGLE") return <span className={className}>{menu.label}</span>;
  const external = /^https?:\/\//i.test(menu.path);
  return external
    ? <a href={menu.path} target="_blank" rel="noreferrer" className={className} onClick={onNavigate}>{menu.label}</a>
    : <Link to={menu.path || "/"} className={className} onClick={onNavigate}>{menu.label}</Link>;
}

function DesktopMenuItem({ menu }: { menu:PublicMenu }) {
  const [open,setOpen] = useState(false);
  const hasChildren = !!menu.children?.length;
  return <div className="relative" onMouseEnter={()=>setOpen(true)} onMouseLeave={()=>setOpen(false)}>
    <div className="flex items-center gap-1">
      <MenuDestination menu={menu} className="rounded-lg px-2.5 py-2 hover:bg-[#f7f1e8] hover:text-terracotta transition-colors"/>
      {hasChildren && <button type="button" aria-label={`Buka submenu ${menu.label}`} aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="rounded p-1 text-gray-500 hover:bg-gray-100">⌄</button>}
    </div>
    {hasChildren && open && <div className="absolute left-0 top-full z-[60] min-w-56 rounded-xl border border-gray-100 bg-white p-2 shadow-xl">
      {menu.children!.map(child=><DesktopMenuItem key={child.id} menu={child}/>)}
    </div>}
  </div>;
}

function MobileMenuItem({ menu, close }: { menu:PublicMenu; close:()=>void }) {
  const [open,setOpen] = useState(false);
  const hasChildren = !!menu.children?.length;
  return <div className="border-b border-gray-100 last:border-0">
    <div className="flex items-center justify-between gap-2 py-2">
      {menu.destinationType === "NONE"
        ? <button type="button" onClick={()=>setOpen(v=>!v)} className="flex-1 text-left">{menu.label}</button>
        : <MenuDestination menu={menu} className="flex-1" onNavigate={close}/>}
      {hasChildren && <button type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label={`Buka submenu ${menu.label}`} className="rounded-lg px-3 py-1 text-gray-500 hover:bg-gray-100">{open?"−":"＋"}</button>}
    </div>
    {hasChildren && open && <div className="ml-3 border-l-2 border-[#eadbd1] pl-3"><div className="flex flex-col">{menu.children!.map(child=><MobileMenuItem key={child.id} menu={child} close={close}/>)}</div></div>}
  </div>;
}


export function Layout() {
  const [user, setUser] = useState<any>(null);
  const [menus, setMenus] = useState<PublicMenu[]>([]);
  const [isOpen, setIsOpen] = useState(false); // State Hamburger Menu
  const [showScrollTop, setShowScrollTop] = useState(false); // State Tombol Ke Atas
  
  const [settings, setSettings] = useState<any>({ 
    site_name: "RASA BANTEN", 
    site_logo: "",
    color_primary: "#9B4935",
    color_dark: "#603B2C",
    color_accent: "#C49A54",
    footer_text: "Melestarikan Rasa, Mengenalkan Budaya." 
  });
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) setUser(JSON.parse(savedUser));
    else setUser(null);
    
    fetchPublicSettings().then(data => setSettings((prev: any) => ({...prev, ...data}))).catch(() => {});
    api.get("/menus").then(res => setMenus(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (settings.color_primary) document.documentElement.style.setProperty('--color-terracotta', settings.color_primary);
    if (settings.color_dark) document.documentElement.style.setProperty('--color-dark-brown', settings.color_dark);
    if (settings.color_accent) document.documentElement.style.setProperty('--color-gold', settings.color_accent);
  }, [settings]);

  // EFEK UNTUK MENDETEKSI SCROLL
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col w-full overflow-x-hidden relative">
      
      {/* HEADER & NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-[#e9e0d5] bg-[#fbf9f5]/95 shadow-[0_8px_28px_rgba(64,45,32,0.06)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-5 sm:px-6 lg:px-8">
          {/* Identitas brand tetap berada di sisi kiri */}
          <Link to="/" className="flex items-center gap-2 group">
            {settings.site_logo ? (
              <img src={settings.site_logo} alt="Logo" className="w-8 h-8 object-contain" />
            ) : (
              <span className="text-2xl group-hover:rotate-12 transition-transform">🍲</span>
            )}
            <span className="font-sans text-lg md:text-xl font-extrabold tracking-tight text-terracotta">
              {settings.site_name}
            </span>
          </Link>

          {/* MENU DESKTOP */}
          <nav className="hidden lg:flex items-center gap-2 rounded-2xl border border-[#e8dccb] bg-[#f2eadf] px-3 py-2 text-sm font-semibold text-[#51443b] shadow-inner">
            {menus.map((menu) => <DesktopMenuItem key={menu.id} menu={menu} />)}
            
            {user ? (
              <Link to="/dashboard" className="ml-1 rounded-xl bg-terracotta px-5 py-2.5 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-dark-brown">Dashboard</Link>
            ) : (
              <Link to="/login" className="ml-1 rounded-xl border border-terracotta px-5 py-2.5 font-semibold text-terracotta transition hover:bg-terracotta hover:text-white">Masuk</Link>
            )}
          </nav>

          {/* TOMBOL HAMBURGER (MOBILE) */}
          <button 
            className="lg:hidden text-gray-700 p-2 focus:outline-none z-50"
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

        {/* OVERLAY KLIK DI LUAR */}
        {isOpen && (
          <div 
            className="fixed inset-0 bg-black/20 z-40 lg:hidden backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          ></div>
        )}

        {/* MENU MOBILE */}
        {isOpen && (
          <div className="lg:hidden bg-white border-t border-gray-100 absolute w-full shadow-lg z-50">
            <div className="flex max-h-[calc(100vh-5rem)] flex-col overflow-y-auto px-4 py-4 text-sm font-medium">
              {menus.map((menu) => <MobileMenuItem key={menu.id} menu={menu} close={() => setIsOpen(false)} />)}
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
      <footer className="mt-auto bg-[#30271f] text-[#f8f3e9]">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8 lg:py-14">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-3 text-lg font-bold tracking-wide text-white">
              {settings.site_logo ? <img src={settings.site_logo} alt="" className="h-9 w-9 object-contain" loading="lazy" /> : <span aria-hidden="true" className="text-2xl">🍲</span>}
              {settings.site_name || "RASA BANTEN"}
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-white/65">{settings.footer_text || "Melestarikan rasa, mengenalkan budaya kuliner Banten."}</p>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#d9b979]">Jelajahi</h2>
            <div className="mt-4 flex flex-col items-start gap-3 text-sm text-white/75">
              <Link to="/" className="transition hover:text-white">Beranda</Link>
              <Link to="/katalog" className="transition hover:text-white">Katalog Kuliner</Link>
              <Link to="/tentang" className="transition hover:text-white">Tentang Kami</Link>
            </div>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#d9b979]">Kontribusi</h2>
            <div className="mt-4 flex flex-col items-start gap-3 text-sm text-white/75">
              <Link to="/register" className="transition hover:text-white">Bagikan Resep</Link>
              <Link to="/login" className="transition hover:text-white">Masuk ke Akun</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-white/50">
          © {new Date().getFullYear()} {settings.site_name || "RASA BANTEN"}. Seluruh hak cipta dilindungi.
        </div>
      </footer>

      {/* TOMBOL SCROLL TO TOP */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-6 right-6 md:bottom-10 md:right-10 z-50 p-3 rounded-full bg-terracotta text-white shadow-lg hover:bg-dark-brown transition-all duration-300 transform ${
          showScrollTop ? "translate-y-0 opacity-100" : "translate-y-16 opacity-0 pointer-events-none"
        }`}
        title="Kembali ke atas"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>

    </div>
  );
}