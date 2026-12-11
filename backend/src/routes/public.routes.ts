import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { cloudinary } from "../config/cloudinary.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

export const publicRouter = Router();

// ==========================================
// KONFIGURASI UPLOAD GAMBAR (CLOUDINARY)
// ==========================================
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "rasa-banten", // Nama folder di Cloudinary
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [{ width: 1000, crop: "limit" }], // Optimasi
  } as any,
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maksimal 5MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Hanya file gambar yang diizinkan"));
  }
});

// Upload hero memakai folder dan transformasi terpisah dari foto kuliner.
const heroStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "rasa-banten/hero",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
    transformation: [{ width: 1800, crop: "limit", quality: "auto", fetch_format: "auto" }],
  } as any,
});
const heroUpload = multer({
  storage: heroStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Format gambar harus JPG, PNG, WebP, atau AVIF"));
  },
});
const handleHeroUpload = (req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) => {
  heroUpload.single("image")(req, res, (error: unknown) => {
    if (error) {
      const message = error instanceof Error ? error.message : "Upload gambar gagal";
      const isFileTooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      const isInvalidFormat = message.includes("Format gambar harus");
      const status = isFileTooLarge ? 413 : isInvalidFormat ? 400 : 502;
      const userMessage = isFileTooLarge
        ? "Ukuran gambar maksimal 8 MB"
        : isInvalidFormat
          ? message
          : "Layanan penyimpanan gambar sedang bermasalah. Silakan coba lagi.";
      if (status === 502) console.error("Hero image storage upload failed:", error);
      return res.status(status).json({ message: userMessage });
    }
    next();
  });
};

// ==========================================
// RUTE PUBLIK
// ==========================================

publicRouter.get("/categories", async (_req, res) => {
  const data = await prisma.category.findMany({ orderBy: { name: "asc" } });
  res.json(data);
});

publicRouter.get("/regions", async (_req, res) => {
  const data = await prisma.region.findMany({ orderBy: { name: "asc" } });
  res.json(data);
});

publicRouter.get("/culinary", async (req, res) => {
  const { q, category, region, featured, page = "1", limit = "12" } = req.query as Record<string, string>;
  const take = Math.min(Number(limit) || 12, 50);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

  const where: any = { status: "PUBLISHED" };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }
  if (category) where.category = { slug: category };
  if (region) where.region = { slug: region };
  if (featured === "true") where.isFeatured = true;

  const [items, total] = await Promise.all([
    prisma.culinaryItem.findMany({
      where,
      include: { category: true, region: true },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take, skip,
    }),
    prisma.culinaryItem.count({ where }),
  ]);

  res.json({
    data: items,
    meta: { page: Number(page), limit: take, total, totalPages: Math.ceil(total / take) },
  });
});

publicRouter.get("/culinary/:slug", async (req, res) => {
  const item = await prisma.culinaryItem.findUnique({
    where: { slug: req.params.slug },
    include: { category: true, region: true },
  });
  if (!item || item.status !== "PUBLISHED") {
    return res.status(404).json({ message: "Kuliner tidak ditemukan" });
  }
  await prisma.culinaryItem.update({
    where: { id: item.id },
    data: { viewCount: { increment: 1 } },
  });
  res.json(item);
});

publicRouter.get("/settings", async (_req, res) => {
  try {
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    const settings = await prisma.setting.findMany({ select: { key: true, value: true } });
    const formatted = settings.reduce((acc: Record<string, string>, curr: any) => ({ ...acc, [curr.key]: curr.value }), {});
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil pengaturan" });
  }
});

publicRouter.get("/menus", async (_req, res) => {
  try {
    const rows = await prisma.menuItem.findMany({
      where: {
        isActive: true,
        OR: [
          { destinationType: { not: "PAGE" } },
          { page: { is: { status: "PUBLISHED" } } },
        ],
      },
      include: { page: { select: { id: true, title: true, slug: true, status: true } } },
      orderBy: [{ parentId: "asc" }, { order: "asc" }, { id: "asc" }],
    });
    const nodes = new Map<number, any>();
    const roots: any[] = [];
    for (const row of rows) nodes.set(row.id, { ...row, children: [] });
    for (const row of rows) {
      const node = nodes.get(row.id);
      if (row.parentId === null) roots.push(node);
      else nodes.get(row.parentId)?.children.push(node);
    }
    res.json(roots);
  } catch (error) {
    console.error("Gagal mengambil menu publik:", error);
    res.status(500).json({ message: "Gagal mengambil menu navigasi" });
  }
});

publicRouter.get("/pages", async (_req, res) => {
  try {
    const pages = await prisma.page.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { title: "asc" },
    });
    res.json(pages);
  } catch (error) {
    console.error("Gagal mengambil halaman publik:", error);
    res.status(500).json({ message: "Gagal mengambil data halaman" });
  }
});

publicRouter.get("/pages/:slug", async (req, res) => {
  try {
    const page = await prisma.page.findFirst({
      where: { slug: req.params.slug, status: "PUBLISHED" },
    });
    if (!page) return res.status(404).json({ message: "Halaman tidak ditemukan" });
    res.json(page);
  } catch (error) {
    console.error("Gagal mengambil detail halaman publik:", error);
    res.status(500).json({ message: "Gagal mengambil data halaman" });
  }
});

