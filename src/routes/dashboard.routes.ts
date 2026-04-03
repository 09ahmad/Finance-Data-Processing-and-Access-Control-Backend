import type { Request, Response } from "express";
import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { prismaClient } from "../utils/generatedClient";

export const dashboardRouter = Router();

dashboardRouter.get(
  "/dashboard/summary",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const user = req.user!;

      const baseWhere: any = { isDeleted: false };

      // role-based filtering
      if (user.role !== "ADMIN") {
        baseWhere.userId = user.userId;
      }

      const income = await prismaClient.record.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, type: "INCOME" },
      });

      const expense = await prismaClient.record.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, type: "EXPENSE" },
      });

      const totalIncome = income._sum.amount || 0;
      const totalExpense = expense._sum.amount || 0;

      res.status(200).json({
        success: true,
        data: {
          totalIncome,
          totalExpense,
          netBalance: totalIncome - totalExpense,
        },
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch summary",
      });
    }
  }
);


dashboardRouter.get(
  "/dashboard/by-category",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const user = req.user!;

      const where: any = { isDeleted: false };

      if (user.role !== "ADMIN") {
        where.userId = user.userId;
      }

      const data = await prismaClient.record.groupBy({
        by: ["category", "type"],
        _sum: { amount: true },
        where,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch category breakdown",
      });
    }
  }
);


dashboardRouter.get(
  "/dashboard/trends",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const user = req.user!;

      const where: any = { isDeleted: false };

      if (user.role !== "ADMIN") {
        where.userId = user.userId;
      }

      const records = await prismaClient.record.findMany({
        where,
        select: {
          amount: true,
          type: true,
          date: true,
        },
      });

      const trends: Record<string, { income: number; expense: number }> = {};

      for (const r of records) {
        const month = new Date(r.date).toISOString().slice(0, 7); // YYYY-MM

        if (!trends[month]) {
          trends[month] = { income: 0, expense: 0 };
        }

        if (r.type === "INCOME") {
          trends[month].income += r.amount;
        } else {
          trends[month].expense += r.amount;
        }
      }

      res.status(200).json({
        success: true,
        data: trends,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch trends",
      });
    }
  }
);


dashboardRouter.get(
  "/dashboard/recent",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const limit = Number(req.query.limit) || 5;

      const where: any = { isDeleted: false };

      if (user.role !== "ADMIN") {
        where.userId = user.userId;
      }

      const records = await prismaClient.record.findMany({
        where,
        orderBy: { date: "desc" },
        take: limit,
        select: {
          id: true,
          amount: true,
          type: true,
          category: true,
          date: true,
        },
      });

      res.status(200).json({
        success: true,
        data: records,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch recent records",
      });
    }
  }
);