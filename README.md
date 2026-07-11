# QR + Estadísticas

Dos APIs REST que trabajan en conjunto: una en **Go** recibe una matriz y devuelve
su **factorización QR**; otra en **Node** recibe ese resultado y calcula
estadísticas sobre él. Incluye frontend, autenticación JWT, Docker y tests.

## Demo

- **App:** _(completar con la URL tras el deploy)_
- **Login:** usuario `demo`, clave `demo`

> El hosting es de capa gratuita, así que la primera carga tras un rato inactivo
> puede tardar ~30-60s en despertar los servicios.

## Cómo correr

Con Docker:

```bash
docker compose up --build
```

Levanta ambas APIs; el gateway Go queda en `http://localhost:8080`.

En local, sin Docker (tres terminales):

```bash
cd node-stats-api && npm install && npm start     # :3000
cd go-qr-api      && go mod tidy && go run .       # :8080
cd frontend       && npm install && npm run dev    # :5173
```

## Arquitectura

```
Cliente ──▶ Go (QR) ──HTTP──▶ Node (estadísticas)
```

Go actúa de gateway: valida la entrada, calcula la QR con gonum y llama al
servicio Node para las estadísticas. El único servicio expuesto es Go; Node es
interno. Ambos comparten el secreto JWT, así que un mismo token sirve para todo
el flujo.

## APIs

`POST /api/v1/qr` (Go, requiere Bearer token):

```json
{ "matrix": [[12,-51,4],[6,167,-68],[-4,24,-41]] }
```

Devuelve `qr` (matrices Q y R) y `stats`. El token se obtiene en
`POST /api/v1/auth/login`.

`POST /api/v1/stats` (Node): recibe Q y R y devuelve máximo, mínimo, promedio,
suma y si alguna matriz es diagonal.

## Decisiones de diseño

**QR, no rotación.** El enunciado se contradice: la sección de arquitectura dice
"rotación" pero la de funcionalidad pide "factorización QR". Implementé QR, que es
lo que define el contrato, encaja con "matriz rectangular" y con que la operación
adicional hable de "las matrices" en plural (QR devuelve dos, una rotación una).

**Matrices anchas (m < n).** gonum exige filas ≥ columnas y entra en pánico con
matrices anchas, así que las valido y respondo `422` en vez de dejar que reviente.
El soporte completo iría por `lapack64`; lo dejé como extensión.

**Tests por propiedades.** La QR no es única en signo, así que los tests verifican
sus propiedades (Q·R reconstruye la matriz, columnas de Q ortonormales, R
triangular) en lugar de comparar contra valores fijos.

## Stack

Go 1.26 · Fiber v3 · gonum · Node 24 · Express 5 · Vite · React · Docker
