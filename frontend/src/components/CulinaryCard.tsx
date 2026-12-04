import { Link } from "react-router-dom";
import type { Culinary } from "../lib/api";

export function CulinaryCard({ item }: { item: Culinary }) {
  // Ambil base URL dari Vercel env, lalu hapus '/api' di ujungnya
  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || "http://localhost:4001";
  
  // Logika untuk memperbaiki URL gambar
  const imageUrl = item.imageUrl?.startsWith("/uploads/")
    ? `${API_BASE_URL}${item.imageUrl}`
    : item.imageUrl;

  return (
    <Link
      to={`/kuliner/${item.slug}`}
      className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all"
    >
      <div className="aspect-[4/3] bg-ivory overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              // Jika gambar gagal dimuat (misal terhapus dari Railway), tampilkan placeholder
              (e.target as HTMLImageElement).src = 'https://placehold.co/600x400/eee/999?text=Gambar+Tidak+Tersedia';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🍽️</div>
        )}
      </div>
      <div className="p-4">
        <div className="flex gap-2 text-xs mb-1">
          <span className="bg-terracotta/10 text-terracotta px-2 py-0.5 rounded-full">
            {item.category?.name || "Kategori"}
          </span>
          <span className="bg-gold/20 text-dark-brown px-2 py-0.5 rounded-full">
            {item.region?.name || "Wilayah"}
          </span>
        </div>
        <h3 className="font-serif text-lg font-bold text-dark-brown line-clamp-1">{item.name}</h3>
        <p className="text-sm text-gray-600 line-clamp-2 mt-1">{item.description}</p>
      </div>
    </Link>
  );
}