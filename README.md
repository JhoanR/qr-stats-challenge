# Reto técnico: Factorización QR y estadísticas

Solución desarrollada para el Coding Challenge de Interseguro.

El proyecto está compuesto por dos APIs REST independientes:

- Una API en Go con Fiber, encargada de validar la matriz, calcular la factorización QR y coordinar el flujo.
- Una API en Node.js con Express, encargada de calcular estadísticas sobre las matrices Q y R.

También incluye un frontend en React, autenticación JWT, pruebas automatizadas, Docker y despliegue en Render.

## Demo

- **Aplicación:** https://qr-frontend-490a.onrender.com
- **Usuario:** `demo`
- **Contraseña:** `demo`

### Consideración sobre Render Free

Las APIs Go y Node están desplegadas como servicios independientes.

Render puede suspender los servicios gratuitos después de un periodo sin actividad. Cuando la aplicación detecta que todavía no están disponibles:

1. Consulta el endpoint `/ready` de Go.
2. Envía una solicitud a `/health` de Node para activar el servicio.
3. Continúa verificando `/ready` hasta que Go confirme que ambas APIs están listas.

Durante ese proceso se muestra un aviso de preparación. La primera carga puede tardar más de un minuto. Una vez activos los servicios, la aplicación funciona con normalidad.

La llamada directa a `/health` solo se utiliza para gestionar el arranque en Render Free. El flujo funcional continúa siendo:

```text
Frontend → API Go → API Node
```

## Arquitectura

```text
React / Vite
      │
      │ HTTPS + JWT
      ▼
Go / Fiber
      │
      │ HTTP + JWT
      ▼
Node.js / Express
```

Go funciona como gateway: autentica, valida la matriz, calcula la factorización QR y envía Q y R a Node para obtener:

- Valor máximo.
- Valor mínimo.
- Promedio.
- Suma total.
- Validación de matriz diagonal.

## Ejecución local

### Requisitos

- Node.js 24 o superior.
- Go 1.26 o superior.
- npm.
- Docker, opcional.

Clonar el proyecto:

```bash
git clone https://github.com/JhoanR/qr-stats-challenge.git
cd qr-stats-challenge
```

Crear la configuración local del frontend:

```bash
cp frontend/.env.example frontend/.env.development.local
```

El archivo debe contener:

```env
VITE_API_URL=http://localhost:8080
VITE_NODE_URL=http://localhost:3000
```

Iniciar Node:

```bash
cd node-stats-api
npm ci
npm start
```

Iniciar Go en otra terminal:

```bash
cd go-qr-api
go mod download
go run .
```

Iniciar el frontend en una tercera terminal:

```bash
cd frontend
npm ci
npm run dev
```

Abrir:

```text
http://localhost:5173
```

## Ejecución con Docker

```bash
docker compose up --build
```

Docker Compose levanta las dos APIs. El gateway Go queda disponible en:

```text
http://localhost:8080
```

## Endpoints principales

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/health` | Comprueba que el servicio está activo. |
| `GET` | `/ready` | Comprueba que Go y Node están disponibles. |
| `POST` | `/api/v1/auth/login` | Genera el token JWT. |
| `POST` | `/api/v1/qr` | Calcula Q, R y las estadísticas. |
| `POST` | `/api/v1/stats` | Calcula estadísticas en Node. |

## Pruebas

API Go:

```bash
cd go-qr-api
go test ./...
```

API Node:

```bash
cd node-stats-api
npm test
```

Frontend:

```bash
cd frontend
npm run build
```

## Decisiones técnicas

### Factorización QR

El documento menciona “rotación” en una sección, pero la funcionalidad requerida solicita explícitamente factorización QR y el procesamiento de las matrices Q y R. Se priorizó el contrato funcional.

### Matrices anchas

Las matrices con más columnas que filas se rechazan con estado `422`, evitando que la librería matemática falle de manera no controlada.

### Pruebas matemáticas

La factorización QR puede variar en los signos de Q y R. Por ello, las pruebas verifican propiedades:

- `Q × R` reconstruye la matriz original.
- Las columnas de Q son ortonormales.
- R es triangular.

### Servicios independientes

Go y Node permanecen separados y se comunican mediante HTTP, respetando la arquitectura solicitada en el reto.

## Tecnologías

- Go 1.26, Fiber 3 y gonum.
- Node.js 24 y Express 5.
- React 18 y Vite 5.
- JWT.
- Docker y Docker Compose.
- Render Blueprint.

## Autor

**Jhoan Manuel Espinoza Fernández**

- GitHub: https://github.com/JhoanR