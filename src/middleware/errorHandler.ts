import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ApplicationError } from "../lib/errors.ts";
import type { ApiErrorResponse } from "../shared/types.ts";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  /// multer errors (file too large, unexpected field, ...)
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "Image file exceeds 5MB limit",
      });
    }

    return res.status(400).json({
      error: err.message,
    });
  }

  if (err instanceof ApplicationError) {
    const body: ApiErrorResponse = { error: err.message };

    if (err.details !== undefined) {
      body.details = err.details;
    }

    return res.status(err.httpCode).json(body);
  }

  /// invalid JSON body
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      error: "Invalid JSON body",
    });
  }

  console.log("err", err);
  return res.status(500).json({
    error: "Something went wrong",
  });
};
