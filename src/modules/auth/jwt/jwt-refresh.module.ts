import { Inject, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule, JwtService } from "@nestjs/jwt";

const JWT_REFRESH = Symbol("JWT_REFRESH");
export const InjectJwtRefresh = () => Inject(JWT_REFRESH);

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow("JWT_REFRESH_SECRET"),
        signOptions: { expiresIn: config.getOrThrow("JWT_REFRESH_TTL") },
      }),
    }),
  ],
  providers: [{ provide: JWT_REFRESH, useExisting: JwtService }],
  exports: [JWT_REFRESH],
})
export class JwtRefreshModule {}
