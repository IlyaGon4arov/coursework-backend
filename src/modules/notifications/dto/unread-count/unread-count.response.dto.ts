import z from "zod";

export const unreadCountResponseBodySchema = z.object({
  count: z.number().int(),
});
