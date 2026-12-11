import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Pagination } from "../../shared/index.js";
import { UserCardsService } from "../accounts/index.js";
import { ExecutorsService } from "../executors/index.js";
import { FilesService } from "../files/index.js";
import { JobPostsService } from "../job-posts/index.js";
import { NotificationsService } from "../notifications/index.js";
import { ProposalsService } from "../proposals/index.js";
import { RealtimeGateway } from "../realtime/index.js";
import { ChatsRepository, type ChatsFilters } from "./chats.repository.js";
import { MessagesRepository } from "./messages.repository.js";

type ChatRow = NonNullable<Awaited<ReturnType<ChatsRepository["findById"]>>>;

const PREVIEW_LENGTH = 120;

const getInterlocutorId = ({ chatExecutorId, jobPost }: ChatRow, userId: string) =>
  chatExecutorId === userId ? jobPost.authorId : chatExecutorId;

@Injectable()
export class ChatsService {
  constructor(
    private readonly chatsRepository: ChatsRepository,
    private readonly messagesRepository: MessagesRepository,
    private readonly userCardsService: UserCardsService,
    private readonly executorsService: ExecutorsService,
    private readonly jobPostsService: JobPostsService,
    private readonly proposalsService: ProposalsService,
    private readonly filesService: FilesService,
    private readonly notificationsService: NotificationsService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async open({
    userId,
    jobPostId,
    executorId,
  }: {
    userId: string;
    jobPostId: string;
    executorId: string;
  }) {
    const jobPost = await this.jobPostsService.getById(jobPostId);
    if (userId !== jobPost.authorId && userId !== executorId) {
      throw new ForbiddenException("Only the customer and the executor can open the chat");
    }
    if (executorId === jobPost.authorId) {
      throw new ConflictException("Customer cannot open a chat with themselves");
    }
    const existingId = await this.chatsRepository.findId({ jobPostId, executorId });
    if (existingId) {
      return await this.get({ id: existingId, userId });
    }

    if (userId === executorId) {
      if (!(await this.proposalsService.exists({ userId, jobPostId }))) {
        throw new ForbiddenException("Apply to the job post to write to the customer");
      }
    } else {
      if (jobPost.status === "draft") {
        throw new ConflictException("Job post status must be posted");
      }
      await this.executorsService.getReady(executorId);
    }
    const id = await this.chatsRepository.findOrCreate({
      jobPostId,
      executorId,
      customerId: jobPost.authorId,
    });
    return await this.get({ id, userId });
  }

  async get({ id, userId }: { id: string; userId: string }) {
    const row = await this.getRow({ id, userId });
    return (await this.toChats([row], userId))[0]!;
  }

  async findMany(input: ChatsFilters & Pagination & { userId: string }) {
    const { items, total } = await this.chatsRepository.findMany(input);
    return { items: await this.toChats(items, input.userId), total };
  }

  async countUnread(userId: string) {
    return await this.chatsRepository.countUnread(userId);
  }

  async findMessages({ id, userId, ...pagination }: Pagination & { id: string; userId: string }) {
    await this.getRow({ id, userId });
    return await this.messagesRepository.findByChat({ chatId: id, ...pagination });
  }

  async send({
    id,
    userId,
    textMessage,
    attachmentIds,
  }: {
    id: string;
    userId: string;
    textMessage: string | null;
    attachmentIds: string[];
  }) {
    const recipientId = getInterlocutorId(await this.getRow({ id, userId }), userId);
    const fileIds = [...new Set(attachmentIds)];
    await this.filesService.assertOwned({ ids: fileIds, userId, purpose: "message" });

    const message = await this.messagesRepository.create({
      chatId: id,
      authorId: userId,
      textMessage,
      attachmentIds: fileIds,
    });
    for (const participantId of [userId, recipientId]) {
      this.realtimeGateway.emit({ userId: participantId, event: "message", data: message });
    }
    await this.notifyRecipient({
      chatId: id,
      authorId: userId,
      recipientId,
      preview: textMessage ?? message.attachments[0]?.originalName ?? "",
    });
    return message;
  }

  async markAsRead({ id, userId }: { id: string; userId: string }) {
    await this.getRow({ id, userId });
    await this.chatsRepository.markAsRead({ id, userId });
    await this.notificationsService.markAsRead({ userId, chatId: id });
  }

  private async notifyRecipient({
    chatId,
    authorId,
    recipientId,
    preview,
  }: {
    chatId: string;
    authorId: string;
    recipientId: string;
    preview: string;
  }) {
    const unread = await this.notificationsService.countUnread({ userId: recipientId, chatId });
    if (unread > 0) {
      return;
    }
    const author = (await this.userCardsService.findByIds([authorId])).get(authorId);
    await this.notificationsService.notify({
      userId: recipientId,
      type: "new_message",
      title: `Нове повідомлення: ${author?.name ?? "користувач"}`,
      message: preview.length > PREVIEW_LENGTH ? `${preview.slice(0, PREVIEW_LENGTH)}…` : preview,
      chatId,
    });
  }

  private async getRow(input: { id: string; userId: string }) {
    const chat = await this.chatsRepository.findById(input);
    if (!chat) {
      throw new NotFoundException("Chat is not found");
    }
    return chat;
  }

  private async toChats(rows: ChatRow[], userId: string) {
    if (rows.length === 0) {
      return [];
    }
    const cards = await this.userCardsService.findByIds(
      rows.map((row) => getInterlocutorId(row, userId)),
    );
    const lastMessages = await this.messagesRepository.findLast(rows.map(({ id }) => id));
    return rows.map((row) => ({
      id: row.id,
      interlocutor: {
        ...cards.get(getInterlocutorId(row, userId))!,
        specialization: row.chatExecutorId === userId ? null : row.specialization,
      },
      jobPost: { ...row.jobPost, executorId: row.chosenExecutorId },
      lastMessage: lastMessages.find(({ chatId }) => chatId === row.id) ?? null,
      unreadCount: row.unreadCount,
    }));
  }
}
