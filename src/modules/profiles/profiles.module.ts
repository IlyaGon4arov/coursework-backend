import { Module } from "@nestjs/common";
import { ProfilesService } from "./profiles.service.js";
import { ProfilesRepository } from "./profiles.repository.js";

@Module({
  providers: [ProfilesService, ProfilesRepository],
  exports: [ProfilesService],
})
export class ProfilesModule {}
