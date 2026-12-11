import z from "zod";

const markSchema = z.number().int().min(1).max(5);

export const createReviewRequestBodySchema = z.object({
  mark: markSchema,
  qualityMark: markSchema,
  deadlinesMark: markSchema,
  communicationMark: markSchema,
  message: z.string().trim().max(2000).nullable().default(null),
  isPublic: z.boolean().default(true),
});

export type CreateReviewRequestBody = z.infer<typeof createReviewRequestBodySchema>;
