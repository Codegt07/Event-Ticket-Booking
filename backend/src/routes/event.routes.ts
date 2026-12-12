import { Router } from "express";
import {
  createEvent,
  listUpcomingEvents,
  searchEvents,
} from "../controllers/event.controller";
import {
  authenticateToken,
  requireRole,
} from "../middleware/auth.middleware";

const router = Router();

router.get("/search", searchEvents);
router.get("/", listUpcomingEvents);
router.post("/", authenticateToken, requireRole("admin"), createEvent);

export default router;
