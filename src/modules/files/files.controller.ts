import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { filePurpose } from "../../db/schemas/index.js";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, OptionalAuth, type AccessTokenPayload } from "../auth/index.js";
import { FILES_DTO } from "./dto/index.js";
import type { UploadFileRequestBody } from "./dto/upload-file/upload-file.request.dto.js";
import { INLINE_MIME_TYPES, MAX_FILE_SIZE } from "./files.constants.js";
import { FilesService } from "./files.service.js";

@Controller("files")
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Auth()
  @Post()
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_FILE_SIZE },
      defParamCharset: "utf8",
    }),
  )
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "purpose"],
      properties: {
        file: { type: "string", format: "binary" },
        purpose: { type: "string", enum: filePurpose.enumValues },
      },
    },
  })
  @ApiCreatedResponse({ standardSchema: FILES_DTO.upload.response.body })
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  async upload(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: FILES_DTO.upload.request.body }) body: UploadFileRequestBody,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException("File is required");
    }
    return await this.filesService.upload({
      userId: user.userId,
      purpose: body.purpose,
      originalName: file.originalname,
      content: file.buffer,
    });
  }

  @OptionalAuth()
  @Get(":id")
  @Header("X-Content-Type-Options", "nosniff")
  @ApiOkResponse({ content: { "*/*": { schema: { type: "string", format: "binary" } } } })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async download(
    @CurrentUser() user: AccessTokenPayload | undefined,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const { file, stream } = await this.filesService.download({ id, userId: user?.userId });
    const disposition = INLINE_MIME_TYPES.includes(file.mimeType) ? "inline" : "attachment";

    return new StreamableFile(stream, {
      type: file.mimeType,
      length: file.sizeBytes,
      disposition: `${disposition}; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    });
  }
}
