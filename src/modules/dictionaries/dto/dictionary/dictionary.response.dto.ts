import z from "zod";

export const dictionaryResponseBodySchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
  }),
);
