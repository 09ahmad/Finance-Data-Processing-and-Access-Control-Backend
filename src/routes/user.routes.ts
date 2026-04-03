import type { Request, Response } from "express";
import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { authorizationMiddleware } from "../middleware/role.middleware";
import { prismaClient } from "../utils/generatedClient";
import { Role, Status } from "../config/generated/prisma/enums";

export const userRouter = Router();

userRouter.get(
  "/users",
  authMiddleware,
  authorizationMiddleware("ADMIN"),
  async (req: Request, res: Response) => {
    try {
      const users = await prismaClient.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      res.status(200).json({
        success: true,
        data: users,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch users",
      });
    }
  }
);



userRouter.get(
  "/users/:id",
  authMiddleware,
  authorizationMiddleware("ADMIN"),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      const user = await prismaClient.user.findUnique({
        where: { id: id as string},
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        message: "Failed to fetch user",
      });
    }
  }
);


userRouter.patch(
  "/users/:id/role",
  authMiddleware,
  authorizationMiddleware("ADMIN"),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!Object.values(Role).includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role",
        });
      }

      const updatedUser = await prismaClient.user.update({
        where: { id: id as string },
        data: { role },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });

      res.status(200).json({
        success: true,
        message: "User role updated",
        data: updatedUser,
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        message: err.message || "Failed to update role",
      });
    }
  }
);


userRouter.patch(
  "/users/:id/status",
  authMiddleware,
  authorizationMiddleware("ADMIN"),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!Object.values(Status).includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status",
        });
      }

      const updatedUser = await prismaClient.user.update({
        where: { id: id as string },
        data: { status },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
        },
      });

      res.status(200).json({
        success: true,
        message: "User status updated",
        data: updatedUser,
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        message: err.message || "Failed to update status",
      });
    }
  }
);