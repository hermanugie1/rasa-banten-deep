import { Link } from "react-router-dom";
import type { Culinary } from "../lib/api";

export function CulinaryCard({ item }: { item: Culinary }) {
  // Langsung gunakan URL dari database (sudah URL Cloudinary)
  const imageUrl = item.imageUrl;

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