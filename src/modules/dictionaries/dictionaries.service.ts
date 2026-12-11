import { Injectable } from "@nestjs/common";
import { DictionariesRepository } from "./dictionaries.repository.js";

@Injectable()
export class DictionariesService {
  constructor(private readonly dictionariesRepository: DictionariesRepository) {}

  async findCities(input: { search?: string; limit: number }) {
    return await this.dictionariesRepository.findCities(input);
  }

  async findSpecializations() {
    return await this.dictionariesRepository.findSpecializations();
  }

  async findCategories() {
    return await this.dictionariesRepository.findCategories();
  }

  async findPopularSkills(input: { search?: string; limit: number }) {
    const skills = await this.dictionariesRepository.findPopularSkills(input);
    return skills.map((skill) => skill.name);
  }
}
