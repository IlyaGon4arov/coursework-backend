import { Dto } from "../../../shared/index.js";
import { categoriesResponseBodySchema } from "./categories/categories.response.dto.js";
import { dictionaryResponseBodySchema } from "./dictionary/dictionary.response.dto.js";
import { searchRequestQuerySchema } from "./search/search.request.dto.js";
import { skillsResponseBodySchema } from "./skills/skills.response.dto.js";

export const DICTIONARIES_DTO = {
  cities: {
    request: {
      query: searchRequestQuerySchema,
    },
    response: {
      body: dictionaryResponseBodySchema,
    },
  },
  specializations: {
    response: {
      body: dictionaryResponseBodySchema,
    },
  },
  categories: {
    response: {
      body: categoriesResponseBodySchema,
    },
  },
  skills: {
    request: {
      query: searchRequestQuerySchema,
    },
    response: {
      body: skillsResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
