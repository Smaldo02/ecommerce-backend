import { Router } from "express";
import * as controller from "../controllers/users.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = Router();

router.get("/", verifyToken, requireAdmin, controller.getUsers);
router.get("/:id", verifyToken, controller.getUserById);
router.post("/", controller.createUser);
router.post("/login", controller.login);
router.put("/:id", verifyToken, upload.single("avatar"), controller.updateUser);
router.delete("/:id", verifyToken, requireAdmin, controller.deleteUser);

export default router;
