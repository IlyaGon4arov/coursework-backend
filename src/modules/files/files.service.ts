import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { Disk } from "flydrive";
import type { FilePurpose } from "../../db/schemas/index.js";
import { InjectStorage } from "../../infra/storage/index.js";
import { FILE_LIMITS, MIME_TYPES } from "./files.constants.js";
import { FilesRepository } from "./files.repository.js";

interface UploadInput {
  userId: string;
  purpose: FilePurpose;
  originalName: string;
  content: Buffer;
}

@Injectable()
export class FilesService {
  constructor(
    @InjectStorage() private readonly storage: Disk,
    private readonly filesRepository: FilesRepository,
  ) {}

  async upload({ userId, purpose, originalName, content }: UploadInput) {
    const { extensions, maxSize } = FILE_LIMITS[purpose];
    const extension = extname(originalName).toLowerCase();

    if (!extensions.includes(extension)) {
      throw new BadRequestException(`Allowed file types: ${extensions.join(", ")}`);
    }
    if (content.length > maxSize) {
      throw new BadRequestException(`File is larger than ${maxSize / 1024 / 1024} MB`);
    }

    const path = `${purpose}/${randomUUID()}${extension}`;
    await this.storage.put(path, content);

    return await this.filesRepository.create({
      path,
      purpose,
      originalName,
      mimeType: MIME_TYPES[extension]!,
      sizeBytes: content.length,
      uploadedById: userId,
    });
  }

  async download({ id, userId }: { id: string; userId?: string }) {
    const file = await this.filesRepository.findById(id);
    if (!file || !(await this.canRead({ file, userId }))) {
      throw new NotFoundException("File is not found");
    }
    return { file, stream: await this.storage.getStream(file.path) };
  }

  async assertOwned({
    ids,
    userId,
    purpose,
  }: {
    ids: string[];
    userId: string;
    purpose: FilePurpose;
  }) {
    if (ids.length === 0) {
      return;
    }
    const count = await this.filesRepository.countOwned({ ids, userId, purpose });
    if (count !== new Set(ids).size) {
      throw new BadRequestException("Some of the files are not found");
    }
  }

  private async canRead({
    file,
    userId,
  }: {
    file: { id: string; purpose: FilePurpose; uploadedById: string | null };
    userId?: string;
  }) {
    if (file.purpose !== "message") {
      return true;
    }
    if (!userId) {
      return false;
    }
    return (
      file.uploadedById === userId ||
      (await this.filesRepository.isSharedInChat({ fileId: file.id, userId }))
    );
  }
}
