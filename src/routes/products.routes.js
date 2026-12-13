import { Router } from "express";
import * as controller from "../controllers/products.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = Router();

router.get("/", controller.getProducts);
router.get("/:id", controller.getProductById);
router.post("/", verifyToken, requireAdmin, upload.single("image"), controller.createProduct);
router.put("/:id", verifyToken, requireAdmin, upload.single("image"), controller.updateProduct);
router.delete("/:id", verifyToken, requireAdmin, controller.deleteProduct);

export default router;
