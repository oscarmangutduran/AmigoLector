# Etapa 1: Build
FROM node:20-alpine AS build

WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm install

# Copiar el código
COPY . .

# Generar la build de web (Expo exporta por defecto a la carpeta dist)
RUN npx expo export -p web

# Etapa 2: Servidor Web Nginx
FROM nginx:alpine

# Copiar los archivos estáticos de la build de React Native Web a Nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Redirigir el tráfico para que funcione el enrutamiento de una SPA (Single Page Application)
RUN echo 'server { \
    listen 80; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
