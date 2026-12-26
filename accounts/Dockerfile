FROM node:24-bookworm-slim
WORKDIR /service
COPY server.mjs care.mjs ./
RUN mkdir -p /data && chown node:node /data
ENV PORT=8790 SITE_ORIGIN=https://vetopedia.ir MEMBERS_DB=/data/accounts.sqlite
USER node
EXPOSE 8790
CMD ["node","server.mjs"]
