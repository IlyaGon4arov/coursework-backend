import { applyDecorators, UseGuards } from "@nestjs/common";
import { ApiTooManyRequestsResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { errorResponseSchema } from "../../../shared/index.js";

function getEmailTracker(request: Record<string, any>): string {
  const email: unknown = request.body?.email;
  return typeof email === "string" ? email.toLowerCase() : request.ip;
}

export const ThrottleByEmail = (options: { limit: number; ttl: number }) =>
  applyDecorators(
    Throttle({ default: { ...options, getTracker: getEmailTracker } }),
    UseGuards(ThrottlerGuard),
    ApiTooManyRequestsResponse({ standardSchema: errorResponseSchema }),
  );
