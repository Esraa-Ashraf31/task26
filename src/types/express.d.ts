import type { TokenUser } from "../validation-schemas/auth.ts";

declare global {
  namespace Express {
    interface Request {
      user?: TokenUser;
    }
  }
}

export {};
