import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { resendVerification } from "../lib/api";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

export function ResendVerification() {
  const location = useLocation();
  const [email, setEmail] = useState<string>(location.state?.email ?? "");
  const [captcha, setCaptcha] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!SITE_KEY || !widgetRef.current) return;
    const render = () => {
      if (window.turnstile && widgetRef.current && !widgetId.current) {
        widgetId.current = window.turnstile.render(widgetRef.current, {
          sitekey: SITE_KEY,
          callback: (token: string) => setCaptcha(token),
          "expired-callback": () => setCaptcha(""),
          "error-callback": () => setCaptcha(""),
        });
      }
    };
    if (window.turnstile) render();
    else {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = render;
      document.head.appendChild(script);
    }
    return () => {
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = undefined;
      }
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const result = await resendVerification({ email, turnstileToken: captcha });
      setMessage(result.message || "Jika email terdaftar dan belum diverifikasi, tautan aktivasi akan dikirim.");
    } catch (err: any) {
      setError(err.response?.data?.message || "Permintaan tidak dapat diproses. Silakan coba kembali.");
    } finally {
      setCaptcha("");
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10 bg-ivory">
      <section className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="font-serif text-2xl font-bold text-terracotta mb-2">Kirim Ulang Aktivasi</h1>
          <p className="text-gray-500 text-sm">Masukkan email akun untuk meminta tautan verifikasi baru.</p>
        </div>
        {message && <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-4 text-sm" role="status">{message}</div>}
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm" role="alert">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="resend-email" className="block text-sm font-medium mb-1">Email</label>
            <input id="resend-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="w-full border rounded-lg px-4 py-2" placeholder="email@contoh.com" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Verifikasi keamanan</label>
            {SITE_KEY ? <div ref={widgetRef} /> : <p className="text-sm text-red-600">Konfigurasi VITE_TURNSTILE_SITE_KEY belum tersedia.</p>}
          </div>
          <button type="submit" disabled={loading || !captcha || !SITE_KEY} className="w-full bg-terracotta text-white py-3 rounded-lg font-semibold disabled:opacity-50">
            {loading ? "Memproses..." : "Kirim Ulang Email Aktivasi"}
          </button>
        </form>
        <p className="text-center text-sm text-gray-600 mt-6"><Link to="/login" className="text-terracotta font-medium hover:underline">Kembali ke Login</Link></p>
      </section>
    </main>
  );
}
