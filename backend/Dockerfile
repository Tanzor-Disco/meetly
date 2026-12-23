FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -tags=nomsgpack -trimpath -ldflags="-s -w" -o /meetly .

FROM alpine:3.23
RUN apk add --no-cache ca-certificates
COPY --from=build /meetly /usr/local/bin/meetly
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["meetly"]
