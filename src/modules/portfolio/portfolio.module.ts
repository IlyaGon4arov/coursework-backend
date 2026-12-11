import { Module } from "@nestjs/common";
import { FilesModule } from "../files/index.js";
import { ExecutorPortfolioController } from "./executor-portfolio.controller.js";
import { PortfolioController } from "./portfolio.controller.js";
import { PortfolioRepository } from "./portfolio.repository.js";
import { PortfolioService } from "./portfolio.service.js";

@Module({
  imports: [FilesModule],
  controllers: [PortfolioController, ExecutorPortfolioController],
  providers: [PortfolioService, PortfolioRepository],
  exports: [PortfolioService],
})
export class PortfolioModule {}
