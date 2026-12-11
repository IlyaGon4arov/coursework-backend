import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import {
  chatParticipants,
  DrizzleTx,
  FilePurpose,
  files,
  messageAttachments,
  messages,
} from "../../db/schemas/index.js";

@Injectable()
export class FilesRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async create(file: typeof files.$inferInsert) {
    const result = await this.db.insert(files).values(file).returning({
      id: files.id,
      originalName: files.originalName,
      mimeType: files.mimeType,
      sizeBytes: files.sizeBytes,
    });
    return result[0]!;
  }

  async findById(id: string) {
    const result = await this.db.select().from(files).where(eq(files.id, id));
    return result[0];
  }

  async countOwned({
    ids,
    userId,
    purpose,
  }: {
    ids: string[];
    userId: string;
    purpose: FilePurpose;
  }) {
    return await this.db.$count(
      files,
      and(inArray(files.id, ids), eq(files.uploadedById, userId), eq(files.purpose, purpose)),
    );
  }

  async isSharedInChat({ fileId, userId }: { fileId: string; userId: string }) {
    const result = await this.db
      .select({ chatId: messages.chatId })
      .from(messageAttachments)
      .innerJoin(messages, eq(messages.id, messageAttachments.messageId))
      .innerJoin(chatParticipants, eq(chatParticipants.chatId, messages.chatId))
      .where(and(eq(messageAttachments.fileId, fileId), eq(chatParticipants.userId, userId)))
      .limit(1);
    return result.length > 0;
  }
}
