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
# Comprobar tipos en el backend
npm.cmd run typecheck --prefix serve

# Compilar el backend
npm.cmd run build --prefix serve

# Usuario de prueba inicial (seed automático en SQLite)
# Correo: lector@amigolector.com | Contraseña: 123456
```
