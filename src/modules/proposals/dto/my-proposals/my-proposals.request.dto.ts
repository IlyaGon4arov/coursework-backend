import z from "zod";
import { paginationQuerySchema } from "../../../../shared/index.js";

export const myProposalsRequestQuerySchema = paginationQuerySchema.extend({
  jobPostId: z.uuid().optional(),
});

export type MyProposalsRequestQuery = z.infer<typeof myProposalsRequestQuerySchema>;
