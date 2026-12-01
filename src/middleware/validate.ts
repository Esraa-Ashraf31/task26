import type { RequestHandler } from "express";
import z from "zod";
import { ValidationError } from "../lib/errors.ts";

export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const body = req.body ?? {};
    const result = schema.safeParse(body);

    if (result.success) {
      /// keep the cleaned data (trimmed, lowercased, ...)
      req.body = result.data;
      next();
    } else {
      throw new ValidationError(
        "Invalid request body",
        z.treeifyError(result.error),
      );
    }
  };
}

export function validateParams(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const params = req.params;
    const result = schema.safeParse(params);

    if (result.success) {
      next();
    } else {
      throw new ValidationError(
        "Invalid route parameters",
        z.treeifyError(result.error),
      );
    }
  };
}
