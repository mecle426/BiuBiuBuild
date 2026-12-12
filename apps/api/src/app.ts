import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { anonRequired } from "./middleware/anon.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { healthRouter } from "./routes/health.js";
import { projectsRouter } from "./routes/projects.js";
import { shareRouter } from "./routes/share.js";
import { templatesRouter } from "./routes/templates.js";

export function createApp() {
  const app = express();

  const origins = config.corsOrigin.split(",").map((s) => s.trim());
  app.use(
    cors({
      origin: origins.length === 1 ? origins[0] : origins,
      exposedHeaders: ["Content-Disposition"],
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.use("/api/health", healthRouter);
  app.use("/api/templates", templatesRouter);
  app.use("/api/share", shareRouter);
  app.use("/api/projects", anonRequired, projectsRouter);

  app.use(errorHandler);
  return app;
}
