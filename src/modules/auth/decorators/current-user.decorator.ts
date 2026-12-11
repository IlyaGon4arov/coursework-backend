import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { RequestWithUser } from "../guards/index.js";

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequestWithUser>().user,
);
