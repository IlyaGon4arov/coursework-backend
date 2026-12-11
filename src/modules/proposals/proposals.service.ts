import { Transactional } from "@nestjs-cls/transactional";
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { getOffset, type Pagination } from "../../shared/index.js";
import { ExecutorsService } from "../executors/index.js";
import { JobPostsService } from "../job-posts/index.js";
import { MatchingService } from "../matching/index.js";
import { NotificationsService } from "../notifications/index.js";
import { PaymentsService } from "../payments/index.js";
import { PortfolioService } from "../portfolio/index.js";
import { ProposalsRepository, type ProposalData } from "./proposals.repository.js";

type ProposalsSort = "match" | "price_asc" | "price_desc" | "execution_days" | "rating";

interface Sortable {
  match: number;
  price: number;
  executionDays: number;
  executor: { rating: number | null };
}

const COMPARATORS: Record<ProposalsSort, (a: Sortable, b: Sortable) => number> = {
  match: (a, b) => b.match - a.match,
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  execution_days: (a, b) => a.executionDays - b.executionDays,
  rating: (a, b) => (b.executor.rating ?? 0) - (a.executor.rating ?? 0),
};

@Injectable()
export class ProposalsService {
  constructor(
    private readonly proposalsRepository: ProposalsRepository,
    private readonly jobPostsService: JobPostsService,
    private readonly executorsService: ExecutorsService,
    private readonly matchingService: MatchingService,
    private readonly portfolioService: PortfolioService,
    private readonly notificationsService: NotificationsService,
    private readonly paymentsService: PaymentsService,
  ) {}

  async create({
    userId,
    jobPostId,
    portfolioWorkIds,
    ...data
  }: ProposalData & { userId: string; jobPostId: string; portfolioWorkIds: string[] }) {
    const jobPost = await this.jobPostsService.getById(jobPostId);
    if (jobPost.authorId === userId) {
      throw new ForbiddenException("You cannot apply to your own job post");
    }
    if (jobPost.status !== "posted") {
      throw new ConflictException("Job post status must be posted");
    }
    if (!(await this.matchingService.findExecutor(userId))) {
      throw new ConflictException("Fill in the executor profile to apply to job posts");
    }
    const workIds = [...new Set(portfolioWorkIds)];
    await this.portfolioService.assertOwned({ ids: workIds, userId });

    const proposalId = await this.proposalsRepository.create({
      ...data,
      userId,
      jobPostId,
      portfolioWorkIds: workIds,
    });
    if (!proposalId) {
      throw new ConflictException("Proposal already exists");
    }
    await this.notificationsService.notify({
      userId: jobPost.authorId,
      type: "new_proposal",
      title: "Нова заявка",
      message: `Отримано заявку на замовлення «${jobPost.title}»`,
      jobPostId,
      proposalId,
    });
    const { items } = await this.findMine({ userId, jobPostId, page: 1, limit: 1 });
    return items[0]!;
  }

  async findByJobPost({
    userId,
    jobPostId,
    sort,
    favoritesOnly,
    page,
    limit,
  }: Pagination & {
    userId: string;
    jobPostId: string;
    sort: ProposalsSort;
    favoritesOnly?: boolean;
  }) {
    const jobPost = await this.jobPostsService.getOwned({ id: jobPostId, userId });
    const proposals = await this.proposalsRepository.findByJobPost({ jobPostId, favoritesOnly });
    const userIds = proposals.map((proposal) => proposal.userId);
    const executors = await this.executorsService.findByIds(userIds);
    const matchExecutors = await this.matchingService.findExecutors(userIds);

    const items = proposals
      .flatMap(({ userId: executorId, markedAsFavoriteAt, ...proposal }) => {
        const executor = executors.get(executorId);
        const matchExecutor = matchExecutors.get(executorId);
        return executor && matchExecutor
          ? {
              ...proposal,
              isFavorite: markedAsFavoriteAt !== null,
              match: this.matchingService.calculate(jobPost, matchExecutor),
              executor,
            }
          : [];
      })
      .sort(COMPARATORS[sort]);

    const offset = getOffset({ page, limit });
    return {
      items: await this.withPinnedWorks(items.slice(offset, offset + limit)),
      total: items.length,
    };
  }

  async findMine(input: Pagination & { userId: string; jobPostId?: string }) {
    return await this.proposalsRepository.findByUser(input);
  }

  async exists(input: { userId: string; jobPostId: string }) {
    return await this.proposalsRepository.exists(input);
  }

  async accept({ id, userId }: { id: string; userId: string }) {
    const { proposal, jobPost } = await this.getManaged({ id, userId });
    const isInvoiceIssued = await this.chooseExecutor({ id, jobPostId: jobPost.id });
    await this.notificationsService.notify({
      userId: proposal.userId,
      type: "chosen_as_executor",
      title: "Вас обрано виконавцем",
      message: `Замовник обрав вас виконавцем замовлення «${jobPost.title}»`,
      jobPostId: jobPost.id,
      proposalId: id,
    });
    if (isInvoiceIssued) {
      await this.paymentsService.notifyIssued(jobPost.id);
    }
  }

  async setFavorite({
    id,
    userId,
    isFavorite,
  }: {
    id: string;
    userId: string;
    isFavorite: boolean;
  }) {
    await this.getManaged({ id, userId });
    await this.proposalsRepository.setFavorite({ id, isFavorite });
  }

  @Transactional()
  private async chooseExecutor({ id, jobPostId }: { id: string; jobPostId: string }) {
    await this.jobPostsService.start(jobPostId);
    await this.proposalsRepository.accept(id);
    return await this.paymentsService.issueForAccepted(jobPostId);
  }

  private async getManaged({ id, userId }: { id: string; userId: string }) {
    const proposal = await this.proposalsRepository.findById(id);
    if (!proposal) {
      throw new NotFoundException("Proposal is not found");
    }
    const jobPost = await this.jobPostsService.getOwned({ id: proposal.jobPostId, userId });
    return { proposal, jobPost };
  }

  private async withPinnedWorks<T extends { id: string }>(items: T[]) {
    const pinned =
      items.length > 0
        ? await this.proposalsRepository.findPinnedWorks(items.map(({ id }) => id))
        : [];
    return items.map((item) => ({
      ...item,
      pinnedWorks: pinned
        .filter(({ proposalId }) => proposalId === item.id)
        .map(({ work, category }) => ({ ...work, category })),
    }));
  }
}
