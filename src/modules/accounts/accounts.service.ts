import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { FilesService } from "../files/index.js";
import {
  AccountsRepository,
  type ExecutorProfileData,
  type ProfileData,
} from "./accounts.repository.js";

@Injectable()
export class AccountsService {
  constructor(
    private readonly accountsRepository: AccountsRepository,
    private readonly filesService: FilesService,
  ) {}

  async getMine(userId: string) {
    const profile = await this.accountsRepository.findById(userId);
    if (!profile) {
      throw new NotFoundException("Profile is not found");
    }
    const { rate, currency, specialization, skills, ...base } = profile;
    return {
      ...base,
      executor: {
        rate,
        currency: currency ?? "UAH",
        specialization,
        categories: await this.accountsRepository.findExecutorCategories(userId),
        skills: skills ?? [],
      },
    };
  }

  async update({ userId, ...data }: ProfileData & { userId: string }) {
    if (data.avatarId) {
      await this.filesService.assertOwned({ ids: [data.avatarId], userId, purpose: "avatar" });
    }
    if (data.cityId && !(await this.accountsRepository.cityExists(data.cityId))) {
      throw new BadRequestException("City is not found");
    }
    await this.accountsRepository.update({ userId, ...data });
    return await this.getMine(userId);
  }

  async updateExecutor({ userId, ...data }: ExecutorProfileData & { userId: string }) {
    if (!(await this.accountsRepository.specializationExists(data.specializationId))) {
      throw new BadRequestException("Specialization is not found");
    }
    const categoryIds = [...new Set(data.categoryIds)];
    if ((await this.accountsRepository.countCategories(categoryIds)) !== categoryIds.length) {
      throw new BadRequestException("Some of the categories are not found");
    }
    await this.accountsRepository.updateExecutor({ userId, ...data, categoryIds });
    return await this.getMine(userId);
  }
}
