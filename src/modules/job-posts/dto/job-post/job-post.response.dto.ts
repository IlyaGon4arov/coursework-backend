import z from "zod";
import { jobPostStatus } from "../../../../db/schemas/index.js";
import { fileSchema } from "../../../../shared/index.js";
import { jobPostCardSchema } from "../job-post-card.schema.js";

export const jobPostResponseBodySchema = jobPostCardSchema.omit({ proposalsCount: true }).extend({
  authorId: z.uuid(),
  executorId: z.uuid().nullable(),
  categoryId: z.uuid(),
  tasks: z.array(z.string()),
  status: z.enum(jobPostStatus.enumValues),
  viewsCount: z.number().int(),
  createdAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
  attachments: z.array(fileSchema),
  proposals: z.object({
    count: z.number().int(),
    averagePrice: z.number().nullable(),
  }),
  customerStatistics: z.object({
    jobPostsCount: z.number().int(),
    hiredCount: z.number().int(),
  }),
  isSaved: z.boolean(),
  match: z.number().int().nullable(),
});
