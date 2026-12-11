import z from "zod";
import { currency, jobPostStatus, paymentType } from "../../../../db/schemas/index.js";

export const myProposalResponseBodySchema = z.object({
  id: z.uuid(),
  price: z.number().int(),
  currency: z.enum(currency.enumValues),
  executionDays: z.number().int(),
  message: z.string(),
  acceptedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  jobPost: z.object({
    id: z.uuid(),
    title: z.string(),
    status: z.enum(jobPostStatus.enumValues),
    price: z.number().int(),
    currency: z.enum(currency.enumValues),
    paymentType: z.enum(paymentType.enumValues),
    deadline: z.iso.date(),
    executorId: z.uuid().nullable(),
  }),
});
