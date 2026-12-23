# Render runs one web service. Local Compose uses the per-service Dockerfiles.
FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM golang:1.27-alpine AS api
WORKDIR /src
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/*.go ./
RUN CGO_ENABLED=0 go build -tags=nomsgpack -trimpath -ldflags="-s -w" -o /meetly .

FROM nginx:stable-alpine
COPY --from=ui /ui/dist/ /usr/share/nginx/html/
COPY --from=api /meetly /usr/local/bin/meetly
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
# Leave health probes out of the public API quota.
RUN sed -i -e 's/listen 80;/listen 10000;/' \
    -e 's/backend:8080/127.0.0.1:8080/' \
    -e '/^    location \/api\//i\    location = /api/health { proxy_pass http://127.0.0.1:8080; }' \
    /etc/nginx/conf.d/default.conf && nginx -t
EXPOSE 10000
ENTRYPOINT ["/bin/sh", "-ec"]
CMD ["(unset DEEPSEEK_API_KEY; nginx) && exec su -s /bin/sh nginx -c 'HOST=127.0.0.1 PORT=8080 exec meetly'"]
