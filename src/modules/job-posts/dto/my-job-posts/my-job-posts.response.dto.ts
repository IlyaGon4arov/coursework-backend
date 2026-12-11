import z from "zod";
import { jobPostStatus } from "../../../../db/schemas/index.js";
import { paginatedSchema } from "../../../../shared/index.js";
import { jobPostCardSchema } from "../job-post-card.schema.js";

export const myJobPostsResponseBodySchema = paginatedSchema(
  jobPostCardSchema.extend({
    status: z.enum(jobPostStatus.enumValues),
    createdAt: z.iso.datetime(),
  }),
);
