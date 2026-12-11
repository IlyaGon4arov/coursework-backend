import { applyDecorators, UseGuards } from "@nestjs/common";
import { ApiCookieAuth } from "@nestjs/swagger";
import { ACCESS_TOKEN_COOKIE } from "../auth-cookies.constants.js";
import { OptionalAccessTokenGuard } from "../guards/index.js";

export const OptionalAuth = () =>
  applyDecorators(UseGuards(OptionalAccessTokenGuard), ApiCookieAuth(ACCESS_TOKEN_COOKIE));
