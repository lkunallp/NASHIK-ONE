import { Router } from "express";
import { AuthController } from "@/controllers/auth.controller";
import { ComplaintsController } from "@/controllers/complaints.controller";
import { DashboardController } from "@/controllers/dashboard.controller";
import { requireAuth } from "@/middlewares/auth.middleware";

const router = Router();

// Auth Routes
router.post("/auth/login", AuthController.login);
router.post("/auth/register", AuthController.register);
router.post("/auth/refresh", AuthController.refresh);

// Complaints Routes
router.get("/complaints", requireAuth, ComplaintsController.list);
router.post("/complaints", requireAuth, ComplaintsController.create);
router.get("/complaints/:id", requireAuth, ComplaintsController.getById);

// Dashboard / User Routes
router.get("/dashboard/stats", requireAuth, DashboardController.getStats);
router.get("/profile", requireAuth, DashboardController.getProfile);
router.get("/notifications", requireAuth, DashboardController.getNotifications);

export default router;
