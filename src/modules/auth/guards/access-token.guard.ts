import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { ACCESS_TOKEN_COOKIE } from "../auth-cookies.constants.js";
import { InjectJwtAccess } from "../jwt/jwt-access.module.js";
import type { AccessTokenPayload } from "../token-payloads.interface.js";

export type RequestWithUser = Request & { user: AccessTokenPayload };

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(@InjectJwtAccess() private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    try {
      request.user = await this.jwtService.verifyAsync<AccessTokenPayload>(
        request.cookies[ACCESS_TOKEN_COOKIE],
      );
    } catch {
      throw new UnauthorizedException("Token is missing, invalid or expired");
    }
    return true;
  }
}
