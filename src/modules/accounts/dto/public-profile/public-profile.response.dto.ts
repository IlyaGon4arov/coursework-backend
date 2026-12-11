import z from "zod";
import { userCardSchema } from "../../../../shared/index.js";

export const publicProfileResponseBodySchema = userCardSchema.extend({
  description: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
