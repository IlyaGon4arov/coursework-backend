import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { DrizzleTx, files, messageAttachments, messages } from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";

const messageFields = {
  id: messages.id,
  chatId: messages.chatId,
  authorId: messages.authorId,
  textMessage: messages.textMessage,
  createdAt: messages.createdAt,
};

@Injectable()
export class MessagesRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  @Transactional()
  async create({
    attachmentIds,
    ...data
  }: {
    chatId: string;
    authorId: string;
    textMessage: string | null;
    attachmentIds: string[];
  }) {
    const result = await this.db.insert(messages).values(data).returning(messageFields);
    const message = result[0]!;
    if (attachmentIds.length > 0) {
      await this.db
        .insert(messageAttachments)
        .values(attachmentIds.map((fileId) => ({ messageId: message.id, fileId })));
    }
    return (await this.withAttachments([message]))[0]!;
  }

  async findByChat({ chatId, page, limit }: Pagination & { chatId: string }) {
    const where = and(eq(messages.chatId, chatId), isNull(messages.deletedAt));
    const items = await this.db
      .select(messageFields)
      .from(messages)
      .where(where)
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const total = await this.db.$count(messages, where);
    return { items: await this.withAttachments(items), total };
  }

  async findLast(chatIds: string[]) {
    const items = await this.db
      .selectDistinctOn([messages.chatId], messageFields)
      .from(messages)
      .where(and(inArray(messages.chatId, chatIds), isNull(messages.deletedAt)))
      .orderBy(messages.chatId, desc(messages.createdAt), desc(messages.id));
    return await this.withAttachments(items);
  }

  private async withAttachments<T extends { id: string }>(items: T[]) {
    const ids = items.map(({ id }) => id);
    const attachments = await this.db
      .select({
        messageId: messageAttachments.messageId,
        file: {
          id: files.id,
          originalName: files.originalName,
          mimeType: files.mimeType,
          sizeBytes: files.sizeBytes,
        },
      })
      .from(messageAttachments)
      .innerJoin(files, eq(files.id, messageAttachments.fileId))
      .where(inArray(messageAttachments.messageId, ids));
    return items.map((item) => ({
      ...item,
      attachments: attachments
        .filter(({ messageId }) => messageId === item.id)
        .map(({ file }) => file),
    }));
  }
}
