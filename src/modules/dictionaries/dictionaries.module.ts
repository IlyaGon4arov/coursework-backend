import { Module } from "@nestjs/common";
import { DictionariesController } from "./dictionaries.controller.js";
import { DictionariesRepository } from "./dictionaries.repository.js";
import { DictionariesService } from "./dictionaries.service.js";

@Module({
  controllers: [DictionariesController],
  providers: [DictionariesService, DictionariesRepository],
})
export class DictionariesModule {}
