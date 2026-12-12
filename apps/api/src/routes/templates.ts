import { Router } from "express";
import { listTemplates } from "../services/templateService.js";

export const templatesRouter = Router();

templatesRouter.get("/", async (_req, res, next) => {
  try {
    res.json(await listTemplates());
  } catch (err) {
    next(err);
  }
});
