
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import DOMPurify from "dompurify";
import { api } from "../lib/api";

const RichTextEditor = lazy(() =>
  import("../components/RichTextEditor").then((module) => ({
    default: module.RichTextEditor,
  }))
);

type Status = "DRAFT" | "PUBLISHED";

type Kind =
  | "heading"
  | "paragraph"
  | "image"
  | "quote"
  | "list"
  | "button"
  | "columns"
  | "divider"
  | "table"
  | "legacy";

type Block = {
  id: string;
  type: Kind;
  text?: string;
  html?: string;
  level?: 2 | 3;
  url?: string;
  alt?: string;
  caption?: string;
  items?: string[];
  label?: string;
  left?: string;
  right?: string;
};

type Page = {
  id: number;
  title: string;
  slug: string;
  content: string;
  status: Status;
  updatedAt: string;
  _count?: {
    menus: number;
  };
};

const PREFIX = "RBD_BLOCKS_V1:";

const empty = {
  title: "",
  slug: "",
  content: "",
  status: "DRAFT" as Status,
};

const slugify = (v: string) =>
  v
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const safeUrl = (value = "") =>
  /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(value.trim())
    ? value.trim()
    : "#";

const sanitize = (html = "") =>
  DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: [
      "target",
      "rel",
      "style",
      "colspan",
      "rowspan",
      "scope",
    ],
  });

const STARTER = "<p>Mulai menulis konten di sini...</p>";

type UiIconName = "plus" | "external" | "grip" | "chevron-up" | "chevron-down" | "edit" | "trash";

function UiIcon({
  name,
  className = "h-4 w-4",
}: {
  name: UiIconName;
  className?: string;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "plus":
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "external":
      return <svg {...common}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></svg>;
    case "grip":
      return <svg {...common}><circle cx="9" cy="5" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="19" r="1" /></svg>;
    case "chevron-up":
      return <svg {...common}><path d="m6 14 6-6 6 6" /></svg>;
    case "chevron-down":
      return <svg {...common}><path d="m6 10 6 6 6-6" /></svg>;
    case "edit":
      return <svg {...common}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>;
    case "trash":
      return <svg {...common}><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></svg>;
  }
}

const makeBlock = (type: Kind): Block => ({
  id: crypto.randomUUID(),
  type,

  ...(type === "heading"
    ? { text: "Judul bagian", level: 2 as const }
    : {}),

  ...(type === "paragraph" ? { html: STARTER } : {}),

  ...(type === "image"
    ? { url: "", alt: "", caption: "" }
    : {}),

  ...(type === "quote"
    ? { html: "<p>Tulis kutipan di sini...</p>" }
    : {}),

  ...(type === "list"
    ? { items: ["Poin pertama", "Poin kedua"] }
    : {}),

  ...(type === "button"
    ? { label: "Pelajari lebih lanjut", url: "/" }
    : {}),

  ...(type === "columns"
    ? { left: "Kolom kiri", right: "Kolom kanan" }
    : {}),

  ...(type === "table"
    ? {
        html: "<table><tbody><tr><th><p>Kolom 1</p></th><th><p>Kolom 2</p></th></tr><tr><td><p>Isi 1</p></td><td><p>Isi 2</p></td></tr></tbody></table>",
      }
    : {}),
});

