import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse } from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { EXECUTORS_DTO } from "./dto/index.js";
import type { ListExecutorsRequestQuery } from "./dto/list-executors/list-executors.request.dto.js";
import { ExecutorsService } from "./executors.service.js";

@Controller("executors")
@ApiBadRequestResponse({ standardSchema: errorResponseSchema })
export class ExecutorsController {
  constructor(private readonly executorsService: ExecutorsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: EXECUTORS_DTO.list.response.body })
  async findMany(
    @Query({ schema: EXECUTORS_DTO.list.request.query }) query: ListExecutorsRequestQuery,
  ) {
    return await this.executorsService.findMany(query);
  }

  @Get(":id")
  @ApiOkResponse({ standardSchema: EXECUTORS_DTO.details.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async getDetails(@Param("id", ParseUUIDPipe) id: string) {
    return await this.executorsService.getDetails(id);
  }
}
