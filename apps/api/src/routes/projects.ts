import { Router } from "express";
import { z } from "zod";
import { runGenerate } from "../agents/orchestrator.js";
import { config } from "../config.js";
import { bus } from "../lib/bus.js";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { checkRateLimit } from "../lib/rateLimit.js";
import { requireAnonId } from "../middleware/anon.js";
import { exportHtml } from "../services/exportService.js";
import {
  assertOwned,
  createProject,
  getProject,
  listProjects,
  renameProject,
  restoreArtifact,
  selectVariant,
} from "../services/projectService.js";
import { createShare } from "../services/shareService.js";

export const projectsRouter = Router();

const createSchema = z.object({
  title: z.string().max(200).optional(),
  templateId: z.string().nullable().optional(),
});

const renameSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

const selectionItemSchema = z.object({
  cssPath: z.string().max(500),
  tagName: z.string().max(64),
  outerHTML: z.string().max(4000),
  label: z.string().max(64).optional(),
  mentionIndex: z.number().int().min(1).max(8).optional(),
});

const generateSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  mode: z.enum(["normal", "race"]).default("normal"),
  selection: z.array(selectionItemSchema).max(8).nullable().optional(),
});

const selectSchema = z.object({
  artifactId: z.string().min(1),
});

projectsRouter.post("/", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const body = createSchema.parse(req.body ?? {});
    const project = await createProject({
      anonId,
      title: body.title,
      templateId: body.templateId,
    });
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
});

projectsRouter.get("/", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    res.json(await listProjects(anonId));
  } catch (err) {
    next(err);
  }
});

projectsRouter.get("/:id", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    res.json(await getProject(req.params.id, anonId));
  } catch (err) {
    next(err);
  }
});

projectsRouter.patch("/:id", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const body = renameSchema.parse(req.body);
    res.json(await renameProject(req.params.id, anonId, body.title));
  } catch (err) {
    next(err);
  }
});

projectsRouter.post("/:id/generate", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const projectId = req.params.id;
    const body = generateSchema.parse(req.body);

    if (!checkRateLimit(anonId, config.generateRateLimitPerMin)) {
      throw new AppError("RATE_LIMITED", "生成过于频繁，请稍后再试", 429);
    }

    const project = await assertOwned(projectId, anonId);
    if (project.status === "generating") {
      throw new AppError("PROJECT_BUSY", "项目正在生成中，请稍后再试", 409);
    }

    await prisma.project.update({
      where: { id: projectId },
      data: { status: "generating" },
    });

    res.status(202).json({ ok: true, projectId, status: "generating" });

    // 稍延迟，给前端先建立 SSE 连接，避免错过早期 agent_step
    setTimeout(() => {
      void runGenerate({
        projectId,
        prompt: body.prompt,
        mode: body.mode,
        selections: body.selection ?? null,
      });
    }, 150);
  } catch (err) {
    next(err);
  }
});

projectsRouter.get("/:id/events", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const projectId = req.params.id;
    await assertOwned(projectId, anonId);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    send("agent_step", { agentName: "System", content: "已连接事件流" });

    const onSse = (payload: { event: string; data: unknown }) => {
      send(payload.event, payload.data);
      if (payload.event === "done" || payload.event === "error") {
        cleanup();
        res.end();
      }
    };

    const emitter = bus(projectId);
    emitter.on("sse", onSse);

    const heartbeat = setInterval(() => {
      res.write(": ping\n\n");
    }, 15_000);

    const cleanup = () => {
      clearInterval(heartbeat);
      emitter.off("sse", onSse);
    };

    req.on("close", cleanup);
  } catch (err) {
    next(err);
  }
});

projectsRouter.post("/:id/select-variant", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const body = selectSchema.parse(req.body);
    res.json(await selectVariant(req.params.id, anonId, body.artifactId));
  } catch (err) {
    next(err);
  }
});

projectsRouter.post("/:id/restore", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const body = selectSchema.parse(req.body);
    res.json(await restoreArtifact(req.params.id, anonId, body.artifactId));
  } catch (err) {
    next(err);
  }
});

projectsRouter.post("/:id/share", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    res.status(201).json(await createShare(req.params.id, anonId));
  } catch (err) {
    next(err);
  }
});

projectsRouter.get("/:id/export", async (req, res, next) => {
  try {
    const anonId = requireAnonId(req);
    const file = await exportHtml(req.params.id, anonId);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.filename}"`,
    );
    res.send(file.content);
  } catch (err) {
    next(err);
  }
});
