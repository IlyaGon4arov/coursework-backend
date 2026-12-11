import z from "zod";
import { paymentType } from "../../../../db/schemas/index.js";
import { paginationQuerySchema, queryArraySchema } from "../../../../shared/index.js";

export const feedRequestQuerySchema = paginationQuerySchema.extend({
  tab: z.enum(["all", "recommended", "saved"]).default("all"),
  search: z.string().trim().max(100).optional(),
  categoryIds: queryArraySchema(z.uuid()).optional(),
  paymentType: z.enum(paymentType.enumValues).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(1).optional(),
  deadline: z.enum(["week", "month", "later"]).optional(),
  maxProposals: z.coerce.number().int().min(1).optional(),
  sort: z.enum(["match", "newest", "price_desc", "price_asc", "deadline"]).default("match"),
});

export type FeedRequestQuery = z.infer<typeof feedRequestQuerySchema>;
