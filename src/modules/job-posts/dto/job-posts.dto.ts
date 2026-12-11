import { Dto } from "../../../shared/index.js";
import { createJobPostRequestBodySchema } from "./create-job-post/create-job-post.request.dto.js";
import { feedRequestQuerySchema } from "./feed/feed.request.dto.js";
import { feedResponseBodySchema } from "./feed/feed.response.dto.js";
import { jobPostResponseBodySchema } from "./job-post/job-post.response.dto.js";
import { myJobPostsRequestQuerySchema } from "./my-job-posts/my-job-posts.request.dto.js";
import { myJobPostsResponseBodySchema } from "./my-job-posts/my-job-posts.response.dto.js";
import { submitJobPostRequestBodySchema } from "./submit-job-post/submit-job-post.request.dto.js";
import { updateJobPostRequestBodySchema } from "./update-job-post/update-job-post.request.dto.js";

export const JOB_POSTS_DTO = {
  feed: {
    request: {
      query: feedRequestQuerySchema,
    },
    response: {
      body: feedResponseBodySchema,
    },
  },
  my: {
    request: {
      query: myJobPostsRequestQuerySchema,
    },
    response: {
      body: myJobPostsResponseBodySchema,
    },
  },
  details: {
    response: {
      body: jobPostResponseBodySchema,
    },
  },
  create: {
    request: {
      body: createJobPostRequestBodySchema,
    },
    response: {
      body: jobPostResponseBodySchema,
    },
  },
  update: {
    request: {
      body: updateJobPostRequestBodySchema,
    },
    response: {
      body: jobPostResponseBodySchema,
    },
  },
  submit: {
    request: {
      body: submitJobPostRequestBodySchema,
    },
    response: {
      body: jobPostResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