const parseBlocks = (content: string): Block[] | null => {
  if (!content?.startsWith(PREFIX)) return null;

  try {
    const value = JSON.parse(content.slice(PREFIX.length));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const serializeBlocks = (blocks: Block[]) =>
  PREFIX + JSON.stringify(blocks);

function BlockView({ block }: { block: Block }) {
  if (block.type === "legacy") {
    return (
      <div
        className="prose max-w-none"
        dangerouslySetInnerHTML={{
          __html: sanitize(block.html || ""),
        }}
      />
    );
  }

  if (block.type === "heading") {
    return (
      <div
        dangerouslySetInnerHTML={{
          __html: sanitize(
            block.html ||
              (block.level === 3
                ? `<h3>${block.text || ""}</h3>`
                : `<h2>${block.text || ""}</h2>`)
          ),
        }}
      />
    );
  }

  if (block.type === "paragraph") {
    return (
      <div
        className="prose max-w-none break-words"
        dangerouslySetInnerHTML={{
          __html: sanitize(
            block.html || `<p>${block.text || ""}</p>`
          ),
        }}
      />
    );
  }

  if (block.type === "quote") {
    return (
      <blockquote
        className="border-l-4 border-[#b47a5d] bg-[#faf7f2] px-5 py-4 text-lg italic text-[#60483d]"
        dangerouslySetInnerHTML={{
          __html: sanitize(
            block.html || `<p>${block.text || ""}</p>`
          ),
        }}
      />
    );
  }

  if (block.type === "table") {
    return (
      <div
        className="overflow-x-auto"
        dangerouslySetInnerHTML={{
          __html: sanitize(block.html || ""),
        }}
      />
    );
  }

  if (block.type === "image") {
    return (
      <figure>
        {block.url && (
          <img
            src={safeUrl(block.url)}
            alt={block.alt || ""}
            className="h-auto max-h-[520px] w-full rounded-xl object-cover"
          />
        )}

        {block.caption && (
          <figcaption className="mt-2 text-center text-sm text-gray-500">
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (block.type === "list") {
    return (
      <ul className="list-disc space-y-2 pl-6 text-gray-700">
        {(block.items || []).map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    );
  }

  if (block.type === "button") {
    return (
      <a
        href={safeUrl(block.url)}
        className="inline-flex rounded-lg bg-[#96513b] px-5 py-3 font-semibold text-white"
      >
        {block.label || "Selengkapnya"}
      </a>
    );
  }

  if (block.type === "columns") {
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <div
          className="rounded-xl bg-[#faf8f5] p-5"
          dangerouslySetInnerHTML={{
            __html: sanitize(block.left || ""),
          }}
        />

        <div
          className="rounded-xl bg-[#faf8f5] p-5"
          dangerouslySetInnerHTML={{
            __html: sanitize(block.right || ""),
          }}
        />
      </div>
    );
  }

  return <hr className="border-[#e9e3da]" />;
}

function BlockFields({
  block,
  update,
}: {
  block: Block;
  update: (patch: Partial<Block>) => void;
}) {
  const field = (
    label: string,
    value: string | undefined,
    key: keyof Block,
    multiline = false
  ) => (
    <label className="block text-xs font-semibold text-gray-600">
      {label}

      {multiline ? (
        <textarea
          rows={3}
          value={value || ""}
          onChange={(e) => update({ [key]: e.target.value })}
          className="mt-1 w-full rounded-lg border border-gray-200 p-3 text-sm font-normal"
        />
      ) : (
        <input
          value={value || ""}
          onChange={(e) => update({ [key]: e.target.value })}
          className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal"
        />
      )}
    </label>
  );

  if (block.type === "heading") {
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
          {field("Teks heading", block.text, "text")}

          <label className="text-xs font-semibold text-gray-600">
            Level

            <select
              value={block.level || 2}
              onChange={(e) =>
                update({
                  level: Number(e.target.value) as 2 | 3,
                })
              }
              className="mt-1 w-full rounded-lg border border-gray-200 p-2 text-sm"
            >
              <option value={2}>Heading 2</option>
              <option value={3}>Heading 3</option>
            </select>
          </label>
        </div>

        <RichTextEditor
          value={
            block.html ||
            `<h${block.level || 2}>${block.text || ""}</h${block.level || 2}>`
          }
          onChange={(html) => update({ html })}
          minHeight={80}
        />
      </div>
    );
  }

  if (
    block.type === "paragraph" ||
    block.type === "quote" ||
    block.type === "table"
  ) {
    return (
      <RichTextEditor
        value={
          block.html ||
          (block.text ? `<p>${block.text}</p>` : "")
        }
        onChange={(html) => update({ html })}
        minHeight={block.type === "table" ? 180 : 140}
      />
    );
  }

  if (block.type === "image") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {field("URL gambar", block.url, "url")}
        {field("Teks alternatif", block.alt, "alt")}
        {field("Caption", block.caption, "caption")}
      </div>
    );
  }

  if (block.type === "button") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {field("Label tombol", block.label, "label")}
        {field("URL tujuan", block.url, "url")}
      </div>
    );
  }

  if (block.type === "columns") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-gray-600">
          Konten kolom kiri

          <RichTextEditor
            value={block.left || ""}
            onChange={(left) => update({ left })}
            minHeight={110}
          />
        </label>

        <label className="block text-xs font-semibold text-gray-600">
          Konten kolom kanan

          <RichTextEditor
            value={block.right || ""}
            onChange={(right) => update({ right })}
            minHeight={110}
          />
        </label>
      </div>
    );
  }

  if (block.type === "legacy") {
    return (
      <div>
        <p className="mb-2 text-xs text-amber-700">
          Konten HTML lama dipertahankan. Pengeditan visual mengubahnya
          menjadi konten terstruktur.
        </p>

        <RichTextEditor
          value={block.html || ""}
          onChange={(html) => update({ html })}
          minHeight={220}
        />
      </div>
    );
  }

  if (block.type === "list") {
    return (
      <label className="block text-xs font-semibold text-gray-600">
        Daftar (satu item per baris)

        <textarea
          rows={4}
          value={(block.items || []).join("\n")}
          onChange={(e) =>
            update({ items: e.target.value.split("\n") })
          }
          className="mt-1 w-full rounded-lg border border-gray-200 p-3 text-sm font-normal"
        />
      </label>
    );
  }

  return (
    <p className="text-sm text-gray-500">
      Garis pemisah untuk membagi bagian konten.
    </p>
  );
}

