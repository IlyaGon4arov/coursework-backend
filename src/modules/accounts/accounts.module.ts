import { Module } from "@nestjs/common";
import { FilesModule } from "../files/index.js";
import { AccountsController } from "./accounts.controller.js";
import { AccountsRepository } from "./accounts.repository.js";
import { AccountsService } from "./accounts.service.js";
import { UserCardsRepository } from "./user-cards.repository.js";
import { UserCardsService } from "./user-cards.service.js";

@Module({
  imports: [FilesModule],
  controllers: [AccountsController],
  providers: [AccountsService, AccountsRepository, UserCardsService, UserCardsRepository],
  exports: [UserCardsService],
})
export class AccountsModule {}
