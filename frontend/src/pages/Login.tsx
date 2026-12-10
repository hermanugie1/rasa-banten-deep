import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../lib/api";

type LoginError = { response?: { status?: number; data?: { code?: string; message?: string } } };

export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [emailNotVerified, setEmailNotVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setEmailNotVerified(false);
    setLoading(true);

    try {
      const res = await loginUser({ email, password });
      localStorage.setItem("user", JSON.stringify(res.user));
      navigate("/dashboard");
    } catch (err) {
      const loginError = err as LoginError;
      if (loginError.response?.status === 403 && loginError.response.data?.code === "EMAIL_NOT_VERIFIED") {
        setEmailNotVerified(true);
        setError(loginError.response.data.message || "Email belum diverifikasi. Silakan aktivasi akun terlebih dahulu.");
      } else {
        setError(loginError.response?.data?.message || "Terjadi kesalahan saat login");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-ivory relative py-10">
      <div className="absolute top-6 left-6 md:top-10 md:left-10">
        <Link to="/" className="flex items-center gap-2 text-sm font-medium text-terracotta hover:text-dark-brown transition-colors bg-white px-4 py-2 rounded-full shadow-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Kembali ke Beranda
        </Link>
      </div>

      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 mt-12 md:mt-0">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-terracotta mb-2">Selamat Datang</h1>
          <p className="text-gray-500">Silakan login untuk mengelola RASA BANTEN</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm text-center" role="alert">
            {error}
            {emailNotVerified && (
              <div className="mt-2">
                <Link to="/resend-verification" state={{ email }} className="font-semibold underline hover:text-dark-brown">
                  Kirim ulang email aktivasi
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="login-email">Email</label>
            <input id="login-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-terracotta focus:outline-none" placeholder="email@contoh.com" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="login-password">Password</label>
            <input id="login-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-terracotta focus:outline-none" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-terracotta text-white py-3 rounded-lg font-semibold hover:bg-dark-brown transition disabled:opacity-50">
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          Belum punya akun? <Link to="/register" className="text-terracotta font-semibold hover:underline">Daftar sekarang</Link>
        </p>
      </div>
    </div>
  );
}
