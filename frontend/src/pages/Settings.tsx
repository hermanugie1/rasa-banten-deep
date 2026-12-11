import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, fetchPublicSettings, invalidatePublicSettings } from "../lib/api";

export function Settings() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"profil" | "tampilan">("profil");

  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });
  const [passForm, setPassForm] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [passMsg, setPassMsg] = useState({ type: "", text: "" });

  const [webSettings, setWebSettings] = useState({
    site_name: "RASA BANTEN",
    site_logo: "",
    color_primary: "#9B4935",   // Terracotta
    color_dark: "#603B2C",      // Dark Brown
    color_accent: "#C49A54",    // Gold
    hero_subtitle: "Warisan Kuliner Provinsi Banten",
    hero_title: "Melestarikan Rasa, Mengenalkan Budaya.",
    hero_description: "Jelajahi kekayaan cita rasa kuliner tradisional Banten, dari resep rahasia kesultanan hingga jajanan pasar yang legendaris.",
    hero_image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1920&q=80",
    footer_text: "Melestarikan Rasa, Mengenalkan Budaya."
  });
  const [webMsg, setWebMsg] = useState({ type: "", text: "" });
  const [heroUploadLoading, setHeroUploadLoading] = useState(false);
  const [heroUploadMessage, setHeroUploadMessage] = useState("");

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const u = JSON.parse(savedUser);
      setUser(u);
      setProfileForm({ name: u.name, email: u.email });
      
      fetchPublicSettings().then((settings) => {
        setWebSettings((prev) => ({ ...prev, ...settings }));
      }).catch(() => {});
    } else {
      navigate("/login");
    }
  }, [navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setProfileMsg({ type: "", text: "" });
    try {
      const res = await api.put("/auth/profile", profileForm);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      setProfileMsg({ type: "success", text: "Profil berhasil diperbarui!" });
    } catch (err: any) {
      setProfileMsg({ type: "error", text: err.response?.data?.message || "Gagal update profil" });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      return setPassMsg({ type: "error", text: "Konfirmasi password baru tidak cocok!" });
    }
    setLoading(true);
    setPassMsg({ type: "", text: "" });
    try {
      await api.put("/auth/change-password", {
        oldPassword: passForm.oldPassword,
        newPassword: passForm.newPassword,
      });
      setPassMsg({ type: "success", text: "Password berhasil diganti!" });
      setPassForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err: any) {
      setPassMsg({ type: "error", text: err.response?.data?.message || "Gagal ganti password" });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWebSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setWebMsg({ type: "", text: "" });
    try {
      await api.post("/admin/settings", webSettings);
      invalidatePublicSettings();
      setWebMsg({ type: "success", text: "Pengaturan website berhasil disimpan! Silakan cek halaman utama." });
    } catch (err: any) {
      setWebMsg({ type: "error", text: "Gagal menyimpan pengaturan website" });
    } finally {
      setLoading(false);
    }
  };

  const handleHeroUpload = async (file?: File) => {
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!allowedTypes.includes(file.type)) {
      setHeroUploadMessage("Format yang didukung: JPG, PNG, WebP, dan AVIF.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setHeroUploadMessage("Ukuran gambar maksimal 8 MB.");
      return;
    }
    setHeroUploadLoading(true);
    setHeroUploadMessage("Mengunggah dan mengoptimalkan gambar...");
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post("/admin/settings/hero-image", formData);
      setWebSettings((current) => ({ ...current, hero_image: response.data.url }));
      invalidatePublicSettings();
      setHeroUploadMessage("Gambar berhasil diunggah. Simpan pengaturan untuk menerapkan perubahan lainnya.");
    } catch (error: any) {
      setHeroUploadMessage(error.response?.data?.message || "Upload gambar hero gagal.");
    } finally {
      setHeroUploadLoading(false);
    }
  };

  // Fungsi untuk mereset warna ke bawaan
  const resetColors = () => {
    setWebSettings({
      ...webSettings,
      color_primary: "#9B4935",
      color_dark: "#603B2C",
      color_accent: "#C49A54"
    });
  };

  if (!user) return null;
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-terracotta">Pengaturan</h1>
        <p className="text-gray-500 mt-1">Kelola akun dan preferensi website kamu.</p>
      </div>

      <div className="flex gap-6 border-b border-gray-200 mb-6">
        <button onClick={() => setActiveTab("profil")} className={`pb-3 font-medium text-sm transition-colors ${activeTab === "profil" ? "border-b-2 border-terracotta text-terracotta" : "text-gray-500 hover:text-gray-800"}`}>Profil & Keamanan</button>
        {isSuperAdmin && (
          <button onClick={() => setActiveTab("tampilan")} className={`pb-3 font-medium text-sm transition-colors ${activeTab === "tampilan" ? "border-b-2 border-terracotta text-terracotta" : "text-gray-500 hover:text-gray-800"}`}>Tampilan Website</button>
        )}
      </div>

      {activeTab === "profil" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50"><h2 className="font-bold text-lg text-dark-brown">Informasi Profil</h2></div>
            <div className="p-6">
              {profileMsg.text && <div className={`p-3 mb-4 rounded-lg text-sm ${profileMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{profileMsg.text}</div>}
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium mb-1">Nama Lengkap</label><input type="text" required value={profileForm.name} onChange={(e) => setProfileForm({...profileForm, name: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" /></div>
                  <div><label className="block text-sm font-medium mb-1">Alamat Email</label><input type="email" required value={profileForm.email} onChange={(e) => setProfileForm({...profileForm, email: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" /></div>
                </div>
                <div className="flex justify-end"><button type="submit" disabled={loading} className="bg-terracotta text-white px-6 py-2 rounded-lg font-medium hover:bg-dark-brown transition">Simpan Profil</button></div>
              </form>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50"><h2 className="font-bold text-lg text-dark-brown">Ganti Password</h2></div>
            <div className="p-6">
              {passMsg.text && <div className={`p-3 mb-4 rounded-lg text-sm ${passMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{passMsg.text}</div>}
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div><label className="block text-sm font-medium mb-1">Password Lama</label><input type="password" required value={passForm.oldPassword} onChange={(e) => setPassForm({...passForm, oldPassword: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" /></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium mb-1">Password Baru</label><input type="password" required value={passForm.newPassword} onChange={(e) => setPassForm({...passForm, newPassword: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" /></div>
                  <div><label className="block text-sm font-medium mb-1">Konfirmasi Password Baru</label><input type="password" required value={passForm.confirmPassword} onChange={(e) => setPassForm({...passForm, confirmPassword: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" /></div>
                </div>
                <div className="flex justify-end"><button type="submit" disabled={loading} className="bg-dark-brown text-white px-6 py-2 rounded-lg font-medium hover:bg-black transition">Perbarui Password</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === "tampilan" && isSuperAdmin && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50/50"><h2 className="font-bold text-lg text-dark-brown">Pengaturan Tampilan Website</h2></div>
          <div className="p-6">
            {webMsg.text && <div className={`p-3 mb-4 rounded-lg text-sm ${webMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{webMsg.text}</div>}
            
            <form onSubmit={handleSaveWebSettings} className="space-y-6">
              
              {/* IDENTITAS */}
              <div>
                <h3 className="font-bold text-dark-brown mb-3 border-b pb-2">1. Identitas Website</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Teks di Samping Logo</label>
                    <input type="text" required value={webSettings.site_name} onChange={(e) => setWebSettings({...webSettings, site_name: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">URL Logo (Biarkan kosong jika pakai emoji)</label>
                    <input type="url" value={webSettings.site_logo} onChange={(e) => setWebSettings({...webSettings, site_logo: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none text-sm" placeholder="https://link-gambar-logo.png" />
                  </div>
                </div>
              </div>

              {/* WARNA TEMA */}
              <div>
                <div className="flex items-center justify-between border-b pb-2 mb-3">
                  <h3 className="font-bold text-dark-brown">2. Warna Tema</h3>
                  <button type="button" onClick={resetColors} className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    Kembalikan Warna Asli
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Warna Utama</label>
                    <div className="flex gap-2">
                      <input type="color" value={webSettings.color_primary} onChange={(e) => setWebSettings({...webSettings, color_primary: e.target.value})} className="h-10 w-12 rounded cursor-pointer border" />
                      <input type="text" value={webSettings.color_primary} onChange={(e) => setWebSettings({...webSettings, color_primary: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-terracotta focus:outline-none uppercase" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Warna Gelap (Footer)</label>
                    <div className="flex gap-2">
                      <input type="color" value={webSettings.color_dark} onChange={(e) => setWebSettings({...webSettings, color_dark: e.target.value})} className="h-10 w-12 rounded cursor-pointer border" />
                      <input type="text" value={webSettings.color_dark} onChange={(e) => setWebSettings({...webSettings, color_dark: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-terracotta focus:outline-none uppercase" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Warna Aksen (Tombol)</label>
                    <div className="flex gap-2">
                      <input type="color" value={webSettings.color_accent} onChange={(e) => setWebSettings({...webSettings, color_accent: e.target.value})} className="h-10 w-12 rounded cursor-pointer border" />
                      <input type="text" value={webSettings.color_accent} onChange={(e) => setWebSettings({...webSettings, color_accent: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-terracotta focus:outline-none uppercase" />
                    </div>
                  </div>
                </div>
              </div>

              {/* HERO BERANDA */}
              <div>
                <h3 className="font-bold text-dark-brown mb-3 border-b pb-2 mt-6">3. Konten Beranda (Hero)</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Teks Kecil di Atas Judul (Hero Subtitle)</label>
                    <input type="text" required value={webSettings.hero_subtitle} onChange={(e) => setWebSettings({...webSettings, hero_subtitle: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" />
                  </div>
                  <div className="space-y-3">
                    <label className="block text-sm font-medium mb-1">Gambar Hero Beranda</label>
                    {webSettings.hero_image && (
                      <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                        <img src={webSettings.hero_image} alt="Preview gambar hero beranda" className="aspect-[16/7] w-full object-cover" loading="lazy" />
                      </div>
                    )}
                    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-dark-brown">Upload gambar dari komputer</p>
                        <p className="mt-1 text-xs text-gray-500">JPG, PNG, WebP, atau AVIF · Maksimal 8 MB. Gambar dioptimalkan otomatis melalui Cloudinary.</p>
                      </div>
                      <label className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-terracotta px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-dark-brown ${heroUploadLoading ? "pointer-events-none opacity-60" : ""}`}>
                        {heroUploadLoading ? "Mengunggah..." : "Pilih Gambar"}
                        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={heroUploadLoading} onChange={(event) => { void handleHeroUpload(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                      </label>
                    </div>
                    {heroUploadMessage && <p role="status" className="text-xs text-gray-600">{heroUploadMessage}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Judul Besar (Hero Title)</label>
                    <input type="text" required value={webSettings.hero_title} onChange={(e) => setWebSettings({...webSettings, hero_title: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Deskripsi Hero</label>
                    <textarea required rows={3} value={webSettings.hero_description} onChange={(e) => setWebSettings({...webSettings, hero_description: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" />
                  </div>
                </div>
              </div>

              {/* FOOTER */}
              <div>
                <h3 className="font-bold text-dark-brown mb-3 border-b pb-2 mt-6">4. Footer</h3>
                <div>
                  <label className="block text-sm font-medium mb-1">Teks Footer</label>
                  <input type="text" required value={webSettings.footer_text} onChange={(e) => setWebSettings({...webSettings, footer_text: e.target.value})} className="w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-terracotta focus:outline-none" />
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-gray-100 mt-6">
                <button type="submit" disabled={loading} className="bg-terracotta text-white px-8 py-3 rounded-lg font-bold hover:bg-dark-brown transition shadow-md">
                  Simpan Semua Pengaturan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}