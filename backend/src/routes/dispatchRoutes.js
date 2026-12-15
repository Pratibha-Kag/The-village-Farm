import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import {
  getDispatchOverview,
  dispatchAssignDriver,
  dispatchUpdateOrderStatus,
} from "../controllers/dispatchController.js";

const router = Router();

router.use(requireAuth, requireRole("DISPATCH", "ADMIN"));

router.get("/overview", getDispatchOverview);
router.patch("/orders/:id/assign-driver", dispatchAssignDriver);
router.patch("/orders/:id/status", dispatchUpdateOrderStatus);

export default router;
