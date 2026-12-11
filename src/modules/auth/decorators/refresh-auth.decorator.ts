import { applyDecorators, UseGuards } from "@nestjs/common";
import { ApiCookieAuth, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { errorResponseSchema } from "../../../shared/index.js";
import { REFRESH_TOKEN_COOKIE } from "../auth-cookies.constants.js";
import { RefreshTokenGuard } from "../guards/index.js";

export const RefreshAuth = () =>
  applyDecorators(
    UseGuards(RefreshTokenGuard),
    ApiCookieAuth(REFRESH_TOKEN_COOKIE),
    ApiUnauthorizedResponse({ standardSchema: errorResponseSchema }),
  );
