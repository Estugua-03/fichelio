import express from "express";
import multer from "multer";
import path from "node:path";
import { accountRoutes, authMiddleware } from "./auth.js";
import { HttpError } from "./domain.js";
import { friendRoutes } from "./friends.js";
import { resourceRoutes } from "./resources.js";

export function createApp({ secret, directory, demo = false }) {
  if (typeof secret !== "string" || secret.length < 32) throw new Error("JWT_SECRET doit contenir au moins 32 caractères.");
  const app = express();
  const auth = authMiddleware(secret);
  const api = express.Router();
  app.disable("x-powered-by");
  app.disable("etag");
  app.use("/api", api);

  api.use((_req, res, next) => {
    // Une URL publique peut devenir privée ou être supprimée. Les accès
    // binaires et les listes doivent donc repasser par l'autorisation.
    res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
    next();
  });
  api.use(express.json({ limit: "16kb" }));
  api.get("/health", (_req, res) => res.json(demo ? { status: "ok", demo: true } : { status: "ok" }));
  api.use(accountRoutes(secret), friendRoutes(auth), resourceRoutes(auth, authMiddleware(secret, false), path.resolve(directory)));
  api.use((_req, _res, next) => next(new HttpError(404, "Adresse inconnue.")));
  api.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE";
      return res.status(tooLarge ? 413 : 400).json({ message: tooLarge ? "Le fichier dépasse 20 Mio." : "Envoi de fichier invalide." });
    }
    if (error.code === 11000) return res.status(409).json({ message: "Cette adresse e-mail est déjà utilisée." });
    if (error.name === "ValidationError" || error.type === "entity.parse.failed") {
      return res.status(400).json({ message: "Les données envoyées sont invalides." });
    }
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Le formulaire est trop volumineux." });
    console.error("[api] Erreur interne", error.name, typeof error.code === "number" ? error.code : "");
    res.status(500).json({ message: "Erreur interne. Réessayez dans un instant." });
  });
  return app;
}
