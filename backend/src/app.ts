import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "path";
import { env } from "./config/env.js";
import { publicRouter } from "./routes/public.routes.js";
import { authRouter } from "./routes/auth.routes.js";

export const app = express();

// Middleware keamanan & utilitas
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" } // Mengizinkan gambar diakses dari frontend (port beda)
}));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

// Izinkan akses folder uploads secara publik
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Route Dasar
app.get("/api/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Daftar Route API
app.use("/api", publicRouter);
app.use("/api/auth", authRouter);

// Handler 404 (Endpoint tidak ditemukan)
app.use((_req, res) => res.status(404).json({ message: "Endpoint tidak ditemukan" }));

// Global Error Handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});