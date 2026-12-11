import z from "zod";

export const searchRequestQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type SearchRequestQuery = z.infer<typeof searchRequestQuerySchema>;
