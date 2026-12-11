import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { CookieOptions, Response } from "express";
import { NodeEnv } from "../../shared/index.js";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "./auth-cookies.constants.js";
import { InjectJwtAccess } from "./jwt/jwt-access.module.js";

@Injectable()
export class AuthCookiesService {
  private readonly accessOptions: CookieOptions;
  private readonly refreshOptions: CookieOptions;

  constructor(
    @InjectJwtAccess() private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    const secure = config.get<string>("NODE_ENV") === NodeEnv.Production;
    this.accessOptions = { httpOnly: true, sameSite: "lax", secure, path: "/" };
    this.refreshOptions = { httpOnly: true, sameSite: "lax", secure, path: "/auth" };
  }

  set(res: Response, tokens: { access: string; refresh: string }): void {
    res.cookie(ACCESS_TOKEN_COOKIE, tokens.access, {
      ...this.accessOptions,
      expires: this.getExpiration(tokens.access),
    });
    res.cookie(REFRESH_TOKEN_COOKIE, tokens.refresh, {
      ...this.refreshOptions,
      expires: this.getExpiration(tokens.refresh),
    });
  }

  clear(res: Response): void {
    res.clearCookie(ACCESS_TOKEN_COOKIE, this.accessOptions);
    res.clearCookie(REFRESH_TOKEN_COOKIE, this.refreshOptions);
  }

  private getExpiration(token: string): Date {
    const { exp } = this.jwtService.decode<{ exp: number }>(token);
    return new Date(exp * 1000);
  }
}
