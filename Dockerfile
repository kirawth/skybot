FROM node:22-slim AS build
WORKDIR /app
ENV CI=true
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
# Start over, because pnpm leaves development packages behind when it prunes.
RUN find . -name node_modules -prune -exec rm -rf {} + \
  && pnpm install --frozen-lockfile --prod --offline

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app .
RUN mkdir data && chown node:node data
USER node
VOLUME /app/data
CMD ["node", "apps/bot/dist/index.js"]
