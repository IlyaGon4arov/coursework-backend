import z from "zod";
import { currency } from "../../../db/schemas/index.js";
import { userCardSchema } from "../../../shared/index.js";

export const executorCardSchema = userCardSchema.extend({
  specialization: z.string().nullable(),
  description: z.string().nullable(),
  rate: z.number().int(),
  currency: z.enum(currency.enumValues),
  skills: z.array(z.string()),
  rating: z.number().nullable(),
  reviewsCount: z.number().int(),
  completedJobPostsCount: z.number().int(),
  isVerified: z.boolean(),
});
