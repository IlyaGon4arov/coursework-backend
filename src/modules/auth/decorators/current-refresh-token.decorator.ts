import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { RequestWithRefreshToken } from "../guards/index.js";

export const CurrentRefreshToken = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequestWithRefreshToken>().refreshToken,
);
