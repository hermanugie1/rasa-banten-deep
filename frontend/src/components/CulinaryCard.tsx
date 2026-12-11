import { useState } from "react";
import { Link } from "react-router-dom";
import type { Culinary } from "../lib/api";

export function CulinaryCard({ item }: { item: Culinary }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = item.imageUrl;

  return (
    <Link
      to={`/kuliner/${item.slug}`}
      className="group block h-full overflow-hidden rounded-2xl border border-[#eee7de] bg-white shadow-[0_5px_22px_rgba(65,43,31,0.045)] transition-all duration-300 hover:-translate-y-1 hover:border-[#dfcbb3] hover:shadow-[0_16px_36px_rgba(65,43,31,0.11)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/40 motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#eee7dc]">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            width="640"
            height="480"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transition-none"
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
      <div className="flex h-[170px] flex-col p-4 sm:p-5">
        <div className="mb-1 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-terracotta/10 px-2 py-0.5 text-terracotta">
            {item.category?.name || "Kategori"}
          </span>
          <span className="rounded-full bg-gold/20 px-2 py-0.5 text-dark-brown">
            {item.region?.name || "Wilayah"}
          </span>
        </div>
        <h3 className="mt-1 line-clamp-1 font-serif text-lg font-bold text-dark-brown transition-colors group-hover:text-terracotta">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-gray-600">{item.description}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-terracotta">Jelajahi kuliner <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></span>
      </div>
    </Link>
  );
}