function EditorLoading() {
  return (
    <div
      className="min-h-36 animate-pulse rounded-lg bg-gray-50"
      role="status"
      aria-label="Memuat editor konten"
    />
  );
}

export function Pages() {
  const [pages, setPages] = useState<Page[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | Status>("ALL");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [preview, setPreview] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [dragId, setDragId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const r = await api.get("/admin/pages");
      setPages(r.data);
      setError("");
    } catch (e: any) {
      setError(
        e.response?.data?.message || "Gagal memuat halaman CMS."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      pages.filter(
        (p) =>
          (filter === "ALL" || p.status === filter) &&
          `${p.title} ${p.slug}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [pages, filter, query]
  );

  const reset = () => {
    setEditingId(null);
    setForm(empty);
    setBlocks([]);
    setSlugTouched(false);
    setPreview(false);
  };

  const edit = (p: Page) => {
    const parsed = parseBlocks(p.content);

    setEditingId(p.id);

    setForm({
      title: p.title,
      slug: p.slug,
      content: p.content,
      status: p.status,
    });

    setBlocks(
      parsed || [
        {
          id: crypto.randomUUID(),
          type: "legacy",
          html: p.content,
        },
      ]
    );

    setSlugTouched(true);
    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const save = async (status: Status = form.status) => {
    if (!form.title.trim()) {
      setError("Judul halaman wajib diisi.");
      return;
    }

    if (!slugify(form.slug || form.title)) {
      setError("Permalink/slug wajib diisi.");
      return;
    }

    if (blocks.length === 0) {
      setError(
        "Tambahkan minimal satu blok konten sebelum menyimpan."
      );
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      ...form,
      status,
      title: form.title.trim(),
      slug: slugify(form.slug || form.title),
      content: serializeBlocks(
        blocks.map((b) => ({
          ...b,
          html: b.html ? sanitize(b.html) : undefined,
        }))
      ),
    };

    try {
      if (editingId) {
        await api.put(`/admin/pages/${editingId}`, payload);
      } else {
        await api.post("/admin/pages", payload);
      }

      setMessage(
        status === "PUBLISHED"
          ? "Halaman berhasil disimpan dan dipublikasikan."
          : "Halaman berhasil disimpan sebagai Draft."
      );

      reset();
      await load();
    } catch (e: any) {
      setError(
        e.response?.data?.message ||
          e.message ||
          "Halaman gagal disimpan."
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Page) => {
    if (p._count?.menus) {
      setError(
        "Halaman ini masih digunakan oleh menu. Ubah tujuan menu terlebih dahulu."
      );
      return;
    }

    if (
      !window.confirm(
        `Hapus halaman "${p.title}"? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/admin/pages/${p.id}`);
      setMessage("Halaman berhasil dihapus.");
      await load();
    } catch (e: any) {
      setError(
        e.response?.data?.message || "Halaman gagal dihapus."
      );
    }
  };

  const update = (id: string, patch: Partial<Block>) =>
    setBlocks((old) =>
      old.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );

  const move = (target: string) => {
    if (!dragId || dragId === target) return;

    setBlocks((old) => {
      const a = [...old];
      const from = a.findIndex((b) => b.id === dragId);
      const to = a.findIndex((b) => b.id === target);

      if (from < 0 || to < 0) return old;

      const [item] = a.splice(from, 1);
      a.splice(to, 0, item);

      return a;
    });

    setDragId(null);
  };

  const counts = {
    all: pages.length,
    draft: pages.filter((p) => p.status === "DRAFT").length,
    published: pages.filter((p) => p.status === "PUBLISHED").length,
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a66b54]">
            Content management system
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#49362e]">
            Manajemen Halaman
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Susun halaman menggunakan blok konten, lalu pratinjau
            sebelum dipublikasikan.
          </p>
        </div>

        <button
          onClick={() => {
            reset();
            document
              .getElementById("page-editor")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          className="rounded-xl bg-[#96513b] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <span className="inline-flex items-center gap-2">
            <UiIcon name="plus" />
            Buat halaman
          </span>
        </button>
      </header>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Semua halaman", value: counts.all },
          { label: "Draft", value: counts.draft },
          { label: "Published", value: counts.published },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-[#ece5dd] bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase text-gray-500">
              {c.label}
            </p>

            <p className="mt-2 text-3xl font-bold text-[#49362e]">
              {c.value}
            </p>
          </div>
        ))}
      </section>

      <section
        id="page-editor"
        className="overflow-hidden rounded-2xl border border-[#ece5dd] bg-white shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-[#eee8e1] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#49362e]">
              {editingId ? "Edit halaman" : "Block Editor + Rich Text"}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Format teks seperti pengolah kata, sisipkan tabel, dan
              susun blok konten.
            </p>
          </div>

          {editingId && (
            <button
              onClick={reset}
              className="text-sm text-gray-500"
            >
              Batal edit
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="space-y-5 p-5 sm:p-6"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">
              Judul halaman

              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({
                    ...form,
                    title: e.target.value,
                    ...(!slugTouched
                      ? { slug: slugify(e.target.value) }
                      : {}),
                  })
                }
                placeholder="Contoh: Profil Bawaslu"
                className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal"
              />
            </label>

            <label className="text-sm font-medium text-gray-700">
              Permalink / Slug

              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-gray-200">
                <span className="bg-gray-50 px-3 py-2.5 text-sm text-gray-400">
                  /halaman/
                </span>

                <input
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm({
                      ...form,
                      slug: slugify(e.target.value),
                    });
                  }}
                  placeholder="profil-bawaslu"
                  className="min-w-0 flex-1 px-3 py-2.5 font-normal"
                />
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[#49362e]">
                Konten halaman
              </h3>

              <p className="text-xs text-gray-500">
                Seret blok untuk mengubah urutan.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPreview(true)}
              className="rounded-lg border border-[#d8c8bb] px-4 py-2 text-sm font-semibold text-[#80503d]"
            >
              <span className="inline-flex items-center gap-2">
                Pratinjau
                <UiIcon name="external" className="h-4 w-4" />
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2 rounded-xl bg-[#faf8f5] p-3">
            {(
              [
                { type: "heading", label: "+ Heading" },
                { type: "paragraph", label: "+ Paragraf" },
                { type: "image", label: "+ Gambar" },
                { type: "quote", label: "+ Kutipan" },
                { type: "list", label: "+ Daftar" },
                { type: "columns", label: "+ Dua kolom" },
                { type: "table", label: "+ Tabel" },
                { type: "button", label: "+ Tombol" },
                { type: "divider", label: "+ Pemisah" },
              ] as { type: Kind; label: string }[]
            ).map((x) => (
              <button
                type="button"
                key={x.type}
                onClick={() =>
                  setBlocks((old) => [...old, makeBlock(x.type)])
                }
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-[#b47a5d]"
              >
                {x.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {blocks.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-gray-200 p-10 text-center">
                <p className="font-semibold text-gray-600">
                  Mulai susun halaman
                </p>

                <p className="mt-1 text-sm text-gray-400">
                  Pilih jenis blok di atas untuk menambahkan konten
                  pertama.
                </p>
              </div>
            ) : (
              blocks.map((b, index) => (
                <div
                  key={b.id}
                  draggable
                  onDragStart={() => setDragId(b.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => move(b.id)}
                  onDragEnd={() => setDragId(null)}
                  className={`rounded-xl border bg-white p-4 ${
                    dragId === b.id
                      ? "border-[#96513b] opacity-50"
                      : "border-gray-200"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex cursor-grab text-gray-400"
                        title="Seret untuk mengurutkan"
                        aria-label="Seret untuk mengurutkan"
                      >
                        <UiIcon name="grip" className="h-5 w-5" />
                      </span>

                      <span className="text-xs font-bold uppercase tracking-wide text-[#96513b]">
                        {index + 1}. {b.type}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                          setBlocks((old) => {
                            const a = [...old];
                            [a[index - 1], a[index]] = [
                              a[index],
                              a[index - 1],
                            ];
                            return a;
                          })
                        }
                        className="rounded border px-2 py-1 text-xs disabled:opacity-30"
                        aria-label={`Pindahkan blok ${index + 1} ke atas`}
                        title="Pindahkan ke atas"
                      >
                        <UiIcon name="chevron-up" />
                      </button>

                      <button
                        type="button"
                        disabled={index === blocks.length - 1}
                        onClick={() =>
                          setBlocks((old) => {
                            const a = [...old];
                            [a[index + 1], a[index]] = [
                              a[index],
                              a[index + 1],
                            ];
                            return a;
                          })
                        }
                        className="rounded border px-2 py-1 text-xs disabled:opacity-30"
                        aria-label={`Pindahkan blok ${index + 1} ke bawah`}
                        title="Pindahkan ke bawah"
                      >
                        <UiIcon name="chevron-down" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setBlocks((old) =>
                            old.filter((x) => x.id !== b.id)
                          )
                        }
                        className="rounded border border-red-100 px-2 py-1 text-xs text-red-600"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  <Suspense fallback={<EditorLoading />}>
                    <BlockFields
                      block={b}
                      update={(patch) => update(b.id, patch)}
                    />
                  </Suspense>

                  <div className="mt-3 rounded-lg bg-[#faf8f5] p-3">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                      Preview blok
                    </p>

                    <BlockView block={b} />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex flex-col gap-4 rounded-xl bg-[#faf8f5] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#49362e]">
                Status publikasi
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Draft tidak tampil di website publik.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  saving ||
                  !form.title.trim() ||
                  !form.slug.trim() ||
                  blocks.length === 0
                }
                onClick={() => void save("DRAFT")}
                className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Draft"}
              </button>

              <button
                type="button"
                disabled={
                  saving ||
                  !form.title.trim() ||
                  !form.slug.trim() ||
                  blocks.length === 0
                }
                onClick={() => void save("PUBLISHED")}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Publikasikan"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={reset}
              disabled={saving}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 disabled:opacity-50"
            >
              Kosongkan form
            </button>

            <span className="ml-auto text-xs text-gray-400">
              {blocks.length} blok konten
            </span>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#ece5dd] bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#49362e]">
              Semua halaman
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Daftar halaman CMS dan status publikasinya.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul atau slug..."
              className="rounded-lg border px-3 py-2 text-sm"
            />

            <select
              value={filter}
              onChange={(e) =>
                setFilter(e.target.value as "ALL" | Status)
              }
              className="rounded-lg border bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">Semua status</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>

            <button
              onClick={() => void load()}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
            >
              Muat ulang
            </button>
          </div>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-gray-500">
            Memuat halaman...
          </p>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">
            Belum ada halaman yang sesuai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#faf8f5] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Halaman</th>
                  <th className="px-5 py-3">Permalink</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Menu terhubung</th>
                  <th className="px-5 py-3">Diperbarui</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-4 font-semibold">
                      {p.title}
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      /halaman/{p.slug}
                    </td>

                    <td className="px-5 py-4">{p.status}</td>

                    <td className="px-5 py-4">
                      {p._count?.menus ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      {new Date(p.updatedAt).toLocaleDateString("id-ID")}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Edit halaman ${p.title}`}
                          title="Edit halaman"
                          onClick={() => edit(p)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8d9ce] bg-white text-base text-[#96513b] transition hover:bg-[#faf3ec] focus:outline-none focus:ring-2 focus:ring-[#b47a5d]/40"
                        >
                          <UiIcon name="edit" />
                        </button>

                        <button
                          type="button"
                          aria-label={`Hapus halaman ${p.title}`}
                          title="Hapus halaman"
                          onClick={() => void remove(p)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-white text-base text-red-600 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-200"
                        >
                          <UiIcon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {preview && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-black/60 p-3 sm:p-6">
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col overflow-hidden rounded-2xl bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <div>
                <h2 className="font-bold">Pratinjau halaman</h2>

                <p className="text-xs text-gray-500">
                  {form.title || "Tanpa judul"} · belum dipublikasikan
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDevice("desktop")}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    device === "desktop"
                      ? "bg-gray-900 text-white"
                      : ""
                  }`}
                >
                  Desktop
                </button>

                <button
                  onClick={() => setDevice("mobile")}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    device === "mobile"
                      ? "bg-gray-900 text-white"
                      : ""
                  }`}
                >
                  Mobile
                </button>

                <button
                  onClick={() => setPreview(false)}
                  className="rounded-lg bg-[#96513b] px-4 py-2 text-sm font-semibold text-white"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#f3f0eb] p-4">
              <div
                className={`mx-auto min-h-full rounded-xl bg-white p-6 shadow-sm sm:p-10 ${
                  device === "mobile" ? "max-w-[390px]" : "max-w-5xl"
                }`}
              >
                <h1 className="mb-8 text-center text-3xl font-bold text-[#49362e]">
                  {form.title || "Judul halaman"}
                </h1>

                <div className="space-y-7">
                  {blocks.map((b) => (
                    <BlockView key={b.id} block={b} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}