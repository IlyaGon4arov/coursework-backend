import { Dto } from "../../../shared/index.js";
import { myProfileResponseBodySchema } from "./my-profile/my-profile.response.dto.js";
import { publicProfileResponseBodySchema } from "./public-profile/public-profile.response.dto.js";
import { updateExecutorProfileRequestBodySchema } from "./update-executor-profile/update-executor-profile.request.dto.js";
import { updateProfileRequestBodySchema } from "./update-profile/update-profile.request.dto.js";

export const ACCOUNTS_DTO = {
  me: {
    response: {
      body: myProfileResponseBodySchema,
    },
  },
  update: {
    request: {
      body: updateProfileRequestBodySchema,
    },
    response: {
      body: myProfileResponseBodySchema,
    },
  },
  updateExecutor: {
    request: {
      body: updateExecutorProfileRequestBodySchema,
    },
    response: {
      body: myProfileResponseBodySchema,
    },
  },
  public: {
    response: {
      body: publicProfileResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
