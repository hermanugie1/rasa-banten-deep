import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { requireAuth } from "../middlewares/auth.middleware.js";

export const authRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-rasa-banten";

// ==========================================
// RUTE LOGIN
// ==========================================
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { role: true }
    });

    if (!user) return res.status(401).json({ message: "Email atau password salah" });

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) return res.status(401).json({ message: "Email atau password salah" });

    const token = jwt.sign(
      { userId: user.id, role: user.role.name }, 
      JWT_SECRET, 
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
authRouter.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "Email sudah terdaftar. Silakan login." });
    }

    const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!userRole) return res.status(500).json({ message: "Role USER tidak ditemukan di database" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashedPassword,
        roleId: userRole.id,
      },
    });

    res.status(201).json({ 
      message: "Registrasi berhasil. Silakan login.",
      user: { id: newUser.id, name: newUser.name, email: newUser.email }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal melakukan registrasi" });
  }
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
      const existingEmail = await prisma.user.findFirst({
        where: { email, NOT: { id: userId } }
      });
      if (existingEmail) {
        return res.status(400).json({ message: "Email sudah digunakan oleh akun lain." });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { name, email },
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