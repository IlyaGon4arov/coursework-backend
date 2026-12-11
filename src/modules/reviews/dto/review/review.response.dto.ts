import z from "zod";
import { userCardSchema } from "../../../../shared/index.js";

export const reviewResponseBodySchema = z.object({
  id: z.uuid(),
  author: userCardSchema.nullable(),
  jobPostTitle: z.string().nullable(),
  mark: z.number().int(),
  qualityMark: z.number().int(),
  deadlinesMark: z.number().int(),
  communicationMark: z.number().int(),
  message: z.string().nullable(),
  isPublic: z.boolean(),
  createdAt: z.iso.datetime(),
});
