import { Router } from "express";
import * as controller from "../controllers/orders.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", verifyToken, controller.getOrders);
router.post("/", verifyToken, controller.createOrder);

export default router;
