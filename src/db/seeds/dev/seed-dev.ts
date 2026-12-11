import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import { NodeEnv } from "../../../shared/node-env.constant.js";
import { getToday } from "../../../shared/today.util.js";
import {
  categories,
  chatParticipants,
  chats,
  cities,
  customerProfiles,
  executorProfiles,
  executorProfilesToCategories,
  humanProfiles,
  invoices,
  jobPosts,
  legalEntityProfiles,
  messages,
  notifications,
  notificationSettings,
  paymentAttempts,
  payoutMethods,
  payouts,
  portfolioWorks,
  profiles,
  proposalPinnedWorks,
  proposals,
  reviews,
  savedJobPosts,
  specializations,
  users,
} from "../../schemas/index.js";
import { PLATFORM_FEE_RATE } from "../../../modules/payments/payments.constants.js";
import { seed } from "../seed.js";
import { ACCOUNT_SEEDS, type AccountKey, type AccountSeed } from "./accounts.data.js";
import { JOB_POST_SEEDS, type JobPostSeed, type ProposalSeed } from "./job-posts.data.js";

type Db = Pick<NodePgDatabase, "transaction">;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Notification = typeof notifications.$inferInsert & { createdAt: Temporal.Instant };

interface Context {
  now: Temporal.Instant;
  cityIds: Map<string, string>;
  categoryIds: Map<string, string>;
  specializationIds: Map<string, string>;
  userIds: Map<string, string>;
  workIds: Map<string, string>;
  payoutMethodIds: Map<string, string>;
}

const HOURS_TO_ACCEPT = 24;
const HOURS_TO_PAY = 2;
const READ_NOTIFICATIONS_AFTER_HOURS = 72;

const accountEntries = Object.entries(ACCOUNT_SEEDS) as [AccountKey, AccountSeed][];

const pick = (map: Map<string, string>, key: string) => {
  const value = map.get(key);
  if (value === undefined) {
    throw new Error(`Unknown seed reference: ${key}`);
  }
  return value;
};

const getWorkKey = (account: AccountKey, title: string) => `${account}:${title}`;

const daysBefore = (now: Temporal.Instant, days: number) => now.subtract({ hours: days * 24 });

export async function seedDev(db: Db) {
  return await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: users.id })
      .from(users)
      .where(
        inArray(
          users.email,
          accountEntries.map(([, account]) => account.email),
        ),
      )
      .limit(1);
    if (existing.length > 0) {
      return null;
    }

    await seed(tx);

    const context: Context = {
      now: Temporal.Now.instant(),
      cityIds: toIds(await tx.select({ id: cities.id, name: cities.name }).from(cities)),
      categoryIds: toIds(
        await tx.select({ id: categories.id, name: categories.name }).from(categories),
      ),
      specializationIds: toIds(
        await tx
          .select({ id: specializations.id, name: specializations.name })
          .from(specializations),
      ),
      userIds: new Map(accountEntries.map(([key]) => [key, randomUUID()])),
      workIds: new Map(),
      payoutMethodIds: new Map(),
    };

    for (const [key, account] of accountEntries) {
      await createAccount(tx, context, key, account);
    }
    for (const jobPost of JOB_POST_SEEDS) {
      await createJobPost(tx, context, jobPost);
    }

    await tx.insert(notificationSettings).values([
      { userId: pick(context.userIds, "customer"), category: "messages", email: false, site: true },
      {
        userId: pick(context.userIds, "executorFrontend"),
        category: "recommendations",
        email: true,
        site: true,
      },
    ]);

    return {
      accounts: accountEntries.map(([, account]) => account.email),
      jobPosts: JOB_POST_SEEDS.length,
      proposals: JOB_POST_SEEDS.flatMap((jobPost) => jobPost.proposals).length,
    };
  });
}

function toIds(rows: { id: string; name: string }[]) {
  return new Map(rows.map((row) => [row.name, row.id]));
}

