import { Module } from "@nestjs/common";
import { MailerModule } from "../../infra/mailer/mailer.module.js";
import { RealtimeModule } from "../realtime/index.js";
import { UsersModule } from "../users/index.js";
import { NotificationsController } from "./notifications.controller.js";
import { NotificationsRepository } from "./notifications.repository.js";
import { NotificationsService } from "./notifications.service.js";

@Module({
  imports: [MailerModule, RealtimeModule, UsersModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsRepository],
  exports: [NotificationsService],
})
export class NotificationsModule {}
