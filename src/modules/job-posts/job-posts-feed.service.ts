import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { getOffset, type Pagination } from "../../shared/index.js";
import { MatchingService } from "../matching/index.js";
import { JobPostsFeedRepository, type FeedFilters } from "./job-posts-feed.repository.js";

type FeedTab = "all" | "recommended" | "saved";
type FeedSort = "match" | "newest" | "price_desc" | "price_asc" | "deadline";

interface Candidate {
  match: number | null;
  price: number;
  deadline: Temporal.PlainDate;
  publishedAt: Temporal.Instant | null;
}

const byNewest = (a: Candidate, b: Candidate) =>
  (b.publishedAt?.epochMilliseconds ?? 0) - (a.publishedAt?.epochMilliseconds ?? 0);

const COMPARATORS: Record<FeedSort, (a: Candidate, b: Candidate) => number> = {
  match: (a, b) => (b.match ?? 0) - (a.match ?? 0) || byNewest(a, b),
  newest: byNewest,
  price_desc: (a, b) => b.price - a.price,
  price_asc: (a, b) => a.price - b.price,
  deadline: (a, b) => Temporal.PlainDate.compare(a.deadline, b.deadline),
};

@Injectable()
export class JobPostsFeedService {
  constructor(
    private readonly jobPostsFeedRepository: JobPostsFeedRepository,
    private readonly matchingService: MatchingService,
  ) {}

  async getFeed({
    userId,
    tab,
    sort,
    page,
    limit,
    ...filters
  }: FeedFilters & Pagination & { userId?: string; tab: FeedTab; sort: FeedSort }) {
    if (tab !== "all" && !userId) {
      throw new UnauthorizedException("Log in to see recommended and saved job posts");
    }
    const executor = userId ? await this.matchingService.findExecutor(userId) : undefined;
    if (tab === "recommended" && !executor) {
      throw new ConflictException("Fill in the executor profile to get recommendations");
    }

    const jobPosts = await this.jobPostsFeedRepository.findCandidates({
      userId,
      savedOnly: tab === "saved",
      ...filters,
    });
    const candidates = jobPosts
      .map((jobPost) => ({
        ...jobPost,
        match: executor ? this.matchingService.calculate(jobPost, executor) : null,
      }))
      .filter(({ match }) => tab !== "recommended" || this.matchingService.isShownInFeed(match!))
      .sort(COMPARATORS[sort]);

    const offset = getOffset({ page, limit });
    return {
      items: await this.getCards(candidates.slice(offset, offset + limit)),
      total: candidates.length,
    };
  }

  private async getCards(candidates: { id: string; match: number | null }[]) {
    if (candidates.length === 0) {
      return [];
    }
    const cards = await this.jobPostsFeedRepository.findCards(candidates.map(({ id }) => id));
    return candidates.flatMap(({ id, match }) =>
      cards.filter((card) => card.id === id).map((card) => ({ ...card, match })),
    );
  }
}
