# ---- build stage ----
FROM golang:1.26-alpine AS build
WORKDIR /app
COPY . .
# go mod tidy resuelve deps directas e indirectas y genera go.sum dentro del contenedor.
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -o /server .

# ---- run stage ----
FROM alpine:3.20
WORKDIR /app
COPY --from=build /server /app/server
EXPOSE 8080
# Alpine (busybox) ya trae wget; se usa para el healthcheck.
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -q -O- http://localhost:8080/health || exit 1
CMD ["/app/server"]