// ==========================================
// SISTEM REVISI KULINER (VERSI PUBLIK TIDAK DITIMPA)
// ==========================================
const buildRevisionSnapshot = (current: any, body: any, imageUrl: string | null) => ({
  name: String(body.name ?? current.name).trim(),
  description: String(body.description ?? current.description).trim(),
  ingredients: String(body.ingredients ?? current.ingredients ?? "").trim(),
  steps: String(body.steps ?? current.steps ?? "").trim(),
  history: current.history ?? null,
  originStory: current.originStory ?? null,
  imageUrl,
  categoryId: Number(body.categoryId ?? current.categoryId),
  regionId: Number(body.regionId ?? current.regionId),
});

const validateRevisionSnapshot = async (tx: any, snapshot: any) => {
  if (!snapshot.name || !snapshot.description || !snapshot.ingredients || !snapshot.steps) {
    throw new Error("REVISION_REQUIRED_FIELDS");
  }
  if (!Number.isInteger(snapshot.categoryId) || !Number.isInteger(snapshot.regionId)) {
    throw new Error("REVISION_INVALID_TAXONOMY");
  }
  const [category, region] = await Promise.all([
    tx.category.findUnique({ where: { id: snapshot.categoryId }, select: { id: true } }),
    tx.region.findUnique({ where: { id: snapshot.regionId }, select: { id: true } }),
  ]);
  if (!category || !region) throw new Error("REVISION_INVALID_TAXONOMY");
};

publicRouter.get("/admin/culinary-revisions", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "PENDING";
    const where: any = {};
    if (["PENDING", "APPROVED", "REJECTED"].includes(status)) where.status = status;
    const revisions = await prisma.culinaryRevision.findMany({
      where, include: { culinaryItem: { include: { category: true, region: true } }, createdBy: { select: { id: true, name: true, email: true } }, reviewedBy: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    });
    res.json(revisions);
  } catch (error) {
    console.error("Gagal mengambil revisi kuliner:", error);
    res.status(500).json({ message: "Gagal mengambil revisi kuliner" });
  }
});

publicRouter.get("/user/culinary-revisions", requireAuth, requireRole("USER"), async (req, res) => {
  try {
    const userId = Number((req as any).user.userId);
    const revisions = await prisma.culinaryRevision.findMany({
      where: { createdByUserId: userId }, include: { culinaryItem: { select: { id: true, name: true, slug: true, status: true } }, reviewedBy: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    });
    res.json(revisions);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil riwayat revisi" });
  }
});

publicRouter.patch("/admin/culinary-revisions/:id/review", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const revisionId = Number(req.params.id);
    const reviewerId = Number((req as any).user.userId);
    const { decision, reviewNote } = req.body;
    if (!Number.isInteger(revisionId) || revisionId <= 0 || !["APPROVE", "REJECT"].includes(decision)) {
      return res.status(400).json({ message: "Keputusan atau ID revisi tidak valid" });
    }
    if (decision === "REJECT" && (typeof reviewNote !== "string" || !reviewNote.trim())) {
      return res.status(400).json({ message: "Alasan penolakan revisi wajib diisi" });
    }
    const result = await prisma.$transaction(async (tx) => {
      const revision = await tx.culinaryRevision.findUnique({ where: { id: revisionId }, include: { culinaryItem: true } });
      if (!revision) throw new Error("REVISION_NOT_FOUND");
      if (revision.status !== "PENDING") throw new Error("REVISION_ALREADY_REVIEWED");
      if (revision.culinaryItem.status !== "PUBLISHED") throw new Error("REVISION_PARENT_NOT_PUBLISHED");
      const newerPending = await tx.culinaryRevision.findFirst({
        where: { culinaryItemId: revision.culinaryItemId, status: "PENDING", createdAt: { gt: revision.createdAt } },
        select: { id: true },
      });
      if (newerPending) throw new Error("REVISION_SUPERSEDED");
      if (decision === "REJECT") {
        return tx.culinaryRevision.update({ where: { id: revisionId }, data: { status: "REJECTED", reviewedByUserId: reviewerId, reviewedAt: new Date(), reviewNote: reviewNote.trim() } });
      }
      const snapshot = revision.snapshot as any;
      await validateRevisionSnapshot(tx, snapshot);
      const current = revision.culinaryItem;
      const slugBase = snapshot.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const slug = `${slugBase}-${Date.now()}`;
      await tx.culinaryItem.update({
        where: { id: current.id },
        data: { name: snapshot.name, slug, description: snapshot.description, ingredients: snapshot.ingredients, steps: snapshot.steps, history: snapshot.history, originStory: snapshot.originStory, imageUrl: snapshot.imageUrl, categoryId: snapshot.categoryId, regionId: snapshot.regionId, status: "PUBLISHED", rejectionReason: null },
      });
      await tx.culinaryModerationHistory.create({
        data: { culinaryItemId: current.id, actorUserId: reviewerId, action: "REVISION_APPROVED", fromStatus: "PUBLISHED", toStatus: "PUBLISHED", reason: `Revisi #${revision.id} dipublikasikan` },
      });
      return tx.culinaryRevision.update({ where: { id: revisionId }, data: { status: "APPROVED", reviewedByUserId: reviewerId, reviewedAt: new Date(), reviewNote: reviewNote?.trim() || null } });
    });
    res.json({ message: decision === "APPROVE" ? "Revisi disetujui dan dipublikasikan" : "Revisi ditolak", revision: result });
  } catch (error) {
    if (error instanceof Error && error.message === "REVISION_NOT_FOUND") return res.status(404).json({ message: "Revisi tidak ditemukan" });
    if (error instanceof Error && error.message === "REVISION_ALREADY_REVIEWED") return res.status(409).json({ message: "Revisi sudah pernah diproses" });
    if (error instanceof Error && error.message === "REVISION_PARENT_NOT_PUBLISHED") return res.status(409).json({ message: "Versi induk tidak lagi berstatus PUBLISHED; revisi tidak dapat diterapkan" });
    if (error instanceof Error && error.message === "REVISION_SUPERSEDED") return res.status(409).json({ message: "Ada revisi yang lebih baru untuk kuliner ini. Proses revisi terbaru terlebih dahulu" });
    if (error instanceof Error && error.message === "REVISION_REQUIRED_FIELDS") return res.status(400).json({ message: "Nama, deskripsi, bahan, dan langkah memasak wajib diisi" });
    if (error instanceof Error && error.message === "REVISION_INVALID_TAXONOMY") return res.status(400).json({ message: "Kategori atau wilayah tidak valid" });
    console.error("Gagal memproses revisi:", error);
    res.status(500).json({ message: "Gagal memproses revisi kuliner" });
  }
});

