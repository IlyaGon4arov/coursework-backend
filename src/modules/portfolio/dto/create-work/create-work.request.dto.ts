import z from "zod";

export const createWorkRequestBodySchema = z.object({
  title: z.string().trim().min(1).max(100),
  categoryId: z.uuid().nullable().default(null),
  imageId: z.uuid().nullable().default(null),
  link: z.httpUrl().max(500).nullable().default(null),
});

export type CreateWorkRequestBody = z.infer<typeof createWorkRequestBodySchema>;
