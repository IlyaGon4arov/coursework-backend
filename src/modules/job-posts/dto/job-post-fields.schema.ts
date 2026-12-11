import z from "zod";
import { paymentType } from "../../../db/schemas/index.js";
import { getToday } from "../../../shared/index.js";

export const jobPostFieldsSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(3000),
  categoryId: z.uuid(),
  tasks: z.array(z.string().trim().min(1).max(200)).max(20),
  skills: z.array(z.string().trim().min(1).max(50)).max(15),
  paymentType: z.enum(paymentType.enumValues),
  price: z.number().int().positive().max(100_000_000),
  deadline: z.iso
    .date()
    .transform((date) => Temporal.PlainDate.from(date))
    .refine((date) => Temporal.PlainDate.compare(date, getToday()) >= 0, {
      error: "Deadline must not be in the past",
    }),
  attachmentIds: z.array(z.uuid()).max(10),
});
