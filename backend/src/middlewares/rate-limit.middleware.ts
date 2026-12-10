import { createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

type Bucket = { count: number; resetAt: number };
type RateLimitOptions = {
  windowMs: number;
  limit: number;
  keyGenerator: (req: Request) => string;
  message: string;
};

// Process-local fixed-window limiter. A shared store is required if the API is
// later scaled to multiple Railway replicas or multiple Node.js processes.
export function createRateLimit(options: RateLimitOptions) {
  const buckets = new Map<string, Bucket>();
  let requestCount = 0;

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = options.keyGenerator(req);
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    requestCount += 1;

    // Opportunistic cleanup avoids a permanent timer and removes expired keys.
    if (requestCount % 256 === 0) {
      for (const [bucketKey, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(bucketKey);
      }
      // Bound memory if a large number of distinct client keys arrive at once.
      while (buckets.size > 25_000) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey === undefined) break;
        buckets.delete(oldestKey);
      }
    }

    const remaining = Math.max(0, options.limit - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader("RateLimit-Limit", String(options.limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));

    if (bucket.count > options.limit) {
      res.setHeader("Retry-After", String(resetSeconds));
      return res.status(429).json({ message: options.message });
    }

    return next();
  };
}

export function getClientIp(req: Request) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function hashIdentity(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function ipRateLimitKey(req: Request) {
  return getClientIp(req);
}

export function ipAndEmailRateLimitKey(req: Request) {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  return `${getClientIp(req)}:${hashIdentity(email || "<empty>")}`;
}

export function emailRateLimitKey(req: Request) {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  return hashIdentity(email || `missing:${getClientIp(req)}`);
}
