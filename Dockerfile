FROM node:22.22.2-bookworm-slim@sha256:9f6d5975c7dca860947d3915877f85607946403fc55349f39b4bc3688448bb6e

WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 BOLRASEED_DATA_FILE=/data/workspaces.json

RUN mkdir /data && chown node:node /data
COPY --chown=node:node package.json server.mjs engine.mjs parser.mjs store.mjs ./
COPY --chown=node:node public/ ./public/

USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=3s CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"]
CMD ["node", "server.mjs"]
