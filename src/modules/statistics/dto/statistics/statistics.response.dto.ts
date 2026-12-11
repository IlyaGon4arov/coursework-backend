import z from "zod";

export const statisticsResponseBodySchema = z.object({
  executorsCount: z.number().int(),
  completedJobPostsCount: z.number().int(),
  averageRating: z.number().nullable(),
  averageHoursToFirstProposal: z.number().nullable(),
});
