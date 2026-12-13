import { Router } from "express";
import * as controller from "../controllers/payments.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/create-preference", verifyToken, controller.createPreference);
router.post("/confirm", verifyToken, controller.confirmPayment);
router.post("/webhook", controller.webhook);

export default router;
