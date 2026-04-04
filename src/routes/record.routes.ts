import type { Request, Response } from "express";
import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { authorizationMiddleware } from "../middleware/role.middleware";
import { createRecordSchema, recordFilterSchema } from "../validators/record.schema";
import { recordService } from "../services/record.service";

export const recordRouter = Router();

// POST   /records        → create (ADMIN, ANALYST)
recordRouter.post(
  "/records",
  authMiddleware,
  authorizationMiddleware("ADMIN", "ANALYST"),
  async (req: Request, res: Response) => {
    const parsed = createRecordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      const { userId } = req.user!;
      const record = await recordService.createRecord(userId, parsed.data);
      res.status(201).json({ success: true, data: record });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to create record",
      });
    }
  }
);

// GET    /records        → list with filters + pagination (ALL)
recordRouter.get(
  "/records",
  authMiddleware,
  async (req: Request, res: Response) => {
    const parsed = recordFilterSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid filters",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      const { role, userId } = req.user!;
      const records = await recordService.getRecords(role, userId, parsed.data);
      res.status(200).json({
        success: true,
        page: parsed.data.page,
        limit: parsed.data.limit,
        data: records,
      });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to fetch records",
      });
    }
  }
);

// GET    /records/:id    → single record (ALL)
recordRouter.get(
  "/records/:id",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { role, userId } = req.user!;
      const record = await recordService.getRecordById(req.params.id as string, role, userId);
      res.status(200).json({ success: true, data: record });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to fetch record",
      });
    }
  }
);

// PATCH  /records/:id    → update (ADMIN, ANALYST)
recordRouter.patch(
  "/records/:id",
  authMiddleware,
  authorizationMiddleware("ADMIN", "ANALYST"),
  async (req: Request, res: Response) => {
    try {
      const { role, userId } = req.user!;
      const updated = await recordService.updateRecord(req.params.id as string, role, userId, req.body);
      res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to update record",
      });
    }
  }
);

// DELETE /records/:id    → soft delete (ADMIN only)
recordRouter.delete(
  "/records/:id",
  authMiddleware,
  authorizationMiddleware("ADMIN"),
  async (req: Request, res: Response) => {
    try {
      const deleted = await recordService.softDeleteRecord(req.params.id as string);
      res.status(200).json({
        success: true,
        message: "Record deleted",
        data: deleted,
      });
    } catch (err: any) {
      res.status(err.status || 500).json({
        success: false,
        message: err.message || "Failed to delete record",
      });
    }
  }
);