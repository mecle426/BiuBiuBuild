import { Router } from "express";
import { getShare } from "../services/shareService.js";

export const shareRouter = Router();

shareRouter.get("/:shareId", async (req, res, next) => {
  try {
    res.json(await getShare(req.params.shareId));
  } catch (err) {
    next(err);
  }
});
