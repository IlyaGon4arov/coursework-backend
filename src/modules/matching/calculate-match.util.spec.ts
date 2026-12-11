import { calculateMatch, type MatchExecutor, type MatchJobPost } from "./calculate-match.util.js";

const weights = { skills: 0.4, category: 0.2, budget: 0.2, rating: 0.2 };

const jobPost: MatchJobPost = {
  categoryId: "design",
  skills: ["Figma", "Tilda"],
  paymentType: "fixed",
  price: 10_000,
};

const executor: MatchExecutor = {
  userId: "executor",
  skills: ["figma", "tilda"],
  categoryIds: ["design"],
  rate: 500,
  rating: 5,
  medianPrices: new Map(),
};

describe("calculateMatch", () => {
  it("should return 100 when every criterion is fully met", () => {
    expect(calculateMatch(jobPost, executor, weights)).toBe(100);
  });

  it("should count the share of matched skills", () => {
    expect(calculateMatch(jobPost, { ...executor, skills: ["Figma"] }, weights)).toBe(80);
  });

  it("should give no category points when the category is absent in the profile", () => {
    expect(calculateMatch(jobPost, { ...executor, categoryIds: [] }, weights)).toBe(80);
  });

  it("should use 0.6 as the rating score when there are no reviews", () => {
    expect(calculateMatch(jobPost, { ...executor, rating: null }, weights)).toBe(92);
  });

  it("should compare a fixed budget with the median price in the category", () => {
    const medianPrices = new Map([["design", 20_000]]);
    expect(calculateMatch(jobPost, { ...executor, medianPrices }, weights)).toBe(90);
  });

  it("should compare an hourly budget with the executor rate", () => {
    const hourly: MatchJobPost = { ...jobPost, paymentType: "per_hour", price: 250 };
    expect(calculateMatch(hourly, executor, weights)).toBe(90);
  });
});
