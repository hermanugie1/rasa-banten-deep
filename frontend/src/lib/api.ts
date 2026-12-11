import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // Penting untuk mengirim cookie login
});

// ==========================================
// INTERCEPTOR UNTUK MENANGANI TOKEN EXPIRED
// ==========================================
api.interceptors.response.use(
  (response) => {
    // Kalau request sukses, langsung kembalikan response
    return response;
  },
  (error) => {
    // Kalau error 401 (Unauthorized / Token Expired)
    if (error.response && error.response.status === 401 && !String(error.config?.url ?? "").includes("/auth/")) {
      // 1. Hapus data user dari localStorage
      localStorage.removeItem("user");
      
      // 2. Redirect ke halaman login (hanya jika belum di halaman login)
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ==========================================
// TIPE DATA
// ==========================================
export type Category = { id: number; name: string; slug: string };
export type Region = { id: number; name: string; slug: string; type: string };
export type Culinary = {
  id: number;
  name: string;
  slug: string;
  description: string;
  ingredients?: string;
  steps?: string;
  history?: string;
  imageUrl?: string;
  isFeatured: boolean;
  viewCount: number;
  category: Category;
  region: Region;
};

// ==========================================
// FUNGSI API
// ==========================================
export const fetchCulinary = (
  params: Record<string, string | number | undefined> = {},
  signal?: AbortSignal,
) => api.get("/culinary", { params, signal }).then((r) => r.data);

export const fetchCulinaryDetail = (slug: string) =>
  api.get(`/culinary/${slug}`).then((r) => r.data);

export const fetchCategories = () => api.get("/categories").then((r) => r.data);
export const fetchRegions = () => api.get("/regions").then((r) => r.data);

// Fungsi Auth
export const loginUser = (data: any) => api.post("/auth/login", data).then((r) => r.data);
export const logoutUser = () => api.post("/auth/logout").then((r) => r.data);
export const registerUser = (data: any) => api.post("/auth/register", data).then((r) => r.data);
export const verifyEmail = (token: string) => api.post("/auth/verify-email", { token }).then((r) => r.data);
export const resendVerification = (data: { email: string; turnstileToken: string }) =>
  api.post("/auth/resend-verification", data).then((r) => r.data);
// Deduplicate public settings requests and keep a short-lived client cache.
const PUBLIC_SETTINGS_TTL_MS = 60_000;
let publicSettingsCache: { data: Record<string, string>; expiresAt: number } | null = null;
let publicSettingsPromise: Promise<Record<string, string>> | null = null;
let publicSettingsGeneration = 0;

export const fetchPublicSettings = (): Promise<Record<string, string>> => {
  if (publicSettingsCache && Date.now() < publicSettingsCache.expiresAt) {
    return Promise.resolve(publicSettingsCache.data);
  }
  if (publicSettingsPromise) return publicSettingsPromise;

  const generation = publicSettingsGeneration;
  publicSettingsPromise = api.get("/settings")
    .then((response) => {
      const data = response.data as Record<string, string>;
      // Do not repopulate the cache if it was invalidated while this request was in flight.
      if (generation === publicSettingsGeneration) {
        publicSettingsCache = { data, expiresAt: Date.now() + PUBLIC_SETTINGS_TTL_MS };
      }
      return data;
    })
    .finally(() => {
      if (generation === publicSettingsGeneration) publicSettingsPromise = null;
    });

  return publicSettingsPromise;
};

export const invalidatePublicSettings = () => {
  publicSettingsGeneration += 1;
  publicSettingsCache = null;
  publicSettingsPromise = null;
};
