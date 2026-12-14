FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54
WORKDIR /app
RUN apk add --no-cache samba-client rclone && mkdir /downloads && chown node:node /downloads
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-fund
COPY tsconfig.json ./
COPY src ./src
COPY test ./test
COPY scripts/lib ./scripts/lib
COPY web ./web
RUN npm run build
USER node
EXPOSE 8080
CMD ["node","dist/server.js"]
