import z from "zod";
import { paginationQuerySchema } from "../../../../shared/index.js";

export const listProposalsRequestQuerySchema = paginationQuerySchema.extend({
  sort: z.enum(["match", "price_asc", "price_desc", "execution_days", "rating"]).default("match"),
  favoritesOnly: z.stringbool().optional(),
});

export type ListProposalsRequestQuery = z.infer<typeof listProposalsRequestQuerySchema>;
