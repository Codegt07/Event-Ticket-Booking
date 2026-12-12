import { Router } from "express";
import { getMyBookings } from "../controllers/booking.controller";
import { authenticateToken } from "../middleware/auth.middleware";

const router = Router();

router.get("/me", authenticateToken, getMyBookings);

export default router;
