import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchCulinary,
  fetchCategories,
  fetchPublicSettings,
  type Culinary,
  type Category,
} from "../lib/api";
import { CulinaryCard } from "../components/CulinaryCard";

type WebsiteSettings = Record<string, string>;

function normalizeWebsiteSettings(payload: unknown): WebsiteSettings {
  // Mendukung respons API berbentuk objek langsung, { data: {...} },
  // { settings: {...} }, maupun daftar record [{ key, value }].
  let value: unknown = payload;

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    if (record.data && typeof record.data === "object") value = record.data;
    else if (record.settings && typeof record.settings === "object") value = record.settings;
  }

  if (Array.isArray(value)) {
    return value.reduce<WebsiteSettings>((result, item) => {
      if (item && typeof item === "object") {
        const entry = item as Record<string, unknown>;
        if (typeof entry.key === "string" && entry.value != null) {
          result[entry.key] = String(entry.value);
        }
      }
      return result;
    }, {});
  }

  if (!value || typeof value !== "object") return {};

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item != null)
      .map(([key, item]) => [key, String(item)]),
  );
}

function heroImageVariant(url: string, width: number) {
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) return url;
  return url.replace("/image/upload/", `/image/upload/c_limit,w_${width},f_auto,q_auto/`);
}

export function Home() {
  const [featured, setFeatured] = useState<Culinary[]>([]);
  const [latest, setLatest] = useState<Culinary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  // Konten Hero tetap sepenuhnya dikelola melalui Dashboard Admin.
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;

    fetchCulinary({ featured: "true", limit: 3 })
      .then((response) => {
        if (active) setFeatured(response.data);
      })
      .catch((error) => console.error("Gagal mengambil kuliner unggulan:", error));

    fetchCulinary({ limit: 6 })
      .then((response) => {
        if (active) setLatest(response.data);
      })
      .catch((error) => console.error("Gagal mengambil kuliner terbaru:", error));

    fetchCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((error) => console.error("Gagal mengambil kategori:", error));

    fetchPublicSettings()
      .then((response) => {
        if (active) {
          setSettings(normalizeWebsiteSettings(response));
        }
      })
      .catch((error) => {
        console.error("Gagal mengambil pengaturan website:", error);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="w-full overflow-x-clip bg-ivory">
      {/* 1. HERO — Heritage Modern Editorial / Responsive Split Layout */}
      <section className="relative isolate overflow-hidden bg-[#F8F5EE]">
        {/* Ornamen latar yang ringan dan tidak mengganggu konten */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-[#C49A54]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 right-1/3 h-80 w-80 rounded-full bg-[#9B4935]/[0.06] blur-3xl"
        />

        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-9 px-5 py-12 sm:px-8 sm:py-16 md:gap-10 md:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-10 lg:py-20 xl:gap-16 xl:py-24">
          {/* Teks Hero */}
          <div className="relative z-10 order-1 mx-auto w-full max-w-2xl text-center lg:mx-0 lg:text-left">
            {settings.hero_subtitle?.trim() && (
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C49A54]/40 bg-white/70 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#9B4935] shadow-sm sm:text-xs">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#C49A54]"
                />
                {settings.hero_subtitle}
              </div>
            )}

            <h1 className="mx-auto max-w-[15ch] whitespace-pre-line break-words font-serif text-[clamp(2.25rem,5vw,4.65rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[#603B2C] lg:mx-0">
              {settings.hero_title?.trim() || " "}
            </h1>

            {settings.hero_description?.trim() && (
              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#6F6259] sm:text-base sm:leading-8 lg:mx-0 lg:mt-6 lg:text-[1.05rem]">
                {settings.hero_description}
              </p>
            )}

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:mt-9 lg:justify-start">
              <Link
                to="/katalog"
                className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#9B4935] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(155,73,53,0.18)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#823B2B] hover:shadow-[0_14px_28px_rgba(155,73,53,0.24)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C49A54]/50 motion-reduce:transform-none motion-reduce:transition-none sm:min-w-48 sm:text-base"
              >
                Mulai Jelajahi
                <svg
                  aria-hidden="true"
                  className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M5 12h14m-6-6 6 6-6 6"
                  />
                </svg>
              </Link>
            </div>

            {/* Aksen editorial sederhana */}
            <div
              aria-hidden="true"
              className="mx-auto mt-9 h-px w-20 bg-gradient-to-r from-transparent via-[#C49A54] to-transparent lg:mx-0"
            />
          </div>

          {/* Foto Hero dari Dashboard Admin */}
          <div className="relative order-2 mx-auto w-full max-w-[620px] lg:ml-auto lg:mr-0">
            <div
              aria-hidden="true"
              className="absolute -right-3 -top-3 h-24 w-24 rounded-tr-[2rem] border-r-2 border-t-2 border-[#C49A54]/70 sm:-right-4 sm:-top-4 sm:h-32 sm:w-32"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-3 -left-3 h-24 w-24 rounded-bl-[2rem] border-b-2 border-l-2 border-[#9B4935]/40 sm:-bottom-4 sm:-left-4 sm:h-32 sm:w-32"
            />

            <div className="relative overflow-hidden rounded-[1.5rem] border-[5px] border-white bg-[#EDE5D8] shadow-[0_24px_60px_rgba(65,43,31,0.16)] sm:rounded-[2rem] sm:border-[7px]">
              {settings.hero_image?.trim() ? (
                <img
                  src={heroImageVariant(settings.hero_image.trim(), 1024)}
                  srcSet={`${heroImageVariant(settings.hero_image.trim(), 640)} 640w, ${heroImageVariant(settings.hero_image.trim(), 1024)} 1024w, ${heroImageVariant(settings.hero_image.trim(), 1440)} 1440w`}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 48vw"
                  width="1440"
                  height="1152"
                  alt="Aneka jajanan tradisional khas Banten"
                  className="aspect-[5/4] w-full object-cover object-center sm:aspect-[4/3] lg:aspect-[5/4]"
                  fetchPriority="high"
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex aspect-[5/4] w-full items-center justify-center bg-gradient-to-br from-[#F0E6D6] to-[#E4D3BD] sm:aspect-[4/3] lg:aspect-[5/4]"
                >
                  <span className="px-6 text-center font-serif text-lg text-[#80634E]">
                    RASA BANTEN
                  </span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#38251D]/20 via-transparent to-white/10"
              />
            </div>

            {/* Label kecil sebagai aksen, tidak menutupi foto */}
            <div className="absolute -bottom-4 right-4 rounded-xl border border-white/80 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur sm:bottom-5 sm:right-5">
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[#9B4935] sm:text-[10px]">
                Warisan Kuliner
              </span>
              <span className="mt-0.5 block font-serif text-sm font-semibold text-[#603B2C] sm:text-base">
                Provinsi Banten
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KATEGORI SECTION */}
      <section className="bg-white py-14 md:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="mb-10 text-center md:mb-12">
            <h2 className="mb-3 font-serif text-2xl font-bold text-dark-brown md:text-3xl">
              Jelajahi Kategori
            </h2>
            <p className="text-sm text-gray-500 md:text-base">
              Temukan jajanan khas Banten favoritmu berdasarkan jenisnya.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 md:gap-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/katalog?category=${category.slug}`}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-colors duration-200 hover:border-terracotta hover:bg-terracotta/5 hover:text-terracotta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 md:px-6 md:py-3 md:text-base"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED SECTION */}
      <section className="py-14 md:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-terracotta md:text-sm">
                Pilihan Terbaik
              </span>
              <h2 className="font-serif text-2xl font-bold text-dark-brown md:text-4xl">
                Jajanan Khas
              </h2>
            </div>

            <Link
              to="/katalog"
              className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-terracotta transition-colors hover:text-dark-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 md:self-auto md:text-base"
            >
              Lihat Semua <span className="text-lg">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:gap-8">
            {featured.map((item) => (
              <div
                key={item.id}
                className="transition-transform duration-300 motion-safe:hover:-translate-y-1 motion-reduce:transition-none"
              >
                <CulinaryCard item={item} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. LATEST SECTION */}
      <section className="bg-white py-14 md:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="mb-10 text-center md:mb-12">
            <h2 className="mb-3 font-serif text-2xl font-bold text-dark-brown md:text-3xl">
              Baru Ditambahkan
            </h2>
            <p className="text-sm text-gray-500 md:text-base">
              Kontribusi terbaru dari masyarakat untuk kekayaan jajanan khas
              Banten.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:gap-8">
            {latest.map((item) => (
              <CulinaryCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. CALL TO ACTION */}
      <section className="relative isolate overflow-hidden bg-dark-brown px-4 py-20 text-center md:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -left-20 h-80 w-80 rounded-full border border-white/10"
        />

        <div className="relative z-10 mx-auto max-w-3xl">
          <h2 className="mb-6 font-serif text-3xl font-bold text-ivory md:text-4xl">
            Punya Resep Keluarga?
          </h2>
          <p className="mb-10 text-base leading-7 text-ivory/80 md:text-lg md:leading-8">
            Bantu kami melestarikan jajanan khas Banten. Daftarkan dirimu
            sebagai kontributor dan bagikan resep warisan leluhurmu kepada
            dunia.
          </p>
          <Link
            to="/register"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-gold px-8 py-3 text-sm font-bold text-dark-brown shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-[#D5AD69] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/50 motion-reduce:transform-none motion-reduce:transition-none md:px-10 md:py-4 md:text-base"
          >
            Gabung Jadi Kontributor
          </Link>
        </div>
      </section>
    </div>
  );
}
