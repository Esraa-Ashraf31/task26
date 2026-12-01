import path from "node:path";
import cookieParser from "cookie-parser";
import express from "express";
import { uploadsDir } from "./lib/upload.ts";
import { checkAuth } from "./middleware/checkAuth.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { authRouter } from "./routes/auth.routes.ts";
import { collectionsRouter } from "./routes/collections.routes.ts";
import { flashcardsRouter } from "./routes/flashcards.routes.ts";

const publicDir = path.resolve(process.cwd(), "public");

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  app.use((req, _res, next) => {
    console.log(new Date().toLocaleString(), req.method, req.url);
    next();
  });

  /// static files: pages + compiled client js + uploaded images
  app.use(express.static(publicDir));
  app.use("/uploads", express.static(uploadsDir));

  /// api
  app.use("/api/auth", authRouter);
  app.use("/api/collections/:collectionId/cards", checkAuth, flashcardsRouter);
  app.use("/api/collections", checkAuth, collectionsRouter);

  /// unknown api route
  app.use("/api", (_req, res) => {
    res.status(404).json({
      error: "Route not found",
    });
  });

  app.use(errorHandler);

  return app;
}
