import z from "zod";
import { currency } from "../../../../db/schemas/index.js";
import { executorCardSchema } from "../../../executors/dto/executor-card.schema.js";
import { workResponseBodySchema } from "../../../portfolio/dto/work/work.response.dto.js";

export const proposalResponseBodySchema = z.object({
  id: z.uuid(),
  jobPostId: z.uuid(),
  price: z.number().int(),
  currency: z.enum(currency.enumValues),
  executionDays: z.number().int(),
  message: z.string(),
  isFavorite: z.boolean(),
  acceptedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  match: z.number().int(),
  pinnedWorks: z.array(workResponseBodySchema),
  executor: executorCardSchema,
});
