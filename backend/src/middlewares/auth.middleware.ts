import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-rasa-banten";

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  // Ambil token dari cookie
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: "Akses ditolak. Silakan login." });
  }

  try {
    // Verifikasi token
    const decoded = jwt.verify(token, JWT_SECRET);
    // Simpan data user ke request (biar bisa dipakai di route)
    (req as any).user = decoded;
    next(); // Lanjut ke route berikutnya
  } catch (error) {
    return res.status(401).json({ message: "Sesi tidak valid atau kadaluarsa." });
  }
};