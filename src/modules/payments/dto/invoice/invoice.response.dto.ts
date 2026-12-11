import z from "zod";
import {
  currency,
  invoiceStatus,
  paymentAttemptStatus,
  transferStatus,
} from "../../../../db/schemas/index.js";

export const invoiceResponseBodySchema = z.object({
  invoice: z
    .object({
      id: z.uuid(),
      amount: z.number().int(),
      platformFee: z.number().int(),
      currency: z.enum(currency.enumValues),
      status: z.enum(invoiceStatus.enumValues),
      dueAt: z.iso.datetime().nullable(),
      paidAt: z.iso.datetime().nullable(),
      releasedAt: z.iso.datetime().nullable(),
      lastAttemptStatus: z.enum(paymentAttemptStatus.enumValues).nullable(),
      payout: z
        .object({
          status: z.enum(transferStatus.enumValues),
          amount: z.number().int(),
          cardLast4: z.string(),
          completedAt: z.iso.datetime().nullable(),
        })
        .nullable(),
    })
    .nullable(),
});
