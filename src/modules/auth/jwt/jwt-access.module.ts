import { Global, Inject, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule, JwtService } from "@nestjs/jwt";

const JWT_ACCESS = Symbol("JWT_ACCESS");
export const InjectJwtAccess = () => Inject(JWT_ACCESS);

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow("JWT_ACCESS_SECRET"),
        signOptions: { expiresIn: config.getOrThrow("JWT_ACCESS_TTL") },
      }),
    }),
  ],
  providers: [{ provide: JWT_ACCESS, useExisting: JwtService }],
  exports: [JWT_ACCESS],
})
export class JwtAccessModule {}
