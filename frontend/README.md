# frontend

Workbench que consume el pipeline completo: se autentica contra el gateway Go,
envía una matriz y muestra Q, R y las estadísticas.

## Stack
- Vite · React 18 · fetch nativo (sin cliente HTTP extra)

## Correr en local
```bash
npm install
npm run dev        # abre en http://localhost:5173
```
> Requiere que el gateway Go esté arriba en `:8080` (local o docker-compose).
> La API Go ya tiene CORS habilitado, así que el navegador puede llamarla.

Config opcional: copia `.env.example` a `.env` y ajusta `VITE_API_URL` si el
gateway corre en otra URL.

## Qué hace
1. **Conectar** → obtiene un JWT de `/api/v1/auth/login` (demo/demo prellenado).
2. **Editar la matriz** → grilla con +/− filas y columnas, y ejemplos rápidos
   (incluida una matriz ancha para ver el `422`).
3. **Factorizar** → llama a `/api/v1/qr` con el token; muestra Q y R (diagonal
   principal resaltada) y las 5 estadísticas.

## Notas de diseño
- Datos numéricos en tipografía monoespaciada (JetBrains Mono); UI en Space Grotesk / Inter.
- Q en azul, R en teal, para distinguir las dos matrices de un vistazo.
- La diagonal principal se resalta porque es justo la propiedad que evalúa el backend
  ("¿es diagonal?"): el diseño refleja el cálculo.
