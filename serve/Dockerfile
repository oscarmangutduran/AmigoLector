FROM node:20-alpine

WORKDIR /app

# Instalar openssl para Prisma
RUN apk add --no-cache openssl

# Instalar dependencias
COPY package*.json ./
RUN npm install

# Copiar prisma y generar cliente
COPY prisma ./prisma/
RUN npx prisma generate

# Copiar resto del código fuente
COPY . .

# Compilar TypeScript
RUN npm run build

EXPOSE 4000

CMD ["npm", "start"]
