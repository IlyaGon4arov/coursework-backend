import z from "zod";

export const payoutMethodResponseBodySchema = z.object({
  method: z.object({ cardLast4: z.string(), createdAt: z.iso.datetime() }).nullable(),
});
