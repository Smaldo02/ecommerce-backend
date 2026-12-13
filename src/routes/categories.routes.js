import { Router } from "express";
import * as controller from "../controllers/categories.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";

const router = Router();

router.get("/", controller.getCategories);
router.post("/", verifyToken, requireAdmin, controller.createCategory);
router.put("/:id", verifyToken, requireAdmin, controller.updateCategory);
router.delete("/:id", verifyToken, requireAdmin, controller.deleteCategory);

export default router;
