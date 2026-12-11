import { applyDecorators, UseGuards } from "@nestjs/common";
import { ApiCookieAuth, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { errorResponseSchema } from "../../../shared/index.js";
import { ACCESS_TOKEN_COOKIE } from "../auth-cookies.constants.js";
import { AccessTokenGuard } from "../guards/index.js";

export const Auth = () =>
  applyDecorators(
    UseGuards(AccessTokenGuard),
    ApiCookieAuth(ACCESS_TOKEN_COOKIE),
    ApiUnauthorizedResponse({ standardSchema: errorResponseSchema }),
  );
