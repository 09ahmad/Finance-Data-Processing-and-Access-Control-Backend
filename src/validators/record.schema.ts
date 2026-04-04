import { z } from "zod";
import { RecordType } from "../config/generated/prisma/enums";

export const createRecordSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(RecordType), 
  category: z.string().min(1),
  date: z.coerce.date().optional(),
  description: z.string().optional(),
  currency: z.string().default("INR"),
});

export const recordFilterSchema = z.object({
  type: z.enum(RecordType).optional(), 
  category: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().default(1),
  limit: z.coerce.number().default(10),
  search: z.string().optional(), 
});

export type CreateRecordType = z.infer<typeof createRecordSchema>;
export type RecordFilterType = z.infer<typeof recordFilterSchema> ;