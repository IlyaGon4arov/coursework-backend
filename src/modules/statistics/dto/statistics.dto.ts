import { Dto } from "../../../shared/index.js";
import { statisticsResponseBodySchema } from "./statistics/statistics.response.dto.js";

export const STATISTICS_DTO = {
  get: {
    response: {
      body: statisticsResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
