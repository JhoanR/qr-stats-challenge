# node-stats-api

Servicio de estadísticas. Recibe las matrices Q y R (de la API Go), calcula las
operaciones y las devuelve. Es un servicio interno, protegido con el mismo JWT.

## Stack
- Node.js 24 LTS · Express 5 · jsonwebtoken · test runner nativo (`node --test`)

## Estructura
```
node-stats-api/
├── package.json
├── .env.example
└── src/
    ├── index.js              # bootstrap Express, health, error handler
    ├── config.js             # config desde env
    ├── errors.js             # BadRequestError (statusCode)
    ├── middleware/auth.js    # verificación JWT HS256
    ├── stats/stats.js        # core puro: 5 operaciones (+ isDiagonal)
    ├── stats/validate.js     # validación de entrada
    └── routes/stats.js       # POST /api/v1/stats
└── test/stats.test.js        # tests del core
```

## Correr en local
```bash
npm install
npm test          # tests del core de estadísticas
npm start         # levanta en :3000
```

## Endpoints

### `GET /health`
```json
{ "status": "ok", "service": "node-stats-api" }
```

### `POST /api/v1/stats` (requiere Bearer token)
Request:
```json
{ "matrices": { "Q": [[1,0],[0,1]], "R": [[9,2],[0,5]] } }
```
Response:
```json
{
  "max": 9, "min": 0, "average": 2.125, "sum": 17,
  "diagonal": { "Q": true, "R": false, "any": true }
}
```

## Notas de diseño
- `max/min/average/sum` son **globales** sobre todos los valores de Q y R combinados.
- `diagonal` es **por matriz** más un flag `any`.
- El chequeo diagonal usa un **epsilon** (`DIAGONAL_EPSILON`, default `1e-9`) porque
  QR produce flotantes; comparar contra cero exacto sería incorrecto.
- El core (`stats/stats.js`) no depende de Express: es una función pura, testeable en aislamiento.
