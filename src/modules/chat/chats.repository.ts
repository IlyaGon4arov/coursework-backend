import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, count, desc, eq, gt, ilike, isNotNull, or, sql } from "drizzle-orm";
import {
  chatParticipants,
  chats,
  DrizzleTx,
  executorProfiles,
  humanProfiles,
  jobPosts,
  legalEntityProfiles,
  messages,
  proposals,
  specializations,
} from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";
import { userName } from "../accounts/index.js";

export interface ChatsFilters {
  search?: string;
  unreadOnly?: boolean;
}

@Injectable()
export class ChatsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  @Transactional()
  async findOrCreate({
    jobPostId,
    executorId,
    customerId,
  }: {
    jobPostId: string;
    executorId: string;
    customerId: string;
  }) {
    const created = await this.db
      .insert(chats)
      .values({ jobPostId, executorId })
      .onConflictDoNothing({ target: [chats.jobPostId, chats.executorId] })
      .returning({ id: chats.id });
    if (!created[0]) {
      return (await this.findId({ jobPostId, executorId }))!;
    }
    const chatId = created[0].id;
    await this.db
      .insert(chatParticipants)
      .values([customerId, executorId].map((userId) => ({ chatId, userId })));
    return chatId;
  }

  async findId({ jobPostId, executorId }: { jobPostId: string; executorId: string }) {
    const result = await this.db
      .select({ id: chats.id })
      .from(chats)
      .where(and(eq(chats.jobPostId, jobPostId), eq(chats.executorId, executorId)));
    return result[0]?.id;
  }

  async findById({ id, userId }: { id: string; userId: string }) {
    const result = await this.selectChats(userId).where(
      and(eq(chats.id, id), eq(chatParticipants.userId, userId)),
    );
    return result[0];
  }

  async findMany({
    userId,
    search,
    unreadOnly,
    page,
    limit,
  }: ChatsFilters & Pagination & { userId: string }) {
    const where = and(
      eq(chatParticipants.userId, userId),
      search ? or(ilike(userName, `%${search}%`), ilike(jobPosts.title, `%${search}%`)) : undefined,
      unreadOnly ? gt(this.countUnreadMessages(userId), 0) : undefined,
    );
    const lastActivityAt = sql`coalesce((select max(${messages.createdAt}) from ${messages} where ${messages.chatId} = ${chats.id} and ${messages.deletedAt} is null), ${chats.createdAt})`;

    const items = await this.selectChats(userId)
      .where(where)
      .orderBy(desc(lastActivityAt), desc(chats.id))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const interlocutorId = this.getInterlocutorId(userId);
    const total = await this.db
      .select({ count: count() })
      .from(chats)
      .innerJoin(chatParticipants, eq(chatParticipants.chatId, chats.id))
      .innerJoin(jobPosts, eq(jobPosts.id, chats.jobPostId))
      .leftJoin(humanProfiles, eq(humanProfiles.userId, interlocutorId))
      .leftJoin(legalEntityProfiles, eq(legalEntityProfiles.userId, interlocutorId))
      .where(where);
    return { items, total: total[0]!.count };
  }

  async countUnread(userId: string) {
    const result = await this.db
      .select({ count: count() })
      .from(chats)
      .innerJoin(chatParticipants, eq(chatParticipants.chatId, chats.id))
      .where(and(eq(chatParticipants.userId, userId), gt(this.countUnreadMessages(userId), 0)));
    return result[0]!.count;
  }

  async markAsRead({ id, userId }: { id: string; userId: string }) {
    await this.db
      .update(chatParticipants)
      .set({ lastReadAt: sql`now()` })
      .where(and(eq(chatParticipants.chatId, id), eq(chatParticipants.userId, userId)));
  }

  private selectChats(userId: string) {
    const interlocutorId = this.getInterlocutorId(userId);
    return this.db
      .select({
        id: chats.id,
        chatExecutorId: chats.executorId,
        specialization: specializations.name,
        jobPost: {
          id: jobPosts.id,
          title: jobPosts.title,
          status: jobPosts.status,
          price: jobPosts.price,
          currency: jobPosts.currency,
          deadline: jobPosts.deadline,
          authorId: jobPosts.authorId,
        },
        chosenExecutorId: proposals.userId,
        unreadCount: this.countUnreadMessages(userId),
      })
      .from(chats)
      .innerJoin(chatParticipants, eq(chatParticipants.chatId, chats.id))
      .innerJoin(jobPosts, eq(jobPosts.id, chats.jobPostId))
      .leftJoin(
        proposals,
        and(eq(proposals.jobPostId, jobPosts.id), isNotNull(proposals.acceptedAt)),
      )
      .leftJoin(humanProfiles, eq(humanProfiles.userId, interlocutorId))
      .leftJoin(legalEntityProfiles, eq(legalEntityProfiles.userId, interlocutorId))
      .leftJoin(executorProfiles, eq(executorProfiles.userId, chats.executorId))
      .leftJoin(specializations, eq(specializations.id, executorProfiles.specializationId))
      .$dynamic();
  }

  private getInterlocutorId(userId: string) {
    return sql<string>`case when ${chats.executorId} = ${userId} then ${jobPosts.authorId} else ${chats.executorId} end`;
  }

  private countUnreadMessages(userId: string) {
    return sql<number>`(select count(*) from ${messages} where ${messages.chatId} = ${chats.id} and ${messages.authorId} is distinct from ${userId} and ${messages.createdAt} > ${chatParticipants.lastReadAt} and ${messages.deletedAt} is null)`.mapWith(
      Number,
    );
  }
}
