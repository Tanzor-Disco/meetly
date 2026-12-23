FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Build before touching the shared volume. Publish the entry point last.
CMD ["sh", "-ec", "npm run build && cp -R dist/assets /static/ && cp dist/*.txt dist/*.svg /static/ && cp dist/index.html /static/.index && mv /static/.index /static/index.html"]
