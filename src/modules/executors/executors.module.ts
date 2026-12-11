import { Module } from "@nestjs/common";
import { ExecutorsController } from "./executors.controller.js";
import { ExecutorsRepository } from "./executors.repository.js";
import { ExecutorsService } from "./executors.service.js";

@Module({
  controllers: [ExecutorsController],
  providers: [ExecutorsService, ExecutorsRepository],
  exports: [ExecutorsService],
})
export class ExecutorsModule {}
