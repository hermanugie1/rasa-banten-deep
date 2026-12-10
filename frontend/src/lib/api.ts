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
export const fetchCulinary = (params: Record<string, string | number | undefined> = {}) =>
  api.get("/culinary", { params }).then((r) => r.data);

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