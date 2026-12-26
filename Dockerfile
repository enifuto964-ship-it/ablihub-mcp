FROM node:20-alpine
WORKDIR /app
COPY package.json index.js README.md LICENSE ./
ENTRYPOINT ["node", "index.js"]
