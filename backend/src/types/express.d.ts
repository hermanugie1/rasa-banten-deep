import type { AppRole } from "../middlewares/auth.middleware.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
        role: AppRole;
      };
    }
  }
}

export {};
