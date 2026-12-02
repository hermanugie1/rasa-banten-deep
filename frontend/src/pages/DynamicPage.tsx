import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api";

export function DynamicPage() {
  const { slug } = useParams();
  const [page, setPage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) {
      api.get(`/pages/${slug}`)
        .then((res) => setPage(res.data))
        .catch(() => setPage(null))
        .finally(() => setLoading(false));
    }
  }, [slug]);

  if (loading) return <p className="text-center py-20">Memuat halaman...</p>;
  if (!page) return (
    <div className="text-center py-20">
      <h1 className="text-4xl font-bold text-gray-800 mb-4">404</h1>
      <p className="text-gray-500 mb-6">Halaman tidak ditemukan.</p>
      <Link to="/" className="bg-terracotta text-white px-6 py-2 rounded-lg">Kembali ke Beranda</Link>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="font-serif text-4xl font-bold text-terracotta mb-8 text-center">{page.title}</h1>
      
      {/* KONTENER PUTIH DENGAN BATAS LEBAR */}
      <div className="bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-100 max-w-full overflow-hidden">
        {/* KONTEN DARI EDITOR */}
        <div 
          className="prose max-w-none text-gray-700 leading-relaxed break-words" 
          dangerouslySetInnerHTML={{ __html: page.content }} 
        />
      </div>
    </div>
  );
}