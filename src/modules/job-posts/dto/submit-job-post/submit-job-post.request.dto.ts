import z from "zod";

export const submitJobPostRequestBodySchema = z.object({
  hours: z.number().int().positive().max(10_000).optional(),
});

export type SubmitJobPostRequestBody = z.infer<typeof submitJobPostRequestBodySchema>;
