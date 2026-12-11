import z from "zod";
import { currency, paymentType } from "../../../db/schemas/index.js";

export const jobPostCardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  skills: z.array(z.string()),
  paymentType: z.enum(paymentType.enumValues),
  price: z.number().int(),
  currency: z.enum(currency.enumValues),
  deadline: z.iso.date(),
  publishedAt: z.iso.datetime().nullable(),
  proposalsCount: z.number().int(),
});