async function createAccount(tx: Tx, context: Context, key: AccountKey, account: AccountSeed) {
  const userId = pick(context.userIds, key);
  const createdAt = daysBefore(context.now, account.registeredDaysAgo);
  const verifiedAt = createdAt.add({ hours: 12 });

  await tx.insert(users).values({
    id: userId,
    email: account.email,
    emailVerifiedAt: account.isEmailVerified ? createdAt.add({ minutes: 5 }) : null,
    createdAt,
  });
  await tx.insert(profiles).values({
    userId,
    type: account.type,
    cityId: account.city ? pick(context.cityIds, account.city) : null,
    defaultViewMode: account.defaultRole,
    description: account.description,
    phone: account.phone,
    telegram: account.telegram,
    website: account.website,
    createdAt,
  });

  if (account.type === "human") {
    await tx
      .insert(humanProfiles)
      .values({ userId, firstName: account.firstName, lastName: account.lastName, createdAt });
  } else {
    await tx.insert(legalEntityProfiles).values({
      userId,
      name: account.name,
      verifiedAt: account.isVerified ? verifiedAt : null,
      createdAt,
    });
  }

  if (account.customer) {
    await tx.insert(customerProfiles).values({
      userId,
      verifiedAt: account.customer.isVerified ? verifiedAt : null,
      createdAt,
    });
  }
  if (account.executor) {
    await createExecutor(tx, context, { key, userId, createdAt, executor: account.executor });
  }
}

async function createExecutor(
  tx: Tx,
  context: Context,
  {
    key,
    userId,
    createdAt,
    executor,
  }: {
    key: AccountKey;
    userId: string;
    createdAt: Temporal.Instant;
    executor: NonNullable<AccountSeed["executor"]>;
  },
) {
  await tx.insert(executorProfiles).values({
    userId,
    rate: executor.rate,
    specializationId: executor.specialization
      ? pick(context.specializationIds, executor.specialization)
      : null,
    skills: executor.skills,
    verifiedAt: executor.isVerified ? createdAt.add({ hours: 12 }) : null,
    createdAt,
  });

  if (executor.categories.length > 0) {
    await tx.insert(executorProfilesToCategories).values(
      executor.categories.map((category) => ({
        executorUserId: userId,
        categoryId: pick(context.categoryIds, category),
      })),
    );
  }

  for (const work of executor.portfolio ?? []) {
    const id = randomUUID();
    const workCreatedAt = createdAt.add({ hours: 6 });
    context.workIds.set(getWorkKey(key, work.title), id);
    await tx.insert(portfolioWorks).values({
      id,
      userId,
      title: work.title,
      categoryId: pick(context.categoryIds, work.category),
      link: work.link,
      verifiedAt: work.isVerified ? workCreatedAt.add({ hours: 6 }) : null,
      markedAsFavoriteAt: work.isFavorite ? workCreatedAt : null,
      createdAt: workCreatedAt,
    });
  }

  if (executor.cardLast4) {
    const id = randomUUID();
    context.payoutMethodIds.set(key, id);
    await tx.insert(payoutMethods).values({
      id,
      userId,
      provider: "fake",
      providerToken: `card_${randomUUID()}_${executor.cardLast4}`,
      cardLast4: executor.cardLast4,
      createdAt,
    });
  }
}

