import type { Request, Response } from "express";
import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { dashboardService } from "../services/dashboard.service";
export const dashboardRouter = Router();
// GET /dashboard/summary     → total income, expenses, net balance
dashboardRouter.get(
  "/dashboard/summary",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { role, userId } = req.user!;
      const data = await dashboardService.getSummary(role, userId);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to fetch summary",
      });
    }
  }
);
// GET /dashboard/by-category → grouped totals per category
dashboardRouter.get(
  "/dashboard/by-category",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { role, userId } = req.user!;
      const data = await dashboardService.getByCategory(role, userId);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to fetch category breakdown",
      });
    }
  }
);
// GET /dashboard/trends      → monthly/weekly breakdown
dashboardRouter.get(
  "/dashboard/trends",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { role, userId } = req.user!;
      const period = req.query.period === "weekly" ? "weekly" : "monthly";
      const data = await dashboardService.getTrends(role, userId, period);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to fetch trends",
      });
    }
  }
);
// GET /dashboard/recent      → last N transactions
dashboardRouter.get(
  "/dashboard/recent",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { role, userId } = req.user!;
      const limit = Number(req.query.limit) || 5;
      const data = await dashboardService.getRecent(role, userId, limit);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to fetch recent records",
      });
    }
  }
);