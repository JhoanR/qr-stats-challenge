# go-qr-api

Gateway + core matemático. Valida la matriz, calcula su **factorización QR** con
gonum, llama a la API de estadísticas en Node y compone la respuesta.

## Stack
- Go 1.26 · Fiber v3 · gonum (`mat.QR`) · golang-jwt v5

## Estructura
```
go-qr-api/
├── main.go                     # bootstrap Fiber, middlewares, rutas
├── internal/
│   ├── config/                 # config desde env
│   ├── qr/                     # validación + factorización QR (+ tests)
│   ├── auth/                   # JWT HS256 + middleware
│   ├── statsclient/            # cliente HTTP hacia Node
│   └── handlers/               # handlers login + /qr
```

## Correr en local
```bash
go mod tidy          # resuelve versiones y genera go.sum
go test ./...        # corre los tests del core QR
go run .             # levanta en :8080
```
> La API Node debe estar arriba (o usar docker-compose). Sin ella,
> `/api/v1/qr` responde 502, que es el comportamiento esperado.

## Endpoints

### `GET /health`
```json
{ "status": "ok", "service": "go-qr-api" }
```

### `POST /api/v1/auth/login`
```bash
curl -s localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"demo"}'
```

### `POST /api/v1/qr` (requiere Bearer token)
```bash
TOKEN=$(curl -s localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"demo"}' | jq -r .token)

curl -s localhost:8080/api/v1/qr \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"matrix":[[12,-51,4],[6,167,-68],[-4,24,-41]]}'
```

Parámetro opcional `"mode": "full"` para la QR completa (default `reduced`).

## Códigos de error
| Código | Caso |
|--------|------|
| 400 | Matriz vacía, no rectangular o no numérica |
| 401 | JWT ausente o inválido |
| 422 | Matriz ancha (`m < n`): no soportada por gonum, se rechaza explícitamente |
| 502 | La API Node no respondió |