async function createJobPost(tx: Tx, context: Context, jobPost: JobPostSeed) {
  const id = randomUUID();
  const authorId = pick(context.userIds, jobPost.author);
  const createdAt = daysBefore(context.now, jobPost.createdDaysAgo);
  const finishedAt =
    jobPost.finishedDaysAgo === undefined
      ? undefined
      : daysBefore(context.now, jobPost.finishedDaysAgo);

  await tx.insert(jobPosts).values({
    id,
    authorId,
    title: jobPost.title,
    description: jobPost.description,
    categoryId: pick(context.categoryIds, jobPost.category),
    tasks: jobPost.tasks,
    skills: jobPost.skills,
    status: jobPost.status,
    viewsCount: jobPost.viewsCount,
    price: jobPost.price,
    paymentType: jobPost.paymentType,
    deadline: getToday().add({ days: jobPost.deadlineInDays }),
    publishedAt: jobPost.status === "draft" ? null : createdAt,
    completedAt: jobPost.status === "completed" ? finishedAt : null,
    createdAt,
  });

  if (jobPost.savedBy) {
    await tx.insert(savedJobPosts).values(
      jobPost.savedBy.map((account) => ({
        userId: pick(context.userIds, account),
        jobPostId: id,
        createdAt: createdAt.add({ hours: 1 }),
      })),
    );
  }

  for (const account of jobPost.recommendedTo ?? []) {
    await notify(tx, context, {
      userId: pick(context.userIds, account),
      type: "recommended_job_post",
      title: "Нове замовлення для вас",
      message: `«${jobPost.title}» · ${jobPost.price} ₴`,
      jobPostId: id,
      createdAt,
    });
  }

  for (const proposal of jobPost.proposals) {
    await createProposal(tx, context, { jobPost, jobPostId: id, authorId, createdAt, proposal });
  }

  const accepted = jobPost.proposals.find((proposal) => proposal.isAccepted);
  if (!accepted) {
    return;
  }

  const executorId = pick(context.userIds, accepted.executor);
  const acceptedAt = createdAt.add({ hours: accepted.hoursAfterPublication + HOURS_TO_ACCEPT });

  await createInvoice(tx, context, {
    jobPost,
    jobPostId: id,
    authorId,
    executorId,
    accepted,
    acceptedAt,
    finishedAt,
  });
  await notifyStatus(tx, context, { jobPost, jobPostId: id, authorId, executorId, finishedAt });

  if (jobPost.review && finishedAt) {
    const reviewId = randomUUID();
    const reviewedAt = finishedAt.add({ hours: 3 });
    await tx.insert(reviews).values({
      id: reviewId,
      jobPostId: id,
      authorId,
      executorId,
      ...jobPost.review,
      createdAt: reviewedAt,
    });
    await notify(tx, context, {
      userId: executorId,
      type: "new_review",
      title: "Новий відгук",
      message: `Замовник залишив відгук за замовленням «${jobPost.title}»`,
      reviewId,
      createdAt: reviewedAt,
    });
  }
}

async function createProposal(
  tx: Tx,
  context: Context,
  {
    jobPost,
    jobPostId,
    authorId,
    createdAt: publishedAt,
    proposal,
  }: {
    jobPost: JobPostSeed;
    jobPostId: string;
    authorId: string;
    createdAt: Temporal.Instant;
    proposal: ProposalSeed;
  },
) {
  const id = randomUUID();
  const executorId = pick(context.userIds, proposal.executor);
  const createdAt = publishedAt.add({ hours: proposal.hoursAfterPublication });
  const acceptedAt = proposal.isAccepted ? createdAt.add({ hours: HOURS_TO_ACCEPT }) : null;

  await tx.insert(proposals).values({
    id,
    userId: executorId,
    jobPostId,
    price: proposal.price,
    executionDays: proposal.executionDays,
    message: proposal.message,
    markedAsFavoriteAt: proposal.isFavorite ? createdAt.add({ hours: 1 }) : null,
    acceptedAt,
    createdAt,
  });

  if (proposal.pinnedWorks) {
    await tx.insert(proposalPinnedWorks).values(
      proposal.pinnedWorks.map((title) => ({
        proposalId: id,
        portfolioWorkId: pick(context.workIds, getWorkKey(proposal.executor, title)),
      })),
    );
  }

  await notify(tx, context, {
    userId: authorId,
    type: "new_proposal",
    title: "Нова пропозиція",
    message: `Отримано пропозицію до замовлення «${jobPost.title}»`,
    proposalId: id,
    jobPostId,
    createdAt,
  });
  if (acceptedAt) {
    await notify(tx, context, {
      userId: executorId,
      type: "chosen_as_executor",
      title: "Вас обрано виконавцем",
      message: `Замовник обрав вас виконавцем замовлення «${jobPost.title}»`,
      proposalId: id,
      jobPostId,
      createdAt: acceptedAt,
    });
  }
  if (proposal.chat) {
    await createChat(tx, context, {
      jobPostId,
      authorId,
      executorId,
      startedAt: createdAt.add({ hours: 1 }),
      chat: proposal.chat,
    });
  }
}

