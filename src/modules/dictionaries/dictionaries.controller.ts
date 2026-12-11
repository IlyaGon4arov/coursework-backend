import { Controller, Get, Query } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { DictionariesService } from "./dictionaries.service.js";
import { DICTIONARIES_DTO } from "./dto/index.js";
import type { SearchRequestQuery } from "./dto/search/search.request.dto.js";

@Controller("dictionaries")
export class DictionariesController {
  constructor(private readonly dictionariesService: DictionariesService) {}

  @Get("cities")
  @ApiOkResponse({ standardSchema: DICTIONARIES_DTO.cities.response.body })
  async findCities(
    @Query({ schema: DICTIONARIES_DTO.cities.request.query }) query: SearchRequestQuery,
  ) {
    return await this.dictionariesService.findCities(query);
  }

  @Get("specializations")
  @ApiOkResponse({ standardSchema: DICTIONARIES_DTO.specializations.response.body })
  async findSpecializations() {
    return await this.dictionariesService.findSpecializations();
  }

  @Get("categories")
  @ApiOkResponse({ standardSchema: DICTIONARIES_DTO.categories.response.body })
  async findCategories() {
    return await this.dictionariesService.findCategories();
  }

  @Get("skills")
  @ApiOkResponse({ standardSchema: DICTIONARIES_DTO.skills.response.body })
  async findPopularSkills(
    @Query({ schema: DICTIONARIES_DTO.skills.request.query }) query: SearchRequestQuery,
  ) {
    return await this.dictionariesService.findPopularSkills(query);
  }
}
