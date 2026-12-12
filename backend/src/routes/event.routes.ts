import { Router } from "express";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from "../controllers/event.controller";
import {
  authenticateToken,
  requireRole,
} from "../middleware/auth.middleware";

const router = Router();

router.get("/search", searchEvents);
router.get("/", listUpcomingEvents);
router.post("/", authenticateToken, requireRole("admin"), createEvent);
router.post(
  "/:id/add-seats",
  authenticateToken,
  requireRole("admin"),
  addEventSeats
);
router.put("/:id", authenticateToken, requireRole("admin"), updateEvent);
router.delete("/:id", authenticateToken, requireRole("admin"), deleteEvent);

export default router;
