import z from "zod";

export const createProposalRequestBodySchema = z.object({
  price: z.number().int().positive().max(100_000_000),
  executionDays: z.number().int().positive().max(3650),
  message: z.string().trim().min(1).max(5000),
  portfolioWorkIds: z.array(z.uuid()).max(20).default([]),
});

export type CreateProposalRequestBody = z.infer<typeof createProposalRequestBodySchema>;
