import z from "zod";

export const updateWorkRequestBodySchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    categoryId: z.uuid().nullable(),
    imageId: z.uuid().nullable(),
    link: z.httpUrl().max(500).nullable(),
  })
  .partial();

export type UpdateWorkRequestBody = z.infer<typeof updateWorkRequestBodySchema>;
