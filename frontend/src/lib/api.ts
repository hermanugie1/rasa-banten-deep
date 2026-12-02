import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // Penting untuk mengirim cookie login
});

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