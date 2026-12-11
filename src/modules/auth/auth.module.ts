import { Module } from "@nestjs/common";
import { MailerModule } from "../../infra/mailer/mailer.module.js";
import { ProfilesModule } from "../profiles/index.js";
import { UsersModule } from "../users/index.js";
import { AuthCookiesService } from "./auth-cookies.service.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { JwtAccessModule } from "./jwt/jwt-access.module.js";
import { JwtRefreshModule } from "./jwt/jwt-refresh.module.js";

@Module({
  imports: [JwtAccessModule, JwtRefreshModule, UsersModule, ProfilesModule, MailerModule],
  controllers: [AuthController],
  providers: [AuthService, AuthCookiesService],
})
export class AuthModule {}
