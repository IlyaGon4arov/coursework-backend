import z from "zod";

export const sessionResponseBodySchema = z.object({
  userId: z.uuid(),
});

export type SessionResponseBody = z.infer<typeof sessionResponseBodySchema>;
