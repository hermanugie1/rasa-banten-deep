import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../lib/api";

export function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await registerUser({ name, email, password });
      setSuccess("Registrasi berhasil! Mengalihkan ke halaman login...");
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || "Terjadi kesalahan saat mendaftar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-ivory relative py-10">
      
      {/* TOMBOL KEMBALI KE BERANDA */}
      <div className="absolute top-6 left-6 md:top-10 md:left-10">
        <Link 
          to="/" 
          className="flex items-center gap-2 text-sm font-medium text-terracotta hover:text-dark-brown transition-colors bg-white px-4 py-2 rounded-full shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Kembali ke Beranda
        </Link>
      </div>

      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 mt-12 md:mt-0">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-terracotta mb-2">Daftar Kontributor</h1>
          <p className="text-gray-500">Bergabunglah untuk melestarikan kuliner Banten</p>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm text-center">{error}</div>}
        {success && <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-4 text-sm text-center">{success}</div>}

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1">Nama Lengkap</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-terracotta focus:outline-none" placeholder="Nama Kamu" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-terracotta focus:outline-none" placeholder="email@contoh.com" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-terracotta focus:outline-none" placeholder="Minimal 6 karakter" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-terracotta text-white py-3 rounded-lg font-semibold hover:bg-dark-brown transition disabled:opacity-50">
            {loading ? "Memproses..." : "Daftar Sekarang"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          Sudah punya akun? <Link to="/login" className="text-terracotta font-medium hover:underline">Masuk di sini</Link>
        </p>
      </div>
    </div>
  );
}