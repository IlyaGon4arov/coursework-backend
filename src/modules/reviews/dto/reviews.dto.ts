import { Dto, paginatedSchema, paginationQuerySchema } from "../../../shared/index.js";
import { createReviewRequestBodySchema } from "./create-review/create-review.request.dto.js";
import { reviewResponseBodySchema } from "./review/review.response.dto.js";

export const REVIEWS_DTO = {
  list: {
    request: {
      query: paginationQuerySchema,
    },
    response: {
      body: paginatedSchema(reviewResponseBodySchema),
    },
  },
  details: {
    response: {
      body: reviewResponseBodySchema,
    },
  },
  create: {
    request: {
      body: createReviewRequestBodySchema,
    },
    response: {
      body: reviewResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
