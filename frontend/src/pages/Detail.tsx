import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchCulinaryDetail, type Culinary } from "../lib/api";

export function Detail() {
  const { slug } = useParams();
  const [item, setItem] = useState<Culinary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) {
      fetchCulinaryDetail(slug)
        .then(setItem)
        .catch(() => setItem(null))
        .finally(() => setLoading(false));
    }
  }, [slug]);

  if (loading) return <p className="text-center py-20">Memuat...</p>;
  if (!item) return <p className="text-center py-20">Kuliner tidak ditemukan. <Link to="/katalog" className="text-terracotta underline">Kembali</Link></p>;

  // Logika untuk memperbaiki URL gambar dari backend lokal
  const imageUrl = item.imageUrl?.startsWith("/uploads/")
    ? `http://localhost:4001${item.imageUrl}`
    : item.imageUrl;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Link to="/katalog" className="text-sm text-terracotta mb-4 inline-block hover:underline">← Kembali ke Katalog</Link>
      
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
        {imageUrl && (
          <img src={imageUrl} alt={item.name} className="w-full h-64 md:h-96 object-cover" />
        )}
        <div className="p-6 md:p-10">
          <div className="flex gap-2 text-sm mb-4">
            <span className="bg-terracotta/10 text-terracotta px-3 py-1 rounded-full">{item.category.name}</span>
            <span className="bg-gold/20 text-dark-brown px-3 py-1 rounded-full">{item.region.name}</span>
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-bold mb-4">{item.name}</h1>
          
          <div className="prose max-w-none text-gray-700">
            <h2 className="text-xl font-bold mt-6 mb-2">Deskripsi</h2>
            <p>{item.description}</p>

            {item.history && (
              <>
                <h2 className="text-xl font-bold mt-6 mb-2">Sejarah</h2>
                <p>{item.history}</p>
              </>
            )}

            {item.ingredients && (
              <>
                <h2 className="text-xl font-bold mt-6 mb-2">Bahan-bahan</h2>
                <div className="whitespace-pre-wrap">{item.ingredients}</div>
              </>
            )}

            {item.steps && (
              <>
                <h2 className="text-xl font-bold mt-6 mb-2">Cara Pembuatan</h2>
                <div className="whitespace-pre-wrap">{item.steps}</div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}