// ==========================================
// RUTE ADMIN KULINER
// ==========================================

publicRouter.get("/admin/culinary", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { q = "", categoryId = "", regionId = "", status = "", page = "1", limit = "10" } =
      req.query as Record<string, string>;
    const parsedLimit = Number.parseInt(limit, 10);
    const take = [5, 10, 25, 50, 100].includes(parsedLimit) ? parsedLimit : 10;
    const requestedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const where: any = {};

    if (q.trim()) {
      where.OR = [
        { name: { contains: q.trim(), mode: "insensitive" } },
        { description: { contains: q.trim(), mode: "insensitive" } },
      ];
    }
    if (categoryId && Number.isInteger(Number(categoryId))) where.categoryId = Number(categoryId);
    if (regionId && Number.isInteger(Number(regionId))) where.regionId = Number(regionId);
    if (["PUBLISHED", "DRAFT", "PENDING", "REJECTED"].includes(status)) where.status = status;

    const total = await prisma.culinaryItem.count({ where });
    const totalPages = Math.ceil(total / take);
    const currentPage = totalPages === 0 ? 1 : Math.min(requestedPage, totalPages);
    const data = await prisma.culinaryItem.findMany({
      where,
      include: { category: true, region: true },
      orderBy: { createdAt: "desc" },
      take,
      skip: (currentPage - 1) * take,
    });
    res.json({ data, meta: { page: currentPage, limit: take, total, totalPages } });
  } catch (error) {
    console.error("Gagal mengambil data kuliner Admin:", error);
    res.status(500).json({ message: "Gagal mengambil data kuliner" });
  }
});

// PERBAIKAN: Slug diberi timestamp agar unik
publicRouter.post("/admin/culinary", requireAuth, requireRole("SUPER_ADMIN"), upload.single("image"), async (req, res) => {
  try {
    const { name, description, ingredients, steps, categoryId, regionId } = req.body;
    let imageUrl = null;
    if (req.file) imageUrl = req.file.path; // URL dari Cloudinary

    // Menambahkan timestamp agar slug unik
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") + "-" + Date.now();

    const item = await prisma.culinaryItem.create({
      data: { name, slug, description, ingredients, steps, imageUrl, categoryId: Number(categoryId), regionId: Number(regionId), status: "PUBLISHED" },
    });
    res.status(201).json(item);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal menyimpan data" });
  }
});

// PERBAIKAN: Slug diberi timestamp agar unik saat update
publicRouter.put("/admin/culinary/:id", requireAuth, requireRole("SUPER_ADMIN"), upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, ingredients, steps, categoryId, regionId } = req.body;
    const currentItem = await prisma.culinaryItem.findUnique({ where: { id: Number(id) } });
    if (!currentItem) return res.status(404).json({ message: "Data tidak ditemukan" });

    let imageUrl = currentItem.imageUrl;
    if (req.file) imageUrl = req.file.path; // URL dari Cloudinary

    if (currentItem.status === "PUBLISHED") {
      const snapshot = buildRevisionSnapshot(currentItem, req.body, imageUrl);
      await validateRevisionSnapshot(prisma, snapshot);
      const revision = await prisma.culinaryRevision.create({ data: { culinaryItemId: currentItem.id, createdByUserId: Number((req as any).user.userId), status: "PENDING", snapshot, reason: "Perubahan data kuliner terbit" } });
      return res.status(202).json({ message: "Perubahan disimpan sebagai revisi dan menunggu moderasi", revisionCreated: true, revisionId: revision.id, status: revision.status });
    }

    // Data non-publik dapat diperbarui langsung.
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") + "-" + Date.now();

    const updated = await prisma.culinaryItem.update({
      where: { id: Number(id) },
      data: { name, slug, description, ingredients, steps, imageUrl, categoryId: Number(categoryId), regionId: Number(regionId) },
    });
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengupdate data" });
  }
});

