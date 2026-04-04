import { prismaClient } from "../utils/generatedClient";
import type {
  CreateRecordType,
  RecordFilterType,
} from "../validators/record.schema";

export const recordService = {
  async createRecord(userId: string, input: CreateRecordType) {
    return prismaClient.record.create({
      data: {
        ...input,
        userId,
      },
    });
  },

  async getRecords(role: string, userId: string, filters: RecordFilterType) {
    const { type, category, from, to, page, limit, search } = filters;

    const where: any = { isDeleted: false };

    if (role !== "ADMIN") {
      where.userId = userId;
    }

    if (type) where.type = type;
    if (category && !search) where.category = category;

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = from;
      if (to) where.date.lte = to;
    }

    if (search) {
      where.OR = [
        { description: { contains: search, mode: "insensitive" } },
        { category: { contains: search, mode: "insensitive" } },
      ];
    }

    return prismaClient.record.findMany({
      where,
      orderBy: { date: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    });
  },

  async getRecordById(id: string, role: string, userId: string) {
    const record = await prismaClient.record.findUnique({
      where: { id },
    });

    if (!record || record.isDeleted) {
      throw { status: 404, message: "Record not found" };
    }

    if (role !== "ADMIN" && record.userId !== userId) {
      throw { status: 403, message: "Access denied" };
    }

    return record;
  },

  async updateRecord(id: string, role: string, userId: string, data: any) {
    const existing = await prismaClient.record.findUnique({
      where: { id },
    });

    if (!existing || existing.isDeleted) {
      throw { status: 404, message: "Record not found" };
    }

    if (role !== "ADMIN" && existing.userId !== userId) {
      throw { status: 403, message: "Access denied" };
    }

    return prismaClient.record.update({
      where: { id },
      data,
    });
  },

  async softDeleteRecord(id: string) {
    const existing = await prismaClient.record.findUnique({
      where: { id },
    });

    if (!existing || existing.isDeleted) {
      throw { status: 404, message: "Record not found" };
    }

    return prismaClient.record.update({
      where: { id },
      data: { isDeleted: true },
    });
  },
};
