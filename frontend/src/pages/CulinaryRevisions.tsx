import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

type Revision = {
  id: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  snapshot?: Record<string, any>;
  reason?: string | null;
  reviewNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  culinaryItem?: { id: number; name: string; slug?: string; status?: string; category?: { name: string }; region?: { name: string } };
  createdBy?: { id: number; name: string; email?: string };
  reviewedBy?: { id: number; name: string };
};

const statusLabel: Record<string, string> = {
  PENDING: "Menunggu review",
  APPROVED: "Disetujui & dipublikasikan",
  REJECTED: "Ditolak",
};

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString("id-ID");
}

function SnapshotDetails({ snapshot }: { snapshot?: Record<string, any> }) {
  if (!snapshot) return <p className="text-sm text-gray-500">Snapshot revisi tidak tersedia.</p>;
  const fields: Array<[string, any]> = [
    ["Nama kuliner", snapshot.name],
    ["Deskripsi", snapshot.description],
    ["Bahan-bahan", snapshot.ingredients],
    ["Cara pembuatan", snapshot.steps],
    ["Kategori ID", snapshot.categoryId],
    ["Wilayah ID", snapshot.regionId],
    ["URL foto", snapshot.imageUrl],
  ];
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-lg bg-white p-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">{value === null || value === undefined || value === "" ? "-" : String(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CulinaryRevisions() {
  const [user, setUser] = useState<any>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState<Revision | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const isAdmin = user?.role === "SUPER_ADMIN";

  const loadRevisions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = isAdmin
        ? await api.get("/admin/culinary-revisions", { params: { status: statusFilter } })
        : await api.get("/user/culinary-revisions");
      setRevisions(Array.isArray(response.data) ? response.data : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal memuat data revisi kuliner.");
      setRevisions([]);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, statusFilter]);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      setError("Sesi pengguna tidak ditemukan. Silakan login kembali.");
      setLoading(false);
      return;
    }
    try {
      setUser(JSON.parse(savedUser));
    } catch {
      setError("Data sesi tidak valid. Silakan login kembali.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void loadRevisions();
  }, [user, loadRevisions]);

  const review = async (revision: Revision, decision: "APPROVE" | "REJECT", note = "") => {
    if (decision === "REJECT" && !note.trim()) {
      setError("Catatan penolakan wajib diisi.");
      return;
    }
    const confirmation = decision === "APPROVE"
      ? `Setujui revisi #${revision.id} dan publikasikan snapshot baru?`
      : `Tolak revisi #${revision.id}?`;
    if (!window.confirm(confirmation)) return;

    setBusyId(revision.id);
    setError("");
    try {
      await api.patch(`/admin/culinary-revisions/${revision.id}/review`, {
        decision,
        ...(note.trim() ? { reviewNote: note.trim() } : {}),
      });
      setRejecting(null);
      setReviewNote("");
      await loadRevisions();
      window.alert(decision === "APPROVE" ? "Revisi disetujui dan dipublikasikan." : "Revisi berhasil ditolak.");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal memproses revisi. Muat ulang data dan periksa status revisi.");
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500">{error || "Memuat sesi pengguna..."}</div>;

  return (
    <section className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-serif font-bold text-terracotta">{isAdmin ? "Moderasi Revisi Kuliner" : "Riwayat Revisi Saya"}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {isAdmin
              ? "Tinjau snapshot perubahan. Versi terbit tetap tampil sampai revisi disetujui."
              : "Pantau status perubahan yang Anda ajukan pada kuliner yang telah diterbitkan."}
          </p>
        </div>
        {isAdmin && (
          <label className="text-sm text-gray-600">
            Status revisi
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="ml-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
              <option value="PENDING">Menunggu review</option>
              <option value="APPROVED">Disetujui</option>
              <option value="REJECTED">Ditolak</option>
            </select>
          </label>
        )}
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500">Memuat revisi...</div>
      ) : revisions.length === 0 ? (
        <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-gray-500">Belum ada data revisi pada status ini.</div>
      ) : (
        <div className="space-y-4">
          {revisions.map((revision) => (
            <article key={revision.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-dark-brown">{revision.culinaryItem?.name || revision.snapshot?.name || `Revisi #${revision.id}`}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${revision.status === "APPROVED" ? "bg-green-100 text-green-700" : revision.status === "REJECTED" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-800"}`}>
                      {statusLabel[revision.status] || revision.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Revisi #{revision.id} · Dibuat {formatDate(revision.createdAt)}
                    {revision.createdBy?.name ? ` · Oleh ${revision.createdBy.name}` : ""}
                  </p>
                  {revision.culinaryItem?.status && <p className="mt-1 text-xs text-gray-500">Status kuliner induk: {revision.culinaryItem.status}</p>}
                </div>
                {isAdmin && revision.status === "PENDING" && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busyId === revision.id} onClick={() => void review(revision, "APPROVE")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
                      {busyId === revision.id ? "Memproses..." : "Setujui & Publikasikan"}
                    </button>
                    <button type="button" disabled={busyId === revision.id} onClick={() => { setRejecting(revision); setReviewNote(""); }} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
                      Tolak
                    </button>
                  </div>
                )}
              </div>
              <div className="p-5">
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-terracotta">Lihat snapshot perubahan</summary>
                  <div className="mt-3 rounded-xl bg-gray-50 p-3">
                    <SnapshotDetails snapshot={revision.snapshot} />
                  </div>
                </details>
                {revision.reason && <p className="mt-3 text-sm text-gray-600">Keterangan: {revision.reason}</p>}
                {revision.reviewNote && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Catatan review: {revision.reviewNote}</p>}
                {revision.reviewedAt && <p className="mt-2 text-xs text-gray-500">Diproses {formatDate(revision.reviewedAt)}{revision.reviewedBy?.name ? ` oleh ${revision.reviewedBy.name}` : ""}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="revision-reject-title">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="border-b border-gray-100 p-5">
              <h2 id="revision-reject-title" className="text-lg font-bold text-dark-brown">Tolak Revisi #{rejecting.id}</h2>
              <p className="mt-1 text-sm text-gray-500">{rejecting.culinaryItem?.name || rejecting.snapshot?.name}</p>
            </div>
            <div className="p-5">
              <label htmlFor="revision-review-note" className="mb-2 block text-sm font-medium">Catatan penolakan <span className="text-red-600">*</span></label>
              <textarea id="revision-review-note" rows={5} maxLength={2000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm" placeholder="Jelaskan alasan revisi belum dapat disetujui..." />
              <p className="mt-1 text-right text-xs text-gray-400">{reviewNote.length}/2000 karakter</p>
            </div>
            <div className="flex justify-end gap-3 border-t border-gray-100 p-5">
              <button type="button" onClick={() => setRejecting(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm">Batal</button>
              <button type="button" disabled={!reviewNote.trim() || busyId === rejecting.id} onClick={() => void review(rejecting, "REJECT", reviewNote)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Konfirmasi Penolakan</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
