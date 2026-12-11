import z from "zod";

export const updateExecutorProfileRequestBodySchema = z.object({
  specializationId: z.uuid(),
  rate: z.number().int().positive().max(1_000_000_000),
  categoryIds: z.array(z.uuid()).min(1).max(100),
  skills: z.array(z.string().trim().min(1).max(50)).min(1).max(30),
});

export type UpdateExecutorProfileRequestBody = z.infer<
  typeof updateExecutorProfileRequestBodySchema
>;
