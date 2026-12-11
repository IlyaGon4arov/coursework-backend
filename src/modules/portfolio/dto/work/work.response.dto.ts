import z from "zod";

export const workResponseBodySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  imageId: z.uuid().nullable(),
  link: z.string().nullable(),
  category: z.object({ id: z.uuid(), name: z.string() }).nullable(),
  createdAt: z.iso.datetime(),
});
