# AmigoLector
APP tipo red social para lectores, se podrá agregar nuevo amigo, eliminar. Recomendación de libros entre amigos y crear salas para lectura y hablar sobre los libros, esa invitación será via linea interna en la app

## Cómo levantar el proyecto

Necesitas abrir **dos terminales** (una para el backend y otra para el frontend).

### 1. Backend (`serve`)

1. Entra en la carpeta del servidor e instala dependencias:
   ```bash
   cd serve
   npm install
   ```
2. Configura las variables de entorno copiando `serve/.env.example` a `serve/.env` y completando tus credenciales (SMTP y Google OAuth).
3. Inicializa la base de datos SQLite con Prisma (la primera vez):
   ```bash
   npx prisma generate
   npx prisma db push
   ```
4. Arranca el servidor en modo desarrollo (puerto `4000`):
   ```bash
   npm run dev
   ```
   *(Para producción: `npm run build` y luego `npm start`).*

### 2. Frontend (`client`)

En otra terminal, entra en la carpeta del cliente e instala dependencias:
```bash
cd client
npm install
```

- **Ejecutar en navegador web:**
  ```bash
  npm run web
  ```
- **Ejecutar con Expo (QR / emulador):**
  ```bash
  npm start
  ```
  *(También disponibles `npm run android` y `npm run ios`).*

### Verificación de tipos
- Backend (`serve`): `npm run typecheck`
- Frontend (`client`): `npx tsc --noEmit`

### Despliegue a producción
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
