import { randomInt, randomUUID } from "node:crypto";
import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { UsersService } from "../users/index.js";
import { Transactional } from "@nestjs-cls/transactional";
import { role } from "../../db/schemas/index.js";
import { ProfilesService } from "../profiles/profiles.service.js";
import { MailerService } from "../../infra/mailer/mailer.service.js";
import { InjectRedis } from "../../infra/redis/redis.module.js";
import { Redis } from "ioredis";
import { AccessTokenPayload, RefreshTokenPayload } from "./token-payloads.interface.js";
import { InjectJwtAccess } from "./jwt/jwt-access.module.js";
import { JwtService } from "@nestjs/jwt";
import { InjectJwtRefresh } from "./jwt/jwt-refresh.module.js";

interface RegisterBase {
  email: string;
  defaultRole: (typeof role.enumValues)[number];
}

interface RegisterHuman extends RegisterBase {
  type: "human";
  firstName: string;
  lastName: string;
}

interface RegisterLegalEntity extends RegisterBase {
  type: "legal_entity";
  name: string;
}

@Injectable()
export class AuthService {
  static readonly SESSION_ABSOLUTE_TTL_DAYS = 90;
  static readonly OTP_LENGTH = 6;
  static readonly OTP_TTL_SECONDS = 10 * 60;

  constructor(
    @InjectJwtAccess() private readonly accessToken: JwtService,
    @InjectJwtRefresh() private readonly refreshToken: JwtService,
    @InjectRedis() private readonly redis: Redis,
    private readonly usersService: UsersService,
    private readonly profilesService: ProfilesService,
    private readonly mailerService: MailerService,
  ) {}

  @Transactional()
  async register(input: RegisterHuman | RegisterLegalEntity) {
    const user = await this.usersService.create({ email: input.email });
    switch (input.type) {
      case "human":
        await this.profilesService.create({
          userId: user.id,
          ...input,
        });
        break;
      case "legal_entity":
        await this.profilesService.create({
          userId: user.id,
          ...input,
        });
        break;
      default:
        throw new InternalServerErrorException();
    }
  }

  async sendOtp({ email }: { email: string }) {
    const user = await this.usersService.findByEmail({ email, forUpdate: false });

    if (!user) {
      return;
    }
    const code = this.generateOtp();
    await this.redis.set(
      this.getVerificationCacheFieldName({ userId: user.id }),
      code,
      "EX",
      AuthService.OTP_TTL_SECONDS,
    );
    await this.mailerService.create({
      to: email,
      template: "verification-code",
      contentArgs: [code],
    });
  }

  @Transactional()
  async verifyAccount({ email, code }: { email: string; code: string }) {
    const user = await this.usersService.findByEmail({ email, forUpdate: true });

    if (!user) {
      throw this.getNotFoundOtpException();
    }

    const cacheFieldName = this.getVerificationCacheFieldName({ userId: user.id });

    const cacheCode = await this.redis.get(cacheFieldName);
    if (cacheCode === null) {
      throw this.getNotFoundOtpException();
    }

    if (cacheCode !== code) {
      throw this.getNotFoundOtpException();
    }

    await this.redis.del(cacheFieldName);
    if (!user.emailVerifiedAt) {
      await this.usersService.verifyEmail({ userId: user.id });
    }

    return this.login({ userId: user.id });
  }

  async refresh(token: RefreshTokenPayload) {
    const raw = await this.redis.getdel(
      this.getRefreshCacheFieldName({ familyId: token.familyId, userId: token.userId }),
    );
    if (raw === null) {
      throw this.getExpiredSessionException();
    }

    const session = JSON.parse(raw) as { jti: string; absoluteExpiresAt: string };
    if (token.jti !== session.jti) {
      throw this.getExpiredSessionException();
    }

    return this.login({
      userId: token.userId,
      prev: { familyId: token.familyId, absoluteExpiresAt: session.absoluteExpiresAt },
    });
  }

  async logout({ userId, familyId }: { userId: string; familyId: string }) {
    await this.redis.del(this.getRefreshCacheFieldName({ familyId, userId }));
  }

  // PRIVATE

  private async login({
    userId,
    prev,
  }: {
    userId: string;
    prev?: { familyId: string; absoluteExpiresAt: string };
  }) {
    const absoluteExpiresAt = prev
      ? Temporal.Instant.from(prev.absoluteExpiresAt)
      : Temporal.Now.instant().add({ hours: AuthService.SESSION_ABSOLUTE_TTL_DAYS * 24 });

    const jwt = await this.getJwtPair({ userId, familyId: prev?.familyId });
    await this.redis.set(
      this.getRefreshCacheFieldName({ familyId: jwt.refreshPayload.familyId, userId }),
      JSON.stringify({
        jti: jwt.refreshPayload.jti,
        absoluteExpiresAt: absoluteExpiresAt.toString(),
      }),
      "PXAT",
      absoluteExpiresAt.epochMilliseconds,
    );

    return {
      tokens: {
        access: jwt.accessToken,
        refresh: jwt.refreshToken,
      },
      payload: {
        userId,
      },
    };
  }

  private async getJwtPair(data: { userId: string; familyId?: string }) {
    const familyId = data.familyId ?? randomUUID();

    const accessToken = await this.accessToken.signAsync<AccessTokenPayload>({
      userId: data.userId,
      familyId,
    });

    const refreshJti = randomUUID();
    const refreshToken = await this.refreshToken.signAsync<RefreshTokenPayload>({
      jti: refreshJti,
      userId: data.userId,
      familyId,
    });

    return { accessToken, refreshToken, refreshPayload: { jti: refreshJti, familyId } };
  }

  private getExpiredSessionException() {
    return new UnauthorizedException("Session is expired");
  }

  private getNotFoundOtpException() {
    return new NotFoundException("Code is not found");
  }

  private getVerificationCacheFieldName({ userId }: { userId: string }) {
    return `verification:${userId}`;
  }

  private getRefreshCacheFieldName({ userId, familyId }: { userId: string; familyId: string }) {
    return `refresh:${userId}:${familyId}`;
  }

  private generateOtp(): string {
    const code = randomInt(10 ** AuthService.OTP_LENGTH);
    return code.toString().padStart(AuthService.OTP_LENGTH, "0");
  }
}
