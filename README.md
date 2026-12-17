# AmigoLector
APP tipo red social para lectores, se podrá agregar nuevo amigo, eliminar. Recomendación de libros entre amigos y crear salas para lectura y hablar sobre los libros, esa invitación será via linea interna en la app

## Estructura del proyecto

- `serve/` — Backend (Node.js, Express, TypeScript, Prisma + SQLite)
- `client/` — Frontend (React Native / Expo Web y móvil)

## Requisitos previos

- Node.js y npm instalados

> **Nota para Windows PowerShell:** Si PowerShell bloquea `npm` o `npx` por política de ejecución (`PSSecurityException`), utiliza `npm.cmd` y `npx.cmd` en lugar de `npm` y `npx`.

---

## Instalación inicial (solo la primera vez)

### 1. Backend (`serve`)

```powershell
cd serve
npm.cmd install
Copy-Item .env.example .env
npx.cmd prisma generate
npx.cmd prisma db push
```

*(Opcional)* Si vas a utilizar envío de correos o inicio de sesión con Google, rellena `SMTP_PASS`, `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `serve/.env`.

### 2. Frontend (`client`)

```powershell
cd client
npm.cmd ci
```

---

## Levantar ambos proyectos

Abre **dos terminales** desde la raíz del repositorio (`AmigoLector`):

### Terminal 1 — Backend (http://localhost:4000)

```powershell
cd serve
npm.cmd run dev
```

### Terminal 2 — Frontend (Expo)

- **Web (http://localhost:8081):**
  ```powershell
  cd client
  npm.cmd run web
  ```
- **Móvil (Expo Go / emulador):**
  ```powershell
  cd client
  npm.cmd start
  # o directamente:
  npm.cmd run android
  npm.cmd run ios
  ```

---

## Comandos útiles

```powershell
# Verificación de tipos
npm.cmd run typecheck --prefix serve
npx.cmd tsc --noEmit -p client/tsconfig.json

# Compilar el backend
npm.cmd run build --prefix serve

# Usuario de prueba inicial (seed automático en SQLite)
# Correo: lector@amigolector.com | Contraseña: 123456
```

---

## Levantar con Docker

Si tienes **Docker Desktop** instalado, puedes construir y levantar backend + frontend con un solo comando desde la raíz del repositorio:

```powershell
docker compose up --build
```

- **Frontend (Nginx + Expo Web):** `http://localhost:8081`
- **Backend (Express + Prisma SQLite):** `http://localhost:4000` (healthcheck en `/health`)
- **Persistencia:** `serve/data` se monta en el contenedor y la base de datos SQLite se guarda en el volumen Docker `sqlite_data`.

Otros comandos útiles de Docker:

```powershell
# Levantar en segundo plano
docker compose up -d --build

# Ver logs en tiempo real
docker compose logs -f

# Detener contenedores (mantiene los datos)
docker compose down

# Construir apuntando a una API distinta (producción)
$env:EXPO_PUBLIC_API_URL="https://api.tudominio.com"; docker compose up -d --build
```

---

## Despliegue a producción

1. En `client/.env`, define `EXPO_PUBLIC_API_URL=https://tu-backend.com` (puedes tomar `client/.env.example` como plantilla) y genera los estáticos web:
   ```bash
   cd client
   npm run build:web
   ```
2. En `serve/.env`, actualiza `GOOGLE_REDIRECT_URI=https://tu-backend.com/api/auth/google/callback` y `FRONTEND_ORIGIN=https://tu-frontend.com`, y añade esa URI de redirección en Google Cloud Console (pasando la app a **Producción** en Google Auth Platform si quieres acceso público).
3. Compila y arranca el backend con almacenamiento persistente (`serve/prisma/dev.db` y `serve/data/db.json`):
   ```bash
   cd serve
   npm run build
   npm start
   ```
