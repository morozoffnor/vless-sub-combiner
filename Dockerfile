# Stage 1: build Next.js static export
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: build Go binary
FROM golang:1.24-alpine AS backend
WORKDIR /app/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -o /app/server .

# Stage 3: minimal runtime
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=backend /app/server ./server
COPY --from=frontend /app/frontend/out ./static

ENV PORT=8080
ENV STATIC_DIR=/app/static
EXPOSE 8080

CMD ["/app/server"]
