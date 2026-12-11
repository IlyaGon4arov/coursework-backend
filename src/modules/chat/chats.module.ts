import { Module } from "@nestjs/common";
import { AccountsModule } from "../accounts/index.js";
import { ExecutorsModule } from "../executors/index.js";
import { FilesModule } from "../files/index.js";
import { JobPostsModule } from "../job-posts/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { ProposalsModule } from "../proposals/index.js";
import { RealtimeModule } from "../realtime/index.js";
import { ChatsController } from "./chats.controller.js";
import { ChatsRepository } from "./chats.repository.js";
import { ChatsService } from "./chats.service.js";
import { MessagesRepository } from "./messages.repository.js";

@Module({
  imports: [
    AccountsModule,
    ExecutorsModule,
    FilesModule,
    JobPostsModule,
    NotificationsModule,
    ProposalsModule,
    RealtimeModule,
  ],
  controllers: [ChatsController],
  providers: [ChatsService, ChatsRepository, MessagesRepository],
})
export class ChatsModule {}
