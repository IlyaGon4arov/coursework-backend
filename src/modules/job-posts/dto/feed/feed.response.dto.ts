import z from "zod";
import { paginatedSchema } from "../../../../shared/index.js";
import { jobPostCardSchema } from "../job-post-card.schema.js";

export const feedResponseBodySchema = paginatedSchema(
  jobPostCardSchema.extend({ match: z.number().int().nullable() }),
);
