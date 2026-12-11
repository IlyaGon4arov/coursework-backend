import z from "zod";
import { jobPostStatus } from "../../../../db/schemas/index.js";
import { paginationQuerySchema } from "../../../../shared/index.js";

export const myJobPostsRequestQuerySchema = paginationQuerySchema.extend({
  status: z.enum(jobPostStatus.enumValues).optional(),
});

export type MyJobPostsRequestQuery = z.infer<typeof myJobPostsRequestQuerySchema>;
