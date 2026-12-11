import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { Pagination } from "../../shared/index.js";
import { FilesService } from "../files/index.js";
import { PortfolioRepository, type PortfolioWorkData } from "./portfolio.repository.js";

@Injectable()
export class PortfolioService {
  constructor(
    private readonly portfolioRepository: PortfolioRepository,
    private readonly filesService: FilesService,
  ) {}

  async findByUserId(input: Pagination & { userId: string }) {
    return await this.portfolioRepository.findByUserId(input);
  }

  async create(input: PortfolioWorkData & { userId: string }) {
    await this.assertImageOwned(input);
    const id = await this.portfolioRepository.create(input);
    return await this.getById(id);
  }

  async update(input: Partial<PortfolioWorkData> & { id: string; userId: string }) {
    await this.assertImageOwned(input);
    const updated = await this.portfolioRepository.update(input);
    if (!updated) {
      throw this.getNotFoundException();
    }
    return await this.getById(input.id);
  }

  async delete(input: { id: string; userId: string }) {
    const deleted = await this.portfolioRepository.delete(input);
    if (!deleted) {
      throw this.getNotFoundException();
    }
  }

  async assertOwned({ ids, userId }: { ids: string[]; userId: string }) {
    if (ids.length === 0) {
      return;
    }
    const count = await this.portfolioRepository.countOwned({ ids, userId });
    if (count !== new Set(ids).size) {
      throw new BadRequestException("Some of the portfolio works are not found");
    }
  }

  private async getById(id: string) {
    const work = await this.portfolioRepository.findById(id);
    if (!work) {
      throw this.getNotFoundException();
    }
    return work;
  }

  private async assertImageOwned({ imageId, userId }: { imageId?: string | null; userId: string }) {
    if (imageId) {
      await this.filesService.assertOwned({ ids: [imageId], userId, purpose: "portfolio" });
    }
  }

  private getNotFoundException() {
    return new NotFoundException("Portfolio work is not found");
  }
}