publicRouter.delete("/admin/culinary/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.culinaryItem.delete({ where: { id: Number(id) } });
    res.json({ message: "Data berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus data" });
  }
});

publicRouter.patch("/admin/culinary/:id/status", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    const actorUserId = Number((req as any).user.userId);
    const { status, rejectionReason } = req.body;

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ message: "ID kuliner tidak valid" });
    }
    if (status !== "PUBLISHED" && status !== "REJECTED") {
      return res.status(400).json({ message: "Status moderasi tidak valid" });
    }
    if (status === "REJECTED" && (typeof rejectionReason !== "string" || !rejectionReason.trim())) {
      return res.status(400).json({ message: "Catatan penolakan wajib diisi" });
    }

    const reason = status === "REJECTED" ? rejectionReason.trim() : null;
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.culinaryItem.findUnique({ where: { id: itemId } });
      if (!current) throw new Error("CULINARY_NOT_FOUND");

      const updated = await tx.culinaryItem.update({
        where: { id: itemId },
        data: { status, rejectionReason: reason },
      });
      await tx.culinaryModerationHistory.create({
        data: {
          culinaryItemId: itemId, actorUserId,
          action: status === "REJECTED" ? "REJECTED" : "APPROVED",
          fromStatus: current.status, toStatus: status, reason,
        },
      });
      return updated;
    });

    res.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "CULINARY_NOT_FOUND") {
      return res.status(404).json({ message: "Data kuliner tidak ditemukan" });
    }
    console.error("Gagal mengubah status kuliner:", error);
    res.status(500).json({ message: "Gagal mengubah status" });
  }
});

publicRouter.patch("/admin/culinary/:id/featured", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { id } = req.params;
    const { isFeatured } = req.body;
    const updated = await prisma.culinaryItem.update({ where: { id: Number(id) }, data: { isFeatured } });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengubah status unggulan" });
  }
});

publicRouter.get("/admin/stats", requireAuth, requireRole("SUPER_ADMIN"), async (_req, res) => {
  try {
    const [totalCulinary, totalUsers, totalPending, totalCategories] = await Promise.all([
      prisma.culinaryItem.count(),
      prisma.user.count(),
      prisma.culinaryItem.count({ where: { status: "PENDING" } }),
      prisma.category.count()
    ]);
    res.json({ totalCulinary, totalUsers, totalPending, totalCategories });
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil data statistik" });
  }
});

// ==========================================
// RUTE ADMIN: KATEGORI & WILAYAH
// ==========================================
publicRouter.post("/admin/categories", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { name, description } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const cat = await prisma.category.create({ data: { name, slug, description } });
    res.status(201).json(cat);
  } catch (error) {
    res.status(500).json({ message: "Gagal menambah kategori" });
  }
});

publicRouter.put("/admin/categories/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { name, description } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const cat = await prisma.category.update({ where: { id: Number(req.params.id) }, data: { name, slug, description } });
    res.json(cat);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengupdate kategori" });
  }
});

publicRouter.delete("/admin/categories/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    await prisma.category.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Kategori dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus kategori" });
  }
});

publicRouter.post("/admin/regions", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { name, type } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const reg = await prisma.region.create({ data: { name, slug, type } });
    res.status(201).json(reg);
  } catch (error) {
    res.status(500).json({ message: "Gagal menambah wilayah" });
  }
});

publicRouter.put("/admin/regions/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { name, type } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const reg = await prisma.region.update({ where: { id: Number(req.params.id) }, data: { name, slug, type } });
    res.json(reg);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengupdate wilayah" });
  }
});

publicRouter.delete("/admin/regions/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    await prisma.region.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Wilayah dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus wilayah" });
  }
});

// ==========================================
// RUTE ADMIN: SETTINGS, MENUS, PAGES
// ==========================================
publicRouter.post("/admin/settings/hero-image", requireAuth, requireRole("SUPER_ADMIN"), handleHeroUpload, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Pilih gambar hero terlebih dahulu" });
    const imageUrl = (req.file as Express.Multer.File & { path?: string }).path;
    if (!imageUrl) return res.status(500).json({ message: "URL gambar dari Cloudinary tidak tersedia" });

    // Simpan URL hanya setelah upload berhasil; aset sebelumnya tidak dihapus otomatis.
    const setting = await prisma.setting.upsert({
      where: { key: "hero_image" },
      update: { value: imageUrl },
      create: { key: "hero_image", value: imageUrl },
    });
    res.status(201).json({ message: "Gambar hero berhasil diunggah", url: setting.value });
  } catch (error) {
    console.error("Gagal mengunggah gambar hero:", error);
    res.status(500).json({ message: "Gagal mengunggah gambar hero" });
  }
});

publicRouter.post("/admin/settings", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const settings = req.body;
    for (const [key, value] of Object.entries(settings)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }
    res.json({ message: "Pengaturan berhasil disimpan" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menyimpan pengaturan" });
  }
});

const MENU_DESTINATIONS = ["PAGE", "CUSTOM_URL", "NONE"] as const;
const MENU_INTERACTIONS = ["TOGGLE", "NAVIGATE_AND_TOGGLE", "NAVIGATE"] as const;
const PAGE_STATUSES = ["DRAFT", "PUBLISHED"] as const;

