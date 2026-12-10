import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { env } from "../config/env.js";
import { createVerificationToken, hashVerificationToken, sendVerificationEmail, verifyTurnstile } from "../lib/registration.js";
import {
  createRateLimit,
  emailRateLimitKey,
  ipAndEmailRateLimitKey,
  ipRateLimitKey,
} from "../middlewares/rate-limit.middleware.js";

export const authRouter = Router();

const loginIpLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: ipRateLimitKey,
  message: "Terlalu banyak percobaan login dari jaringan Anda. Silakan coba lagi nanti.",
});
const loginIdentityLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  keyGenerator: ipAndEmailRateLimitKey,
  message: "Terlalu banyak percobaan login untuk kombinasi email ini. Silakan coba lagi nanti.",
});
const registerIpLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyGenerator: ipRateLimitKey,
  message: "Terlalu banyak percobaan pendaftaran dari jaringan Anda. Silakan coba lagi dalam 15 menit.",
});
const resendIpLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: ipRateLimitKey,
  message: "Permintaan tidak dapat diproses saat ini. Silakan coba kembali nanti.",
});
const resendEmailLimit = createRateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: emailRateLimitKey,
  message: "Permintaan tidak dapat diproses saat ini. Silakan coba kembali nanti.",
});
const verifyEmailIpLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: ipRateLimitKey,
  message: "Terlalu banyak percobaan verifikasi. Silakan coba lagi nanti.",
});

// ==========================================
// RUTE LOGIN
// ==========================================
authRouter.post("/login", loginIpLimit, loginIdentityLimit, async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!email || !password) return res.status(400).json({ message: "Email dan password wajib diisi." });

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true }
    });

    if (!user) return res.status(401).json({ message: "Email atau password salah" });

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) return res.status(401).json({ message: "Email atau password salah" });

    if (!user.emailVerified) return res.status(403).json({ code: "EMAIL_NOT_VERIFIED", message: "Email belum diverifikasi. Silakan periksa kotak masuk email Anda." });

    const token = jwt.sign(
      { userId: user.id },
      env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // PERBAIKAN: sameSite 'none' dan secure true untuk cross-domain
    res.cookie("token", token, {
      httpOnly: true,
      secure: true, // Wajib true untuk HTTPS
      sameSite: "none", // Wajib 'none' karena beda domain (Vercel & Railway)
      path: "/",
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({
      message: "Login berhasil",
      user: { id: user.id, name: user.name, email: user.email, role: user.role.name }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan server" });
  }
});

// ==========================================
// RUTE REGISTER
// ==========================================
authRouter.post("/register", registerIpLimit, async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const turnstileToken = String(req.body?.turnstileToken ?? "");
  try {
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Nama, email, atau password tidak memenuhi ketentuan (password minimal 8 karakter)." });
    }
    if (!await verifyTurnstile(turnstileToken, req.ip)) return res.status(400).json({ message: "Verifikasi keamanan gagal atau kedaluwarsa. Silakan ulangi CAPTCHA." });
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ message: "Email sudah terdaftar. Silakan login atau hubungi pengelola akun." });
    const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!userRole) return res.status(500).json({ message: "Role USER tidak ditemukan di database" });
    const passwordHash = await bcrypt.hash(password, 10);
    const rawToken = createVerificationToken();
    const user = await prisma.user.create({ data: { name, email, passwordHash, roleId: userRole.id, emailVerified: false } });
    await prisma.emailVerificationToken.create({ data: { userId: user.id, tokenHash: hashVerificationToken(rawToken), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
    try { await sendVerificationEmail(user.email, user.name, rawToken); }
    catch (mailError) {
      await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
      console.error("Gagal mengirim email verifikasi:", mailError);
      return res.status(503).json({ message: "Layanan email aktivasi belum siap. Silakan coba kembali beberapa saat lagi." });
    }
    return res.status(201).json({ message: "Pendaftaran berhasil. Silakan buka email Anda dan klik tautan verifikasi untuk mengaktifkan akun." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal melakukan registrasi" });
  }
});

authRouter.post("/resend-verification", resendIpLimit, resendEmailLimit, async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const turnstileToken = String(req.body?.turnstileToken ?? "");
  const genericMessage = "Jika alamat email terdaftar dan belum diverifikasi, tautan aktivasi akan dikirim.";
  try {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Format email tidak valid." });
    if (!await verifyTurnstile(turnstileToken, req.ip)) return res.status(400).json({ message: "Verifikasi keamanan gagal atau kedaluwarsa. Silakan ulangi CAPTCHA." });
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerified) return res.json({ message: genericMessage });
    const recentToken = await prisma.emailVerificationToken.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    if (recentToken && Date.now() - recentToken.createdAt.getTime() < 60_000) return res.json({ message: genericMessage });
    const rawToken = createVerificationToken();
    await prisma.$transaction([
      prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
      prisma.emailVerificationToken.create({ data: { userId: user.id, tokenHash: hashVerificationToken(rawToken), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } }),
    ]);
    try { await sendVerificationEmail(user.email, user.name, rawToken); }
    catch (mailError) { console.error("Gagal mengirim ulang email verifikasi:", mailError); return res.status(503).json({ message: "Layanan email aktivasi sedang tidak tersedia. Silakan coba kembali nanti." }); }
    return res.json({ message: genericMessage });
  } catch (error) { console.error(error); return res.status(500).json({ message: "Permintaan pengiriman ulang gagal diproses." }); }
});

