import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { REFRESH_TOKEN_COOKIE } from "../auth-cookies.constants.js";
import { InjectJwtRefresh } from "../jwt/jwt-refresh.module.js";
import type { RefreshTokenPayload } from "../token-payloads.interface.js";

export type RequestWithRefreshToken = Request & { refreshToken: RefreshTokenPayload };

@Injectable()
export class RefreshTokenGuard implements CanActivate {
  constructor(@InjectJwtRefresh() private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithRefreshToken>();
    try {
      request.refreshToken = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        request.cookies[REFRESH_TOKEN_COOKIE],
      );
    } catch {
      throw new UnauthorizedException("Token is missing, invalid or expired");
    }
    return true;
  }
}
