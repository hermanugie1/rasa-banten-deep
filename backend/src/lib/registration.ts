import { createHash, randomBytes } from "node:crypto";
import { env } from "../config/env.js";

export const hashVerificationToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function verifyTurnstile(token: string, remoteIp?: string) {
  if (!env.TURNSTILE_SECRET_KEY || !token) return false;
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return false;
  const result = await response.json() as { success?: boolean };
  return result.success === true;
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY belum dikonfigurasi.");
  const url = `${env.FRONTEND_URL.replace(/\/$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM, to: [to], subject: "Aktivasi akun RASA BANTEN DEEP",
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#34251f"><h2>Selamat datang di RASA BANTEN DEEP</h2><p>Halo ${escapeHtml(name)},</p><p>Terima kasih telah mendaftar sebagai kontributor. Klik tombol berikut untuk memverifikasi alamat email dan mengaktifkan akun Anda.</p><p><a href="${url}" style="display:inline-block;padding:12px 20px;background:#a64b35;color:#fff;text-decoration:none;border-radius:8px">Verifikasi Email</a></p><p>Tautan berlaku selama 24 jam dan hanya dapat digunakan sekali.</p><p>Jika Anda tidak merasa mendaftar, abaikan email ini.</p></div>`,
      text: `Halo ${name}, verifikasi akun RASA BANTEN DEEP melalui tautan berikut (berlaku 24 jam): ${url}`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) { const detail = await response.text(); throw new Error(`Resend gagal (${response.status}): ${detail}`); }
}

export function createVerificationToken() { return randomBytes(32).toString("hex"); }
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]!)); }
