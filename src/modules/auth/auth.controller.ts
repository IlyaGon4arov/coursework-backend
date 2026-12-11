import { Body, Controller, HttpCode, HttpStatus, Post, Res } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { minutes } from "@nestjs/throttler";
import type { Response } from "express";
import { errorResponseSchema } from "../../shared/index.js";
import { AuthCookiesService } from "./auth-cookies.service.js";
import { AuthService } from "./auth.service.js";
import {
  Auth,
  CurrentRefreshToken,
  CurrentUser,
  RefreshAuth,
  ThrottleByEmail,
} from "./decorators/index.js";
import { AUTH_DTO } from "./dto/index.js";
import type { RegisterRequestBody } from "./dto/register/register.request.dto.js";
import type { SendOtpRequestBody } from "./dto/send-otp/send-otp.request.dto.js";
import type { SessionResponseBody } from "./dto/session/session.response.dto.js";
import type { VerifyAccountRequestBody } from "./dto/verify-account/verify-account.request.dto.js";
import type { AccessTokenPayload, RefreshTokenPayload } from "./token-payloads.interface.js";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authCookies: AuthCookiesService,
  ) {}

  @Post("register")
  @ApiCreatedResponse()
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async register(
    @Body({ schema: AUTH_DTO.register.request.body }) body: RegisterRequestBody,
  ): Promise<void> {
    await this.authService.register(body);
  }

  @ThrottleByEmail({ limit: 3, ttl: minutes(5) })
  @Post("send-code")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  async sendOtp(
    @Body({ schema: AUTH_DTO.sendOtp.request.body }) body: SendOtpRequestBody,
  ): Promise<void> {
    await this.authService.sendOtp(body);
  }

  @ThrottleByEmail({ limit: 5, ttl: minutes(5) })
  @Post("verify")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: AUTH_DTO.verifyAccount.response.body })
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async verifyAccount(
    @Body({ schema: AUTH_DTO.verifyAccount.request.body }) body: VerifyAccountRequestBody,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionResponseBody> {
    const { tokens, payload } = await this.authService.verifyAccount(body);
    this.authCookies.set(res, tokens);
    return payload;
  }

  @RefreshAuth()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: AUTH_DTO.refresh.response.body })
  async refresh(
    @CurrentRefreshToken() token: RefreshTokenPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionResponseBody> {
    const { tokens, payload } = await this.authService.refresh(token);
    this.authCookies.set(res, tokens);
    return payload;
  }

  @Auth()
  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async logout(
    @CurrentUser() user: AccessTokenPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.authService.logout(user);
    this.authCookies.clear(res);
  }
}
