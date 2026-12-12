import { Router } from "express";
import { createEvent } from "../controllers/event.controller";
import {
  authenticateToken,
  requireRole,
} from "../middleware/auth.middleware";

const router = Router();

router.post("/", authenticateToken, requireRole("admin"), createEvent);

export default router;
