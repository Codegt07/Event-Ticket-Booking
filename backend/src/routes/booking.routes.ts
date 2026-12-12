import { Router } from "express";
import {
  cancelBooking,
  getMyBookings,
} from "../controllers/booking.controller";
import { authenticateToken } from "../middleware/auth.middleware";

const router = Router();

router.get("/me", authenticateToken, getMyBookings);
router.post("/:id/cancel", authenticateToken, cancelBooking);

export default router;
