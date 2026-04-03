import type { Request, Response } from "express";
import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { authorizationMiddleware } from "../middleware/role.middleware";
import { prismaClient } from "../utils/generatedClient";
import {
  createRecordSchema,
  recordFilterSchema,
} from "../validators/record.schema";

export const recordRouter = Router();

recordRouter.post(
  "/records",
  authMiddleware,
  authorizationMiddleware("ADMIN", "ANALYST"),
  async (req: Request, res: Response) => {
    try {
      const parsed = createRecordSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten().fieldErrors,
        });
      }

      const user = req.user!;
      const data = parsed.data;

      const record = await prismaClient.record.create({
        data: {
          ...data,
          userId: user.userId,
        },
      });

      res.status(201).json({
        success: true,
        data: record,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to create record",
      });
    }
  }
);


// ✅ GET RECORDS (FILTER + PAGINATION)
recordRouter.get(
  "/records",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const parsed = recordFilterSchema.safeParse(req.query);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid filters",
          errors: parsed.error.flatten().fieldErrors,
        });
      }

      const user = req.user!;
      const { type, category, from, to, page, limit } = parsed.data;

      const where: any = { isDeleted: false };

      if (user.role !== "ADMIN") {
        where.userId = user.userId;
      }

      if (type) where.type = type;
      if (category) where.category = category;

      if (from || to) {
        where.date = {};
        if (from) where.date.gte = from;
        if (to) where.date.lte = to;
      }

      const records = await prismaClient.record.findMany({
        where,
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      });

      res.status(200).json({
        success: true,
        page,
        limit,
        data: records,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch records",
      });
    }
  }
);


recordRouter.get(
  "/records/:id",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { id } = req.params;

      const record = await prismaClient.record.findUnique({
        where: { id: id as string },
      });

      if (!record || record.isDeleted) {
        return res.status(404).json({
          success: false,
          message: "Record not found",
        });
      }

      // 🔥 OWNERSHIP CHECK
      if (user.role !== "ADMIN" && record.userId !== user.userId) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      res.status(200).json({
        success: true,
        data: record,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch record",
      });
    }
  }
);


recordRouter.patch(
  "/records/:id",
  authMiddleware,
  authorizationMiddleware("ADMIN", "ANALYST"),
  async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      const { id } = req.params;

      const existing = await prismaClient.record.findUnique({
        where: { id: id as string },
      });

      if (!existing || existing.isDeleted) {
        return res.status(404).json({
          success: false,
          message: "Record not found",
        });
      }

      if (user.role !== "ADMIN" && existing.userId !== user.userId) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      const updated = await prismaClient.record.update({
        where: { id: id as string},
        data: req.body,
      });

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to update record",
      });
    }
  }
);


recordRouter.delete(
  "/records/:id",
  authMiddleware,
  authorizationMiddleware("ADMIN"),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      const deleted = await prismaClient.record.update({
        where: { id: id as string},
        data: { isDeleted: true },
      });

      res.status(200).json({
        success: true,
        message: "Record deleted",
        data: deleted,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to delete record",
      });
    }
  }
);