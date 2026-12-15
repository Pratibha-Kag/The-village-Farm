import { Router } from "express";
import {
  getStoreProducts,
  getStoreSettings,
  submitCategoryFeedback,
} from "../controllers/storeController.js";

const router = Router();

router.get("/products", getStoreProducts);
router.get("/settings", getStoreSettings);
router.post("/category-feedback", submitCategoryFeedback);

export default router;