const parsePositiveId = (value: unknown): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};
const normalizeSlug = (value: string): string =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const validateMenuPayload = async (tx: any, body: any, currentId?: number) => {
  const label = typeof body.label === "string" ? body.label.trim() : "";
  if (!label || label.length > 100) throw new Error("MENU_INVALID_LABEL");
  const destinationType = body.destinationType ?? "CUSTOM_URL";
  const interactionType = body.interactionType ?? "NAVIGATE";
  if (!MENU_DESTINATIONS.includes(destinationType)) throw new Error("MENU_INVALID_DESTINATION");
  if (!MENU_INTERACTIONS.includes(interactionType)) throw new Error("MENU_INVALID_INTERACTION");

  const parentId = body.parentId === null || body.parentId === "" || body.parentId === undefined
    ? null : parsePositiveId(body.parentId);
  if (body.parentId !== null && body.parentId !== "" && body.parentId !== undefined && parentId === null)
    throw new Error("MENU_INVALID_PARENT");
  if (currentId && parentId === currentId) throw new Error("MENU_PARENT_CYCLE");

  if (parentId !== null) {
    const parent = await tx.menuItem.findUnique({ where: { id: parentId }, select: { id: true } });
    if (!parent) throw new Error("MENU_PARENT_NOT_FOUND");
    let cursor: number | null = parentId;
    const visited = new Set<number>();
    while (cursor !== null) {
      if (cursor === currentId) throw new Error("MENU_PARENT_CYCLE");
      if (visited.has(cursor)) throw new Error("MENU_EXISTING_CYCLE");
      visited.add(cursor);
      const ancestor: { parentId: number | null } | null = await tx.menuItem.findUnique({
        where: { id: cursor }, select: { parentId: true },
      });
      cursor = ancestor?.parentId ?? null;
    }
  }

  let pageId: number | null = null;
  let customUrl: string | null = null;
  let path = "/";
  if (destinationType === "PAGE") {
    pageId = parsePositiveId(body.pageId);
    if (!pageId) throw new Error("MENU_PAGE_REQUIRED");
    const page = await tx.page.findUnique({ where: { id: pageId }, select: { slug: true } });
    if (!page) throw new Error("MENU_PAGE_NOT_FOUND");
    path = `/halaman/${page.slug}`;

  } else if (destinationType === "CUSTOM_URL") {
    if (typeof body.customUrl !== "string" || !body.customUrl.trim()) {
      throw new Error("MENU_URL_REQUIRED");
    }

    const normalizedCustomUrl: string = body.customUrl.trim();

    if (
      normalizedCustomUrl.length > 2048 ||
      /[\\\r\n]/.test(normalizedCustomUrl) ||
      normalizedCustomUrl.startsWith("//") ||
      (!normalizedCustomUrl.startsWith("/") &&
        !/^https?:\/\//i.test(normalizedCustomUrl))
    ) {
      throw new Error("MENU_URL_INVALID");
    }

    customUrl = normalizedCustomUrl;
    path = normalizedCustomUrl;
  }
  const order = body.order === undefined || body.order === "" ? 0 : Number(body.order);
  if (!Number.isInteger(order) || order < 0) throw new Error("MENU_INVALID_ORDER");
  const isActive = body.isActive === undefined ? true : body.isActive;
  if (typeof isActive !== "boolean") throw new Error("MENU_INVALID_ACTIVE");
  return { label, path, parentId, destinationType, pageId, customUrl, interactionType, order, isActive };
};

const cmsError = (res: any, error: any, entity: "menu" | "page") => {
  const messages: Record<string, [number, string]> = {
    MENU_INVALID_LABEL: [400, "Label menu wajib diisi dan maksimal 100 karakter"],
    MENU_INVALID_DESTINATION: [400, "Jenis tujuan menu tidak valid"],
    MENU_INVALID_INTERACTION: [400, "Jenis interaksi menu tidak valid"],
    MENU_INVALID_PARENT: [400, "ID menu induk tidak valid"],
    MENU_PARENT_CYCLE: [400, "Struktur menu tidak boleh membentuk siklus"],
    MENU_EXISTING_CYCLE: [409, "Struktur menu saat ini memiliki siklus"],
    MENU_PARENT_NOT_FOUND: [404, "Menu induk tidak ditemukan"],
    MENU_PAGE_REQUIRED: [400, "pageId wajib diisi untuk tujuan PAGE"],
    MENU_PAGE_NOT_FOUND: [404, "Halaman tujuan tidak ditemukan"],
    MENU_URL_REQUIRED: [400, "customUrl wajib diisi untuk tujuan CUSTOM_URL"],
    MENU_URL_INVALID: [400, "URL harus berupa path internal atau URL HTTP(S)"],
    MENU_INVALID_ORDER: [400, "Urutan menu harus bilangan bulat non-negatif"],
    MENU_INVALID_ACTIVE: [400, "isActive harus berupa boolean"],
    PAGE_INVALID_FIELDS: [400, "Judul, slug, dan konten wajib diisi"],
    PAGE_INVALID_STATUS: [400, "Status halaman harus DRAFT atau PUBLISHED"],
  };
  const entry = messages[error?.message];
  if (entry) return res.status(entry[0]).json({ message: entry[1] });
  if (error?.code === "P2002") return res.status(409).json({ message: entity === "page" ? "Slug halaman sudah digunakan" : "Konflik data menu" });
  if (error?.code === "P2003") return res.status(409).json({ message: "Data masih terhubung dengan data lain" });
  if (error?.code === "P2025") return res.status(404).json({ message: entity === "page" ? "Halaman tidak ditemukan" : "Menu tidak ditemukan" });
  console.error(`Gagal memproses CMS ${entity}:`, error);
  return res.status(500).json({ message: entity === "page" ? "Gagal memproses halaman" : "Gagal memproses menu" });
};

// ADMIN MENUS
publicRouter.get("/admin/menus", requireAuth, requireRole("SUPER_ADMIN"), async (_req, res) => {
  try {
    const menus = await prisma.menuItem.findMany({
      include: { page: { select: { id: true, title: true, slug: true, status: true } } },
      orderBy: [{ parentId: "asc" }, { order: "asc" }, { id: "asc" }],
    });
    res.json(menus);
  } catch (error) {
    console.error("Gagal mengambil menu admin:", error);
    res.status(500).json({ message: "Gagal mengambil data menu" });
  }
});
publicRouter.post("/admin/menus", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const data = await validateMenuPayload(prisma, req.body);
    res.status(201).json(await prisma.menuItem.create({ data }));
  } catch (error) { return cmsError(res, error, "menu"); }
});
publicRouter.put("/admin/menus/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: "ID menu tidak valid" });
    if (!await prisma.menuItem.findUnique({ where: { id }, select: { id: true } }))
      return res.status(404).json({ message: "Menu tidak ditemukan" });
    const data = await validateMenuPayload(prisma, req.body, id);
    res.json(await prisma.menuItem.update({ where: { id }, data }));
  } catch (error) { return cmsError(res, error, "menu"); }
});
publicRouter.patch("/admin/menus/:id/status", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: "ID menu tidak valid" });
    if (typeof req.body.isActive !== "boolean") return res.status(400).json({ message: "isActive harus berupa boolean" });
    res.json(await prisma.menuItem.update({ where: { id }, data: { isActive: req.body.isActive } }));
  } catch (error) { return cmsError(res, error, "menu"); }
});
publicRouter.delete("/admin/menus/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: "ID menu tidak valid" });
    const menu = await prisma.menuItem.findUnique({ where: { id }, select: { id: true, _count: { select: { children: true } } } });
    if (!menu) return res.status(404).json({ message: "Menu tidak ditemukan" });
    if (menu._count.children) return res.status(409).json({ message: "Hapus atau pindahkan submenu terlebih dahulu" });
    await prisma.menuItem.delete({ where: { id } });
    res.json({ message: "Menu berhasil dihapus" });
  } catch (error) { return cmsError(res, error, "menu"); }
});

