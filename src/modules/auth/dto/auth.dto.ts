import { Dto } from "../../../shared/index.js";
import { registerRequestBodySchema } from "./register/register.request.dto.js";
import { sessionResponseBodySchema } from "./session/session.response.dto.js";
import { sendOtpRequestBodySchema } from "./send-otp/send-otp.request.dto.js";
import { verifyAccountRequestBodySchema } from "./verify-account/verify-account.request.dto.js";

export const AUTH_DTO = {
  register: {
    request: {
      body: registerRequestBodySchema,
    },
  },
  sendOtp: {
    request: {
      body: sendOtpRequestBodySchema,
    },
  },
  verifyAccount: {
    request: {
      body: verifyAccountRequestBodySchema,
    },
    response: {
      body: sessionResponseBodySchema,
    },
  },
  refresh: {
    response: {
      body: sessionResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
