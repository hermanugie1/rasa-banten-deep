
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchCulinary,
  fetchCategories,
  api,
  type Culinary,
  type Category,
} from "../lib/api";
import { CulinaryCard } from "../components/CulinaryCard";

export function Home() {
  const [featured, setFeatured] = useState<Culinary[]>([]);
  const [latest, setLatest] = useState<Culinary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Pengaturan Hero sepenuhnya berasal dari Dashboard Admin melalui API.
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchCulinary({ featured: "true", limit: 3 }).then((r) =>
      setFeatured(r.data)
    );

    fetchCulinary({ limit: 6 }).then((r) => setLatest(r.data));

    fetchCategories().then(setCategories);

    // Mengambil pengaturan website dari backend.
    api
      .get("/settings")
      .then((res) => {
        setSettings(res.data ?? {});
      })
      .catch((error) => {
        console.error("Gagal mengambil pengaturan website:", error);
      });
  }, []);

  return (
    <div className="bg-ivory w-full overflow-x-hidden">

      {/* 1. HERO SECTION */}
      <section className="relative min-h-[560px] h-[min(76vh,760px)] md:h-[min(78vh,820px)] flex items-center justify-center overflow-hidden w-full">
        <div className="absolute inset-0 z-0">

          {/* Gambar Hero hanya menggunakan URL dari Dashboard Admin */}
          {settings.hero_image && (
            <img
              src={settings.hero_image}
              alt="Kuliner Nusantara"
              className="w-full h-full object-cover"
            />
          )}

          {/* Overlay Hero */}
          <div className="absolute inset-0 bg-dark-brown/70 mix-blend-multiply"></div>
        </div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto px-2 md:px-6 mt-8 md:mt-10 w-full">
          <span className="text-white text-[11px] sm:text-xs md:text-sm font-semibold tracking-[0.18em] uppercase mb-4 block drop-shadow-lg">
            {settings.hero_subtitle}
          </span>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-white mb-5 md:mb-6 leading-[1.08] tracking-tight">
            {settings.hero_title}
          </h1>

          <p className="text-ivory/90 text-sm sm:text-base lg:text-lg mb-8 md:mb-9 max-w-2xl mx-auto font-light">
            {settings.hero_description}
          </p>

          <Link
            to="/katalog"
            className="inline-flex items-center gap-2 bg-gold text-dark-brown px-6 py-3 md:px-8 md:py-4 rounded-full font-semibold hover:bg-yellow-500 hover:scale-105 transition-all duration-300 shadow-xl text-sm md:text-base"
          >
            Mulai Jelajahi
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </Link>
        </div>
      </section>

      {/* 2. KATEGORI SECTION */}
      <section className="py-14 md:py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-12">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-dark-brown mb-3">
              Jelajahi Kategori
            </h2>

            <p className="text-gray-500 text-sm md:text-base">
              Temukan jajanan khas Banten favoritmu berdasarkan jenisnya.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 md:gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/katalog?category=${cat.slug}`}
                className="px-4 py-2 md:px-6 md:py-3 rounded-full border border-gray-200 text-gray-600 hover:border-terracotta hover:text-terracotta hover:bg-terracotta/5 transition-all duration-300 font-medium text-sm md:text-base"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED SECTION */}
      <section className="py-14 md:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-10 gap-4">
            <div>
              <span className="text-terracotta font-semibold tracking-wider text-xs md:text-sm uppercase mb-2 block">
                Pilihan Terbaik
              </span>

              <h2 className="font-serif text-2xl md:text-4xl font-bold text-dark-brown">
                Jajanan Khas
              </h2>
            </div>

            <Link
              to="/katalog"
              className="flex text-terracotta font-medium hover:text-dark-brown transition-colors items-center gap-1 text-sm md:text-base"
            >
              Lihat Semua <span className="text-lg">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 xl:gap-8">
            {featured.map((item) => (
              <div
                key={item.id}
                className="transform hover:-translate-y-1 transition-transform duration-300"
              >
                <CulinaryCard item={item} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. LATEST SECTION */}
      <section className="py-14 md:py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-12">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-dark-brown mb-3">
              Baru Ditambahkan
            </h2>

            <p className="text-gray-500 text-sm md:text-base">
              Kontribusi terbaru dari masyarakat untuk kekayaan jajanan khas
              Banten.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 xl:gap-8">
            {latest.map((item) => (
              <CulinaryCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. CALL TO ACTION */}
      <section className="py-20 md:py-24 bg-dark-brown text-center px-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>

        <div className="relative z-10 max-w-3xl mx-auto">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-ivory mb-6">
            Punya Resep Keluarga?
          </h2>

          <p className="text-ivory/80 text-base md:text-lg mb-10">
            Bantu kami melestarikan jajanan khas Banten. Daftarkan dirimu
            sebagai kontributor dan bagikan resep warisan leluhurmu kepada
            dunia.
          </p>

          <Link
            to="/register"
            className="inline-block bg-gold text-dark-brown px-8 py-3 md:px-10 md:py-4 rounded-full font-bold hover:bg-yellow-500 transition-colors shadow-lg text-sm md:text-base"
          >
            Gabung Jadi Kontributor
          </Link>
        </div>
      </section>
    </div>
  );
}