// ADMIN PAGES
publicRouter.get("/admin/pages", requireAuth, requireRole("SUPER_ADMIN"), async (_req, res) => {
  try {
    res.json(await prisma.page.findMany({
      include: { _count: { select: { menus: true } } },
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
    }));
  } catch (error) {
    console.error("Gagal mengambil halaman admin:", error);
    res.status(500).json({ message: "Gagal mengambil data halaman" });
  }
});
publicRouter.post("/admin/pages", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const slug = normalizeSlug(typeof req.body.slug === "string" && req.body.slug.trim() ? req.body.slug : title);
    const content = typeof req.body.content === "string" ? req.body.content : "";
    const status = req.body.status ?? "DRAFT";
    if (!title || !slug || !content.trim()) throw new Error("PAGE_INVALID_FIELDS");
    if (!PAGE_STATUSES.includes(status)) throw new Error("PAGE_INVALID_STATUS");
    res.status(201).json(await prisma.page.create({ data: { title, slug, content, status } }));
  } catch (error) { return cmsError(res, error, "page"); }
});
publicRouter.put("/admin/pages/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: "ID halaman tidak valid" });
    const current = await prisma.page.findUnique({ where: { id } });
    if (!current) return res.status(404).json({ message: "Halaman tidak ditemukan" });
    const title = typeof req.body.title === "string" ? req.body.title.trim() : current.title;
    const slugInput = typeof req.body.slug === "string" && req.body.slug.trim() ? req.body.slug : (req.body.title ? title : current.slug);
    const slug = normalizeSlug(slugInput);
    const content = typeof req.body.content === "string" ? req.body.content : current.content;
    const status = req.body.status ?? current.status;
    if (!title || !slug || !content.trim()) throw new Error("PAGE_INVALID_FIELDS");
    if (!PAGE_STATUSES.includes(status)) throw new Error("PAGE_INVALID_STATUS");
    res.json(await prisma.page.update({ where: { id }, data: { title, slug, content, status } }));
  } catch (error) { return cmsError(res, error, "page"); }
});
publicRouter.delete("/admin/pages/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: "ID halaman tidak valid" });
    const page = await prisma.page.findUnique({ where: { id }, select: { id: true, _count: { select: { menus: true } } } });
    if (!page) return res.status(404).json({ message: "Halaman tidak ditemukan" });
    if (page._count.menus) return res.status(409).json({ message: "Halaman masih digunakan menu. Ubah tujuan menu terlebih dahulu." });
    await prisma.page.delete({ where: { id } });
    res.json({ message: "Halaman berhasil dihapus" });
  } catch (error) { return cmsError(res, error, "page"); }
});

