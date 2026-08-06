## AGENTS

📌 Contexto del Proyecto
Desarrollo de una aplicación móvil tipo red social para lectores. La plataforma permite conectar usuarios, recomendar libros, interactuar en salas de lectura en tiempo real y gestionar invitaciones internas.

Stack Tecnológico
Frontend: React Native (Expo / React Native CLI)

Backend: Node.js (Express / NestJS)

Autenticación: Registro tradicional (Email/Password), OAuth con Google y Goodreads API.

🛠️ Arquitectura & Funcionalidades Core
1. Autenticación & Usuarios
Registro e inicio de sesión tradicional (JWT).

Integración OAuth 2.0 con Google y Goodreads.

Perfil de usuario con gestión de lectura actual, favoritos y lista de amigos.

2. Gestión de Red Social
Sistema de amistar: enviar, aceptar, rechazar y eliminar solicitudes de amistad.

Sistema de recomendación directa de libros entre amigos.

Notificaciones e invitaciones internas dentro de la app (vía chat/línea interna).

3. Salas de Lectura (Reading Rooms)
Creación de salas asociadas a un libro específico.

Modos de sala: públicas o privadas (por invitación directa de amigos).

Chat y espacio de debate dentro de la sala para hablar de lecturas en curso.

💻 Convenciones de Código & Reglas para la IA
Frontend (React Native)
Utiliza componentes funcionales con React Hooks.

Mantén una arquitectura modular (/components, /screens, /services, /hooks, /navigation).

TypeScript obligatorio para tipar modelos de datos (User, Book, FriendRequest, ReadingRoom).

Manejo de estado global con Redux Toolkit, Zustand o React Query según el caso.

Backend (Node.js)
Estructura limpia (Controllers, Services, Routes/Modules, Models).

Validaciones estrictas en cada endpoint para payloads entrantes (zod o joi).

Control de errores centralizado y respuestas HTTP estandarizadas.

Seguridad en websockets/sockets (si se implementan en las salas de lectura) mediante validación de tokens JWT.

🎯 Instrucciones de Actuación para la IA
Escribe código modular y reutilizable: Mantén los componentes pequeños y responsivos.

Prioriza el tipado: Genera interfaces y tipos exhaustivos para evitar errores en tiempo de ejecución.

Optimización Móvil: Considera el rendimiento en React Native (listas optimizadas con FlashList o FlatList, manejo de imágenes).

Seguridad: Nunca expongas claves API ni información sensible en el frontend; gestiona los tokens de autenticación mediante almacenamiento seguro (Expo SecureStore / React Native Encrypted Storage).