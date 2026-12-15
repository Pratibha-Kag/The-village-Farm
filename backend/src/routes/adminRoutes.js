import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import {
  getAdminOrders,
  updateOrderStatus,
  assignOrderDriver,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getInventory,
  createInventoryItem,
  adjustInventoryStock,
  getBatches,
  createBatch,
  updateBatch,
  getPurchases,
  createPurchase,
  getExpenses,
  createExpense,
  getCustomers,
  getDrivers,
  createDriver,
  updateAdminSettings,
  getAdminReports,
} from "../controllers/adminController.js";

const router = Router();

router.use(requireAuth, requireRole("ADMIN"));

router.get("/orders", getAdminOrders);
router.patch("/orders/:id/status", updateOrderStatus);
router.patch("/orders/:id/assign-driver", assignOrderDriver);

router.get("/products", getAdminProducts);
router.post("/products", createProduct);
router.patch("/products/:id", updateProduct);
router.delete("/products/:id", deleteProduct);

router.get("/inventory", getInventory);
router.post("/inventory", createInventoryItem);
router.patch("/inventory/:id/adjust", adjustInventoryStock);

router.get("/batches", getBatches);
router.post("/batches", createBatch);
router.patch("/batches/:id", updateBatch);

router.get("/purchases", getPurchases);
router.post("/purchases", createPurchase);

router.get("/expenses", getExpenses);
router.post("/expenses", createExpense);

router.get("/customers", getCustomers);

router.get("/drivers", getDrivers);
router.post("/drivers", createDriver);

router.put("/settings", updateAdminSettings);
router.get("/reports", getAdminReports);

export default router;