// ==========================================
// RUTE ADMIN: KELOLA PENGGUNA
// ==========================================
publicRouter.get("/admin/users", requireAuth, requireRole("SUPER_ADMIN"), async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, createdAt: true, role: { select: { name: true } } },
      orderBy: { createdAt: "desc" }
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil data pengguna" });
  }
});

publicRouter.patch("/admin/users/:id/role", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    const { id } = req.params;
    const { roleName } = req.body;
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) return res.status(404).json({ message: "Role tidak ditemukan" });
    const updated = await prisma.user.update({ where: { id: Number(id) }, data: { roleId: role.id } });
    res.json({ message: "Role berhasil diubah", updated });
  } catch (error) {
    res.status(500).json({ message: "Gagal mengubah role" });
  }
});

publicRouter.delete("/admin/users/:id", requireAuth, requireRole("SUPER_ADMIN"), async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Pengguna berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus pengguna" });
  }
});

// ==========================================
// RUTE USER (KONTRIBUTOR)
// ==========================================
// ==========================================
// RINGKASAN DASHBOARD USER (KONTRIBUTOR)
// ==========================================
publicRouter.get("/user/stats", requireAuth, requireRole("USER"), async (req, res) => {
  try {
    const userId = Number((req as any).user.userId);
    const [totalCulinary, totalPending, totalCategories, pendingRevisions] = await Promise.all([
      prisma.culinaryItem.count({ where: { userId } }),
      prisma.culinaryItem.count({ where: { userId, status: "PENDING" } }),
      prisma.category.count(),
      prisma.culinaryRevision.count({ where: { createdByUserId: userId, status: "PENDING" } }),
    ]);

    res.json({ totalCulinary, totalPending, totalCategories, pendingRevisions });
  } catch (error) {
    console.error("Gagal mengambil statistik dashboard User:", error);
    res.status(500).json({ message: "Gagal mengambil statistik dashboard" });
  }
});

publicRouter.get("/user/culinary", requireAuth, requireRole("USER"), async (req, res) => {
  try {
    const userId = Number((req as any).user.userId);
    const { q = "", categoryId = "", regionId = "", status = "", page = "1", limit = "10" } =
      req.query as Record<string, string>;
    const parsedLimit = Number.parseInt(limit, 10);
    const take = [5, 10, 25, 50, 100].includes(parsedLimit) ? parsedLimit : 10;
    const requestedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const where: any = { userId };

    if (q.trim()) {
      where.OR = [
        { name: { contains: q.trim(), mode: "insensitive" } },
        { description: { contains: q.trim(), mode: "insensitive" } },
      ];
    }
    if (categoryId && Number.isInteger(Number(categoryId))) where.categoryId = Number(categoryId);
    if (regionId && Number.isInteger(Number(regionId))) where.regionId = Number(regionId);
    if (["PUBLISHED", "DRAFT", "PENDING", "REJECTED"].includes(status)) where.status = status;

    const total = await prisma.culinaryItem.count({ where });
    const totalPages = Math.ceil(total / take);
    const currentPage = totalPages === 0 ? 1 : Math.min(requestedPage, totalPages);
    const data = await prisma.culinaryItem.findMany({
      where,
      include: {
        category: true,
        region: true,
        moderationHistory: {
          include: { actor: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take,
      skip: (currentPage - 1) * take,
    });
    res.json({ data, meta: { page: currentPage, limit: take, total, totalPages } });
  } catch (error) {
    console.error("Gagal mengambil data kuliner User:", error);
    res.status(500).json({ message: "Gagal mengambil data kuliner Anda" });
  }
});

// PERBAIKAN: Slug diberi timestamp (jika belum ada)
publicRouter.post("/user/culinary", requireAuth, requireRole("USER"), upload.single("image"), async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { name, description, ingredients, steps, categoryId, regionId, isSubmit } = req.body;

    let imageUrl = null;
    if (req.file) imageUrl = req.file.path;

    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") + "-" + Date.now();
    const status = isSubmit === "true" ? "PENDING" : "DRAFT";

    const item = await prisma.culinaryItem.create({
      data: {
        name, slug, description, ingredients, steps, imageUrl,
        categoryId: Number(categoryId),
        regionId: Number(regionId),
        status: status,
        userId: userId,
      },
    });

    if (status === "PENDING") {
      await prisma.culinaryModerationHistory.create({
        data: { culinaryItemId: item.id, actorUserId: userId, action: "SUBMITTED", fromStatus: null, toStatus: "PENDING" },
      });
    }

    res.status(201).json(item);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal menyimpan data" });
  }
});

publicRouter.patch("/user/culinary/:id/submit", requireAuth, requireRole("USER"), async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    const userId = Number((req as any).user.userId);
    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.culinaryItem.findFirst({ where: { id: itemId, userId } });
      if (!item) return null;
      if (!["DRAFT", "REJECTED"].includes(item.status)) {
        throw new Error("INVALID_SUBMISSION_STATUS");
      }

      // Migrasi catatan penolakan lama ke riwayat sebelum menghapus catatan aktif.
      if (item.status === "REJECTED" && item.rejectionReason) {
        const existing = await tx.culinaryModerationHistory.findFirst({
          where: { culinaryItemId: itemId, action: "REJECTED", reason: item.rejectionReason },
        });
        if (!existing) {
          await tx.culinaryModerationHistory.create({
            data: { culinaryItemId: itemId, actorUserId: null, action: "REJECTED", fromStatus: "PENDING", toStatus: "REJECTED", reason: item.rejectionReason },
          });
        }
      }

      const updated = await tx.culinaryItem.update({
        where: { id: itemId },
        data: { status: "PENDING", rejectionReason: null },
      });
      // Jika item pernah ditolak, pengajuan berikutnya tetap dicatat sebagai RESUBMITTED,
      // termasuk jika sebelumnya User sempat menyimpan perubahan sebagai Draft.
      const hasPreviousRejection = item.status === "REJECTED" || await tx.culinaryModerationHistory.findFirst({
        where: { culinaryItemId: itemId, action: "REJECTED" },
        select: { id: true },
      }) !== null;
      await tx.culinaryModerationHistory.create({
        data: { culinaryItemId: itemId, actorUserId: userId, action: hasPreviousRejection ? "RESUBMITTED" : "SUBMITTED", fromStatus: item.status, toStatus: "PENDING" },
      });
      return updated;
    });
    if (!result) return res.status(404).json({ message: "Data tidak ditemukan atau bukan milik Anda" });
    res.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_SUBMISSION_STATUS") {
      return res.status(400).json({ message: "Hanya kuliner berstatus Draft atau Ditolak yang dapat diajukan" });
    }
    console.error(error);
    res.status(500).json({ message: "Gagal mengajukan publikasi" });
  }
});