authRouter.post("/verify-email", verifyEmailIpLimit, async (req, res) => {
  const token = String(req.body?.token ?? "");
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ message: "Tautan verifikasi tidak valid." });
  try {
    const record = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash: hashVerificationToken(token) },
      select: { userId: true },
    });
    if (!record) return res.status(400).json({ message: "Tautan verifikasi tidak valid atau sudah kedaluwarsa." });

    const consumed = await prisma.$transaction(async (tx) => {
      const result = await tx.emailVerificationToken.deleteMany({
        where: {
          tokenHash: hashVerificationToken(token),
          userId: record.userId,
          expiresAt: { gt: new Date() },
        },
      });
      if (result.count !== 1) return false;
      await tx.user.update({ where: { id: record.userId }, data: { emailVerified: true } });
      // Invalidate any other outstanding verification token for this user.
      await tx.emailVerificationToken.deleteMany({ where: { userId: record.userId } });
      return true;
    });
    if (!consumed) return res.status(400).json({ message: "Tautan verifikasi tidak valid, sudah digunakan, atau kedaluwarsa." });
    return res.json({ message: "Email berhasil diverifikasi. Akun Anda sudah aktif dan dapat digunakan untuk login." });
  } catch (error) { console.error(error); return res.status(500).json({ message: "Verifikasi email gagal diproses." }); }
});

// ==========================================
// RUTE LOGOUT
// ==========================================
authRouter.post("/logout", (req, res) => {
  // PERBAIKAN: Gunakan opsi yang sama saat menghapus cookie
  res.clearCookie("token", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });
  res.json({ message: "Logout berhasil" });
});

// ==========================================
// RUTE PENGATURAN (BUTUH LOGIN)
// ==========================================

// 1. Update Profil (Nama & Email)
authRouter.put("/profile", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { name, email } = req.body;

    if (email) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const currentUser = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
      if (currentUser && normalizedEmail !== currentUser.email.toLowerCase()) {
        return res.status(400).json({ message: "Perubahan alamat email belum tersedia. Alamat email baru harus melalui proses verifikasi terlebih dahulu." });
      }
      const existingEmail = await prisma.user.findFirst({
        where: { email: normalizedEmail, NOT: { id: userId } }
      });
      if (existingEmail) {
        return res.status(400).json({ message: "Email sudah digunakan oleh akun lain." });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { name, ...(email ? { email: String(email).trim().toLowerCase() } : {}) },
      include: { role: true }
    });

    res.json({
      message: "Profil berhasil diupdate",
      user: { id: updatedUser.id, name: updatedUser.name, email: updatedUser.email, role: updatedUser.role.name }
    });
  } catch (error) {
    res.status(500).json({ message: "Gagal mengupdate profil" });
  }
});

// 2. Ganti Password
authRouter.put("/change-password", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { oldPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: "User tidak ditemukan" });

    const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isValid) return res.status(400).json({ message: "Password lama salah" });

    const newHashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHashedPassword },
    });

    res.json({ message: "Password berhasil diganti" });
  } catch (error) {
    res.status(500).json({ message: "Gagal mengganti password" });
  }
});