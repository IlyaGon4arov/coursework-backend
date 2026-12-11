import { Dto, paginatedSchema } from "../../../shared/index.js";
import { executorCardSchema } from "./executor-card.schema.js";
import { executorResponseBodySchema } from "./executor/executor.response.dto.js";
import { listExecutorsRequestQuerySchema } from "./list-executors/list-executors.request.dto.js";

export const EXECUTORS_DTO = {
  list: {
    request: {
      query: listExecutorsRequestQuerySchema,
    },
    response: {
      body: paginatedSchema(executorCardSchema),
    },
  },
  details: {
    response: {
      body: executorResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
