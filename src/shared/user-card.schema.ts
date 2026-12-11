import z from "zod";

export const userCardSchema = z.object({
  userId: z.uuid(),
  name: z.string(),
  avatarId: z.uuid().nullable(),
  city: z.string().nullable(),
  isOnline: z.boolean(),
});
