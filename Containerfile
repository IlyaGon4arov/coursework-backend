FROM node:26-slim

WORKDIR /app
RUN npm install -g pnpm@12

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm exec nest build && mkdir -p uploads && chown node:node uploads

USER node
EXPOSE 7000
CMD ["sh", "-c", "node_modules/.bin/drizzle-kit migrate && node_modules/.bin/tsx src/db/seeds/seed.ts && exec node dist/main.js"]
