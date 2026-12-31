# Builds the website into one container. compose.yaml adds a database and https.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force && mkdir backups && chown node backups
COPY vercel.json ./
COPY server ./server
COPY src/data/siteData.json ./src/data/siteData.json
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "server/start.js"]
