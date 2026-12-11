import { Module } from "@nestjs/common";
import { MailerService } from "./mailer.service.js";
import { BullModule } from "@nestjs/bullmq";
import { MailerProcessor } from "./mailer.processor.js";

@Module({
  imports: [BullModule.registerQueue({ name: "mail" })],
  providers: [MailerService, MailerProcessor],
  exports: [MailerService],
})
export class MailerModule {}
