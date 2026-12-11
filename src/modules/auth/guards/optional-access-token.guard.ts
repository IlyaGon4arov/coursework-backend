import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { ACCESS_TOKEN_COOKIE } from "../auth-cookies.constants.js";
import { InjectJwtAccess } from "../jwt/jwt-access.module.js";
import type { AccessTokenPayload } from "../token-payloads.interface.js";

@Injectable()
export class OptionalAccessTokenGuard implements CanActivate {
  constructor(@InjectJwtAccess() private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AccessTokenPayload }>();
    try {
      request.user = await this.jwtService.verifyAsync<AccessTokenPayload>(
        request.cookies[ACCESS_TOKEN_COOKIE],
      );
    } catch {
      request.user = undefined;
    }
    return true;
  }
}
