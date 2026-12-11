import z from "zod";
import { jobPostFieldsSchema } from "../job-post-fields.schema.js";

export const createJobPostRequestBodySchema = jobPostFieldsSchema.extend({
  tasks: jobPostFieldsSchema.shape.tasks.default([]),
  skills: jobPostFieldsSchema.shape.skills.default([]),
  attachmentIds: jobPostFieldsSchema.shape.attachmentIds.default([]),
  isDraft: z.boolean().default(false),
});

export type CreateJobPostRequestBody = z.infer<typeof createJobPostRequestBodySchema>;
