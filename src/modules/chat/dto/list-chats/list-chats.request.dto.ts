import z from "zod";
import { paginationQuerySchema } from "../../../../shared/index.js";

export const listChatsRequestQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  unreadOnly: z.stringbool().optional(),
});

export type ListChatsRequestQuery = z.infer<typeof listChatsRequestQuerySchema>;