async function createChat(
  tx: Tx,
  context: Context,
  {
    jobPostId,
    authorId,
    executorId,
    startedAt,
    chat,
  }: {
    jobPostId: string;
    authorId: string;
    executorId: string;
    startedAt: Temporal.Instant;
    chat: NonNullable<ProposalSeed["chat"]>;
  },
) {
  const chatId = randomUUID();
  const rows = chat.messages.map((message, index) => ({
    chatId,
    authorId: message.from === "customer" ? authorId : executorId,
    textMessage: message.text,
    createdAt: startedAt.add({ minutes: index * 20 }),
  }));
  const lastMessage = rows.at(-1)!;
  const recipientId = lastMessage.authorId === authorId ? executorId : authorId;

  await tx.insert(chats).values({ id: chatId, jobPostId, executorId, createdAt: startedAt });
  await tx.insert(chatParticipants).values(
    [authorId, executorId].map((userId) => ({
      chatId,
      userId,
      lastReadAt:
        chat.isLastMessageUnread && userId === recipientId
          ? lastMessage.createdAt.subtract({ minutes: 10 })
          : lastMessage.createdAt,
    })),
  );
  await tx.insert(messages).values(rows);

  if (chat.isLastMessageUnread) {
    await notify(tx, context, {
      userId: recipientId,
      type: "new_message",
      title: "Нове повідомлення",
      message: lastMessage.textMessage,
      chatId,
      createdAt: lastMessage.createdAt,
      readAt: null,
    });
  }
}

