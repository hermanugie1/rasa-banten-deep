import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { cloudinary } from "../config/cloudinary.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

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
    const settings = await prisma.setting.findMany();
    const formatted = settings.reduce((acc: Record<string, string>, curr: any) => ({ ...acc, [curr.key]: curr.value }), {});
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil pengaturan" });
  }
});

publicRouter.get("/menus", async (_req, res) => {
  const menus = await prisma.menuItem.findMany({ orderBy: { order: "asc" } });
  res.json(menus);
});

publicRouter.get("/pages", async (_req, res) => {
  try {
    const pages = await prisma.page.findMany({ orderBy: { title: "asc" } });
    res.json(pages);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil data halaman" });
  }
});

publicRouter.get("/pages/:slug", async (req, res) => {
  try {
    const page = await prisma.page.findUnique({ where: { slug: req.params.slug } });
    if (!page) return res.status(404).json({ message: "Halaman tidak ditemukan" });
    res.json(page);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil data halaman" });
  }
});

// ==========================================
// RUTE ADMIN KULINER
// ==========================================

publicRouter.get("/admin/culinary", requireAuth, async (req, res) => {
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
publicRouter.post("/admin/culinary", requireAuth, upload.single("image"), async (req, res) => {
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
publicRouter.put("/admin/culinary/:id", requireAuth, upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, ingredients, steps, categoryId, regionId } = req.body;
    const currentItem = await prisma.culinaryItem.findUnique({ where: { id: Number(id) } });
    if (!currentItem) return res.status(404).json({ message: "Data tidak ditemukan" });
    
    let imageUrl = currentItem.imageUrl;
    if (req.file) imageUrl = req.file.path; // URL dari Cloudinary
    
    // Menambahkan timestamp agar slug unik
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

publicRouter.delete("/admin/culinary/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.culinaryItem.delete({ where: { id: Number(id) } });
    res.json({ message: "Data berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus data" });
  }
});

publicRouter.patch("/admin/culinary/:id/status", requireAuth, async (req, res) => {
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

publicRouter.patch("/admin/culinary/:id/featured", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { isFeatured } = req.body; 
    const updated = await prisma.culinaryItem.update({ where: { id: Number(id) }, data: { isFeatured } });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengubah status unggulan" });
  }
});

publicRouter.get("/admin/stats", requireAuth, async (_req, res) => {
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
publicRouter.post("/admin/categories", requireAuth, async (req, res) => {
  try {
    const { name, description } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const cat = await prisma.category.create({ data: { name, slug, description } });
    res.status(201).json(cat);
  } catch (error) {
    res.status(500).json({ message: "Gagal menambah kategori" });
  }
});

publicRouter.put("/admin/categories/:id", requireAuth, async (req, res) => {
  try {
    const { name, description } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const cat = await prisma.category.update({ where: { id: Number(req.params.id) }, data: { name, slug, description } });
    res.json(cat);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengupdate kategori" });
  }
});

publicRouter.delete("/admin/categories/:id", requireAuth, async (req, res) => {
  try {
    await prisma.category.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Kategori dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus kategori" });
  }
});

publicRouter.post("/admin/regions", requireAuth, async (req, res) => {
  try {
    const { name, type } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const reg = await prisma.region.create({ data: { name, slug, type } });
    res.status(201).json(reg);
  } catch (error) {
    res.status(500).json({ message: "Gagal menambah wilayah" });
  }
});

publicRouter.put("/admin/regions/:id", requireAuth, async (req, res) => {
  try {
    const { name, type } = req.body;
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
    const reg = await prisma.region.update({ where: { id: Number(req.params.id) }, data: { name, slug, type } });
    res.json(reg);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengupdate wilayah" });
  }
});

publicRouter.delete("/admin/regions/:id", requireAuth, async (req, res) => {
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
publicRouter.post("/admin/settings", requireAuth, async (req, res) => {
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

publicRouter.post("/admin/menus", requireAuth, async (req, res) => {
  try {
    const { label, path, order } = req.body;
    const menu = await prisma.menuItem.create({ data: { label, path, order: Number(order) } });
    res.status(201).json(menu);
  } catch (error) {
    res.status(500).json({ message: "Gagal menambah menu" });
  }
});

publicRouter.delete("/admin/menus/:id", requireAuth, async (req, res) => {
  try {
    await prisma.menuItem.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Menu dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus menu" });
  }
});

publicRouter.post("/admin/pages", requireAuth, async (req, res) => {
  try {
    const { title, slug, content } = req.body;
    const page = await prisma.page.create({ data: { title, slug, content } });
    res.status(201).json(page);
  } catch (error) {
    res.status(500).json({ message: "Gagal menambah halaman (mungkin slug sudah dipakai)" });
  }
});

publicRouter.put("/admin/pages/:id", requireAuth, async (req, res) => {
  try {
    const { title, slug, content } = req.body;
    const page = await prisma.page.update({ where: { id: Number(req.params.id) }, data: { title, slug, content } });
    res.json(page);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengupdate halaman" });
  }
});

publicRouter.delete("/admin/pages/:id", requireAuth, async (req, res) => {
  try {
    await prisma.page.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Halaman berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus halaman" });
  }
});

// ==========================================
// RUTE ADMIN: KELOLA PENGGUNA
// ==========================================
publicRouter.get("/admin/users", requireAuth, async (_req, res) => {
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

publicRouter.patch("/admin/users/:id/role", requireAuth, async (req, res) => {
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

publicRouter.delete("/admin/users/:id", requireAuth, async (req, res) => {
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
publicRouter.get("/user/culinary", requireAuth, async (req, res) => {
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
publicRouter.post("/user/culinary", requireAuth, upload.single("image"), async (req, res) => {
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

publicRouter.patch("/user/culinary/:id/submit", requireAuth, async (req, res) => {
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
publicRouter.put("/user/culinary/:id", requireAuth, upload.single("image"), async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    const userId = Number((req as any).user.userId);
    const { name, description, ingredients, steps, categoryId, regionId, isSubmit } = req.body;

    const currentItem = await prisma.culinaryItem.findFirst({ where: { id: itemId, userId } });
    if (!currentItem) return res.status(404).json({ message: "Data tidak ditemukan atau bukan milik Anda" });

    let imageUrl = currentItem.imageUrl;
    if (req.file) imageUrl = req.file.path;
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