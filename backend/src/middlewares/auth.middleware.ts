import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { env } from "../config/env.js";

export const APP_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  USER: "USER",
} as const;

export type AppRole = (typeof APP_ROLES)[keyof typeof APP_ROLES];

interface AuthTokenPayload extends JwtPayload {
  userId: number;
}

/**
 * Memastikan token valid, pengguna masih ada, dan role diambil dari database.
 * Kompatibilitas dipertahankan: req.user.userId tetap tersedia untuk route lama.
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = req.cookies?.token;

  if (!token) {
    res.status(401).json({ message: "Akses ditolak. Silakan login." });
    return;
  }

  let decoded: string | JwtPayload;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    res.status(401).json({ message: "Sesi tidak valid atau kedaluwarsa." });
    return;
  }

  if (
    typeof decoded === "string" ||
    !Number.isInteger((decoded as AuthTokenPayload).userId) ||
    (decoded as AuthTokenPayload).userId <= 0
  ) {
    res.status(401).json({ message: "Token autentikasi tidak valid." });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: (decoded as AuthTokenPayload).userId },
      select: {
        id: true,
        role: { select: { name: true } },
      },
    });

    if (!user) {
      res.status(401).json({ message: "Sesi tidak valid. Silakan login kembali." });
      return;
    }

    if (
      user.role.name !== APP_ROLES.SUPER_ADMIN &&
      user.role.name !== APP_ROLES.USER
    ) {
      res.status(403).json({ message: "Role akun tidak memiliki akses aplikasi." });
      return;
    }

    req.user = {
      userId: user.id,
      role: user.role.name,
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Harus dipasang setelah requireAuth.
 * Saat ini role administratif yang diizinkan hanya SUPER_ADMIN.
 */
export const requireRole = (...allowedRoles: AppRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Autentikasi diperlukan." });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ message: "Anda tidak memiliki kewenangan untuk tindakan ini." });
      return;
    }

    next();
  };
};
