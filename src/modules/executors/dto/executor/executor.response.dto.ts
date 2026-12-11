import z from "zod";
import { executorCardSchema } from "../executor-card.schema.js";

export const executorResponseBodySchema = executorCardSchema.extend({
  categories: z.array(z.object({ id: z.uuid(), name: z.string() })),
  createdAt: z.iso.datetime(),
});
