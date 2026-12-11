import z from "zod";
import { jobPostFieldsSchema } from "../job-post-fields.schema.js";

export const updateJobPostRequestBodySchema = jobPostFieldsSchema.partial();

export type UpdateJobPostRequestBody = z.infer<typeof updateJobPostRequestBodySchema>;
