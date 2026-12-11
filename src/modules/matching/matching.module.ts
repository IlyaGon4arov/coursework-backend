import { Module } from "@nestjs/common";
import { MatchingRepository } from "./matching.repository.js";
import { MatchingService } from "./matching.service.js";

@Module({
  providers: [MatchingService, MatchingRepository],
  exports: [MatchingService],
})
export class MatchingModule {}
