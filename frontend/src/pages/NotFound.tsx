import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <h1 className="font-serif text-6xl font-bold text-terracotta mb-4">404</h1>
      <h2 className="text-2xl font-bold mb-2">Halaman Tidak Ditemukan</h2>
      <p className="text-gray-600 mb-8 max-w-md">
        Maaf bro, halaman yang kamu cari sepertinya sudah dimakan atau belum dibuat. Yuk balik ke tempat yang aman!
      </p>
      <Link 
        to="/" 
        className="bg-terracotta text-white px-6 py-3 rounded-full font-semibold hover:bg-dark-brown transition"
      >
        Kembali ke Beranda
      </Link>
    </div>
  );
}