// UPDATE KULINER KHUSUS USER
publicRouter.put("/user/culinary/:id", requireAuth, requireRole("USER"), upload.single("image"), async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    const userId = Number((req as any).user.userId);
    const { name, description, ingredients, steps, categoryId, regionId, isSubmit } = req.body;

    const currentItem = await prisma.culinaryItem.findFirst({ where: { id: itemId, userId } });
    if (!currentItem) return res.status(404).json({ message: "Data tidak ditemukan atau bukan milik Anda" });

    let imageUrl = currentItem.imageUrl;
    if (req.file) imageUrl = req.file.path;

    if (currentItem.status === "PUBLISHED") {
      const snapshot = buildRevisionSnapshot(currentItem, req.body, imageUrl);
      await validateRevisionSnapshot(prisma, snapshot);
      const revision = await prisma.culinaryRevision.create({ data: { culinaryItemId: currentItem.id, createdByUserId: userId, status: "PENDING", snapshot, reason: "Perubahan diajukan oleh pemilik kuliner" } });
      return res.status(202).json({ message: "Perubahan disimpan sebagai revisi dan menunggu moderasi", revisionCreated: true, revisionId: revision.id, status: revision.status });
    }

    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") + "-" + Date.now();
    const isResubmission = currentItem.status === "REJECTED" && isSubmit === "true";
    let newStatus = currentItem.status;
    if (currentItem.status !== "PUBLISHED") newStatus = isSubmit === "true" ? "PENDING" : "DRAFT";

    const updated = await prisma.$transaction(async (tx) => {
      if (currentItem.status === "REJECTED" && currentItem.rejectionReason) {
        const existing = await tx.culinaryModerationHistory.findFirst({
          where: { culinaryItemId: itemId, action: "REJECTED", reason: currentItem.rejectionReason },
        });
        if (!existing) {
          await tx.culinaryModerationHistory.create({
            data: { culinaryItemId: itemId, actorUserId: null, action: "REJECTED", fromStatus: "PENDING", toStatus: "REJECTED", reason: currentItem.rejectionReason },
          });
        }
      }

      const saved = await tx.culinaryItem.update({
        where: { id: itemId },
        data: {
          name, slug, description, ingredients, steps, imageUrl,
          categoryId: Number(categoryId), regionId: Number(regionId),
          status: newStatus,
          // Catatan penolakan hanya aktif selama status REJECTED.
          ...(currentItem.status === "REJECTED" ? { rejectionReason: null } : {}),
        },
      });

      if (currentItem.status === "REJECTED" && newStatus === "DRAFT") {
        await tx.culinaryModerationHistory.create({
          data: { culinaryItemId: itemId, actorUserId: userId, action: "DRAFT_SAVED", fromStatus: "REJECTED", toStatus: "DRAFT" },
        });
      }

      if (isSubmit === "true" && currentItem.status !== "PUBLISHED") {
        const hasPreviousRejection = isResubmission || await tx.culinaryModerationHistory.findFirst({
          where: { culinaryItemId: itemId, action: "REJECTED" },
          select: { id: true },
        }) !== null;
        await tx.culinaryModerationHistory.create({
          data: { culinaryItemId: itemId, actorUserId: userId, action: hasPreviousRejection ? "RESUBMITTED" : "SUBMITTED", fromStatus: currentItem.status, toStatus: "PENDING" },
        });
      }
      return saved;
    });

    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengupdate data" });
  }
});
