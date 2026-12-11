import z from "zod";

export const categoriesResponseBodySchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
    executorsCount: z.number().int(),
  }),
);
