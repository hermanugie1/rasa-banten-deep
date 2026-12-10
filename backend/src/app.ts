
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

// Railway terminates public HTTPS before forwarding one trusted proxy hop.
// Keep local development direct so req.ip resolves to the local client.
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = new Set<string>([
  env.CORS_ORIGIN,
  "https://rasabanten.com",
  "https://www.rasabanten.com",
  "https://rasa-banten-deep-seven.vercel.app",
]);

// ==========================================
// SECURITY & UTILITY MIDDLEWARE
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

// ==========================================
// PUBLIC UPLOADS
// ==========================================

app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"))
);

// ==========================================
// BASE ROUTES
// ==========================================

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    time: new Date().toISOString(),
  });
});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api", publicRouter);
app.use("/api/auth", authRouter);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((_req, res) => {
  res.status(404).json({
    message: "Endpoint tidak ditemukan",
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use(
  (err: any, _req: any, res: any, _next: any) => {
    console.error(err);

    res.status(500).json({
      message: "Server error",
    });
  }
);
