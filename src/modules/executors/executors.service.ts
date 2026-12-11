import { Injectable, NotFoundException } from "@nestjs/common";
import type { Pagination } from "../../shared/index.js";
import {
  ExecutorsRepository,
  type ExecutorsFilters,
  type ExecutorsSort,
} from "./executors.repository.js";

@Injectable()
export class ExecutorsService {
  constructor(private readonly executorsRepository: ExecutorsRepository) {}

  async findMany(input: ExecutorsFilters & Pagination & { sort: ExecutorsSort }) {
    return await this.executorsRepository.findMany(input);
  }

  async findByIds(userIds: string[]) {
    const ids = [...new Set(userIds)];
    const executors = ids.length > 0 ? await this.executorsRepository.findByIds(ids) : [];
    return new Map(executors.map((executor) => [executor.userId, executor] as const));
  }

  async getReady(userId: string) {
    const executor = (await this.findByIds([userId])).get(userId);
    if (!executor) {
      throw new NotFoundException("Executor is not found");
    }
    return executor;
  }

  async getDetails(userId: string) {
    const executor = await this.getReady(userId);
    return { ...executor, ...(await this.executorsRepository.findDetails(userId)) };
  }
}
