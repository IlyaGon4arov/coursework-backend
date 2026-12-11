import z from "zod";
import { paginationQuerySchema, queryArraySchema } from "../../../../shared/index.js";

export const listExecutorsRequestQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  categoryIds: queryArraySchema(z.uuid()).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  minRate: z.coerce.number().int().min(0).optional(),
  maxRate: z.coerce.number().int().min(1).optional(),
  isOnline: z.stringbool().optional(),
  isVerified: z.stringbool().optional(),
  sort: z.enum(["rating", "price_asc", "price_desc", "completed"]).default("rating"),
});

export type ListExecutorsRequestQuery = z.infer<typeof listExecutorsRequestQuerySchema>;
