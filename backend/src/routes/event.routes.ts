import { Router } from "express";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  listOwnedEvents,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from "../controllers/event.controller";
import { bookEvent } from "../controllers/booking.controller";
import {
  authenticateToken,
  requireRole,
} from "../middleware/auth.middleware";

const router = Router();

router.get("/search", searchEvents);
router.get("/mine", authenticateToken, requireRole("admin"), listOwnedEvents);
router.get("/", listUpcomingEvents);
router.post("/", authenticateToken, requireRole("admin"), createEvent);
router.post(
  "/:id/add-seats",
  authenticateToken,
  requireRole("admin"),
  addEventSeats
);
router.post("/:id/book", authenticateToken, requireRole("user"), bookEvent);
router.put("/:id", authenticateToken, requireRole("admin"), updateEvent);
router.delete("/:id", authenticateToken, requireRole("admin"), deleteEvent);

export default router;
