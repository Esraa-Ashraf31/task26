import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { safeEnv } from "../lib/env.ts";
import { tokenPayloadSchema } from "../validation-schemas/auth.ts";

export const checkAuth: RequestHandler = (req, res, next) => {
  const token = req.cookies.flashcards_token;

  try {
    const payload = jwt.verify(token, safeEnv.JWT_SECRET);
    req.user = tokenPayloadSchema.parse(payload);
    next();
  } catch {
    return res.status(401).json({
      error: "Authentication required",
    });
  }
};
