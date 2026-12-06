import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, fetchCulinaryDetail, type Culinary } from "../lib/api";

function resolveImageUrl(imageUrl?: string) {
  if (!imageUrl) return "";
  if (/^https?:\/\//i.test(imageUrl) || imageUrl.startsWith("data:")) return imageUrl;

  try {
    const apiBase = api.defaults.baseURL || window.location.origin;
    return new URL(imageUrl, apiBase).toString();
  } catch {
    return imageUrl;
  }
}

function ContentSection({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: string;
}) {
  if (!children?.trim()) return null;

  return (
    <section className="rounded-2xl border border-[#e9e3da] bg-white p-5 sm:p-6 md:p-7 shadow-[0_8px_30px_rgba(68,53,46,0.04)]">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-terracotta">
        {eyebrow}
      </p>
      <h2 className="mb-4 font-serif text-xl font-bold text-dark-brown sm:text-2xl">
        {title}
      </h2>
      <div className="whitespace-pre-wrap break-words text-sm leading-7 text-[#62564e] sm:text-base">
        {children}
      </div>
    </section>
  );
}

export function Detail() {
  const { slug } = useParams();
  const [item, setItem] = useState<Culinary | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setItem(null);
    setImageFailed(false);
    setLoadFailed(false);

    if (!slug) {
      setLoading(false);
      setLoadFailed(true);
      return () => {
        active = false;
      };
    }

    fetchCulinaryDetail(slug)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-live="polite">
        <div className="mb-5 h-4 w-36 animate-pulse rounded bg-[#e9e3da]" />
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="aspect-[16/9] w-full animate-pulse bg-[#eee8df]" />
          <div className="space-y-4 p-6 sm:p-9">
            <div className="h-4 w-40 animate-pulse rounded bg-[#eee8df]" />
            <div className="h-9 w-3/4 animate-pulse rounded bg-[#eee8df]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#eee8df]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#eee8df]" />
          </div>
        </div>
      </main>
    );
  }

  if (!item || loadFailed) {
    return (
      <main className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
        <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-sm" aria-hidden="true">
          🍽️
        </span>
        <h1 className="font-serif text-2xl font-bold text-dark-brown sm:text-3xl">
          Jajanan khas tidak ditemukan
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-[#77716b]">
          Halaman mungkin sudah tidak tersedia atau terjadi kendala saat mengambil data.
        </p>
        <Link
          to="/katalog"
          className="mt-7 inline-flex items-center justify-center rounded-full bg-terracotta px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:opacity-90"
        >
          ← Kembali ke Katalog
        </Link>
      </main>
    );
  }

  const imageUrl = resolveImageUrl(item.imageUrl);

  return (
    <main className="bg-ivory pb-14 sm:pb-16">
      <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#77716b] sm:text-sm">
          <Link to="/" className="transition hover:text-terracotta">Beranda</Link>
          <span aria-hidden="true">/</span>
          <Link to="/katalog" className="transition hover:text-terracotta">Katalog</Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[48vw] truncate font-medium text-dark-brown" aria-current="page">{item.name}</span>
        </nav>

        <article className="overflow-hidden rounded-3xl border border-[#e9e3da] bg-white shadow-[0_16px_50px_rgba(68,53,46,0.08)]">
          <div className="relative isolate flex min-h-[240px] w-full items-center justify-center overflow-hidden bg-[#e9e0d3] sm:min-h-[320px] lg:min-h-[400px]">
            {imageUrl && !imageFailed ? (
              <>
                <img
                  src={imageUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-45 blur-xl"
                />
                <div className="absolute inset-0 bg-[#3b2b22]/15" />
                <img
                  src={imageUrl}
                  alt={`Jajanan khas ${item.name}`}
                  className="relative z-10 block max-h-[320px] w-full object-contain object-center sm:max-h-[380px] lg:max-h-[440px]"
                  fetchPriority="high"
                  onError={() => setImageFailed(true)}
                />
              </>
            ) : (
              <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-3 text-[#9a8e82] sm:min-h-[320px] lg:min-h-[400px]">
                <span className="text-5xl" aria-hidden="true">🍽️</span>
                <span className="text-xs font-medium tracking-wide">Foto belum tersedia</span>
              </div>
            )}
            {imageUrl && !imageFailed && (
              <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
            )}
            <div className="absolute bottom-4 left-4 right-4 z-30 flex flex-wrap gap-2 sm:bottom-6 sm:left-7 sm:right-7">
              {item.category?.name && (
                <span className="rounded-full border border-white/30 bg-white/95 px-3 py-1.5 text-xs font-semibold text-terracotta shadow-sm backdrop-blur">
                  {item.category.name}
                </span>
              )}
              {item.region?.name && (
                <span className="rounded-full border border-white/30 bg-white/95 px-3 py-1.5 text-xs font-semibold text-dark-brown shadow-sm backdrop-blur">
                  {item.region.name}
                </span>
              )}
            </div>
          </div>

          <div className="px-5 py-7 sm:px-8 sm:py-9 md:px-12 md:py-11">
            <div className="mx-auto max-w-4xl">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-terracotta sm:text-xs">
                Mengenal Warisan Rasa Banten
              </p>
              <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-dark-brown sm:text-4xl md:text-5xl">
                {item.name}
              </h1>

              {item.description && (
                <p className="mt-5 max-w-3xl text-base leading-8 text-[#62564e] sm:text-lg">
                  {item.description}
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[#eee8df] py-4 text-xs text-[#77716b] sm:text-sm">
                {item.category?.name && <span><strong className="font-semibold text-dark-brown">Kategori:</strong> {item.category.name}</span>}
                {item.region?.name && <span><strong className="font-semibold text-dark-brown">Wilayah:</strong> {item.region.name}</span>}
                {typeof item.viewCount === "number" && <span><strong className="font-semibold text-dark-brown">Dilihat:</strong> {item.viewCount.toLocaleString("id-ID")} kali</span>}
              </div>

              {item.history?.trim() && (
                <section className="mt-8 rounded-2xl bg-[#fbf9f5] p-5 sm:p-7">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-terracotta">Cerita di balik rasa</p>
                  <h2 className="mb-3 font-serif text-xl font-bold text-dark-brown sm:text-2xl">Sejarah dan Asal-usul</h2>
                  <div className="whitespace-pre-wrap break-words text-sm leading-7 text-[#62564e] sm:text-base">{item.history}</div>
                </section>
              )}

              {(item.ingredients?.trim() || item.steps?.trim()) && (
                <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                  <ContentSection eyebrow="Persiapan" title="Bahan-bahan" children={item.ingredients || ""} />
                  <ContentSection eyebrow="Proses memasak" title="Cara Pembuatan" children={item.steps || ""} />
                </div>
              )}

              <div className="mt-9 flex flex-col gap-3 border-t border-[#eee8df] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-[#77716b] sm:text-sm">
                  Temukan lebih banyak kekayaan jajanan khas dari berbagai wilayah Banten.
                </p>
                <Link
                  to="/katalog"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-terracotta px-5 py-2.5 text-sm font-semibold text-terracotta transition hover:bg-terracotta hover:text-white"
                >
                  ← Jelajahi Katalog
                </Link>
              </div>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}