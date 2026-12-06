import { useState } from "react";
import { Link } from "react-router-dom";
import type { Culinary } from "../lib/api";

export function CulinaryCard({ item }: { item: Culinary }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = item.imageUrl;

  return (
    <Link
      to={`/kuliner/${item.slug}`}
      className="group overflow-hidden rounded-xl bg-white shadow-sm transition-all hover:shadow-lg"
    >
      <div className="aspect-[4/3] overflow-hidden bg-ivory">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-2 text-dark-brown/60"
            role="img"
            aria-label={`Gambar ${item.name} tidak tersedia`}
          >
            <span className="text-4xl" aria-hidden="true">🍽️</span>
            <span className="text-xs font-medium">Gambar tidak tersedia</span>
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="mb-1 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-terracotta/10 px-2 py-0.5 text-terracotta">
            {item.category?.name || "Kategori"}
          </span>
          <span className="rounded-full bg-gold/20 px-2 py-0.5 text-dark-brown">
            {item.region?.name || "Wilayah"}
          </span>
        </div>
        <h3 className="line-clamp-1 font-serif text-lg font-bold text-dark-brown">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-gray-600">{item.description}</p>
      </div>
    </Link>
  );
}
