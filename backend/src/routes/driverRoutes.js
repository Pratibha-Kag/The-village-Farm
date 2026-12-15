import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import {
  getDriverOrders,
  updateDriverDeliveryStatus,
} from "../controllers/driverController.js";

const router = Router();

router.use(requireAuth, requireRole("DRIVER", "ADMIN"));

router.get("/orders", getDriverOrders);
router.patch("/orders/:id/status", updateDriverDeliveryStatus);

export default router;
