import { Dto, paginatedSchema, paginationQuerySchema } from "../../../shared/index.js";
import { createWorkRequestBodySchema } from "./create-work/create-work.request.dto.js";
import { updateWorkRequestBodySchema } from "./update-work/update-work.request.dto.js";
import { workResponseBodySchema } from "./work/work.response.dto.js";

export const PORTFOLIO_DTO = {
  list: {
    request: {
      query: paginationQuerySchema,
    },
    response: {
      body: paginatedSchema(workResponseBodySchema),
    },
  },
  create: {
    request: {
      body: createWorkRequestBodySchema,
    },
    response: {
      body: workResponseBodySchema,
    },
  },
  update: {
    request: {
      body: updateWorkRequestBodySchema,
    },
    response: {
      body: workResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