async function createInvoice(
  tx: Tx,
  context: Context,
  {
    jobPost,
    jobPostId,
    authorId,
    executorId,
    accepted,
    acceptedAt,
    finishedAt,
  }: {
    jobPost: JobPostSeed;
    jobPostId: string;
    authorId: string;
    executorId: string;
    accepted: ProposalSeed;
    acceptedAt: Temporal.Instant;
    finishedAt?: Temporal.Instant;
  },
) {
  const status = jobPost.invoiceStatus;
  if (!status) {
    return;
  }

  const invoiceId = randomUUID();
  const amount = accepted.price;
  const platformFee = Math.floor(amount * PLATFORM_FEE_RATE);
  const isPaid = status !== "pending";
  const attemptedAt = acceptedAt.add({ hours: HOURS_TO_PAY });

  await tx.insert(invoices).values({
    id: invoiceId,
    jobPostId,
    payerId: authorId,
    payeeId: executorId,
    amount,
    platformFee,
    currency: "UAH",
    status,
    dueAt: acceptedAt.add({ hours: 7 * 24 }),
    paidAt: isPaid ? attemptedAt : null,
    releasedAt: status === "released" ? finishedAt : null,
    createdAt: acceptedAt,
  });
  await notify(tx, context, {
    userId: authorId,
    type: "invoice_issued",
    title: "Виставлено рахунок",
    message: `Оплатіть ${amount} ₴ за замовлення «${jobPost.title}»`,
    invoiceId,
    jobPostId,
    createdAt: acceptedAt,
  });

  const paymentAttemptId = randomUUID();
  await tx.insert(paymentAttempts).values({
    id: paymentAttemptId,
    invoiceId,
    provider: "fake",
    providerPaymentId: randomUUID(),
    amount,
    currency: "UAH",
    status: isPaid ? "succeeded" : "failed",
    failureReason: isPaid ? null : "card_declined",
    completedAt: attemptedAt,
    createdAt: attemptedAt.subtract({ minutes: 5 }),
  });
  if (isPaid) {
    await notify(tx, context, {
      userId: executorId,
      type: "invoice_paid",
      title: "Рахунок оплачено",
      message: `Замовник оплатив замовлення «${jobPost.title}»`,
      invoiceId,
      jobPostId,
      createdAt: attemptedAt,
    });
  }

  if (jobPost.payoutStatus && finishedAt) {
    const isSucceeded = jobPost.payoutStatus === "succeeded";
    const payoutAmount = amount - platformFee;
    const completedAt = finishedAt.add({ minutes: 5 });
    await tx.insert(payouts).values({
      invoiceId,
      payoutMethodId: pick(context.payoutMethodIds, accepted.executor),
      provider: "fake",
      providerPayoutId: randomUUID(),
      amount: payoutAmount,
      currency: "UAH",
      status: jobPost.payoutStatus,
      failureReason: isSucceeded ? null : "card_blocked",
      completedAt,
      createdAt: finishedAt,
    });
    await notify(tx, context, {
      userId: executorId,
      type: isSucceeded ? "payout_completed" : "payout_failed",
      title: isSucceeded ? "Виплату зараховано" : "Не вдалося здійснити виплату",
      message: `${payoutAmount} ₴ за замовлення «${jobPost.title}»`,
      invoiceId,
      jobPostId,
      createdAt: completedAt,
    });
  }
}

async function notifyStatus(
  tx: Tx,
  context: Context,
  {
    jobPost,
    jobPostId,
    authorId,
    executorId,
    finishedAt,
  }: {
    jobPost: JobPostSeed;
    jobPostId: string;
    authorId: string;
    executorId: string;
    finishedAt?: Temporal.Instant;
  },
) {
  if (jobPost.status === "in_progress" && jobPost.deadlineInDays === 2) {
    await notify(tx, context, {
      userId: executorId,
      type: "deadline_soon",
      title: "До дедлайну залишилось 2 дні",
      message: `Незабаром потрібно здати замовлення «${jobPost.title}»`,
      jobPostId,
      createdAt: context.now,
    });
  }
  if (!finishedAt) {
    return;
  }

  const base = { type: "job_post_status_changed" as const, jobPostId, createdAt: finishedAt };
  switch (jobPost.status) {
    case "in_review":
      await notify(tx, context, {
        ...base,
        userId: authorId,
        title: "Роботу здано на перевірку",
        message: `Виконавець здав роботу за замовленням «${jobPost.title}»`,
      });
      break;
    case "completed":
      await notify(tx, context, {
        ...base,
        userId: executorId,
        title: "Замовлення завершено",
        message: `Замовник підтвердив виконання замовлення «${jobPost.title}»`,
      });
      break;
  }
}

async function notify(tx: Tx, context: Context, notification: Notification) {
  const isOld =
    Temporal.Instant.compare(
      notification.createdAt,
      context.now.subtract({ hours: READ_NOTIFICATIONS_AFTER_HOURS }),
    ) < 0;
  await tx.insert(notifications).values({
    readAt: isOld ? notification.createdAt.add({ hours: 1 }) : null,
    ...notification,
  });
}

if (import.meta.main) {
  if (process.env.NODE_ENV === NodeEnv.Production) {
    throw new Error("Dev seeds must not be run in production");
  }
  const db = drizzle(process.env.DATABASE_URL!);
  try {
    const result = await seedDev(db);
    console.log(result ? "Seeded dev data:" : "Dev data is already seeded", result ?? "");
  } finally {
    await db.$client.end();
  }
}
