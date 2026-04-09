# Dockerfile
FROM node:24-bookworm-slim
WORKDIR /app

# Installation des dépendances nécessaires pour les packages natifs (bcrypt, etc.)
RUN apt-get update && \
    apt-get install -y python3 make g++ && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Nettoyage complet et reset config npm
RUN npm config delete proxy \
    && npm config delete https-proxy \
    && npm config delete http-proxy \
    && npm config set registry https://registry.npmjs.org/ \
    && npm config set fetch-retries 10 \
    && npm config set fetch-retry-mintimeout 10000 \
    && npm config set fetch-retry-maxtimeout 120000 \
    && npm config set fetch-timeout 600000 \
    && npm cache clean --force

# Copie des fichiers de dépendances et prisma
COPY package.json ./
COPY tsconfig.json ./
COPY prisma ./prisma/

# Suppression du package-lock.json s'il existe + install propre
RUN rm -f package-lock.json \
    && npm install

RUN npx prisma generate --schema=./prisma/schema.prisma

# Copie du code source
COPY . .

# Exposition du port
EXPOSE 3000

# Variables d'environnement
ENV NODE_ENV=development
ENV PORT=3000

# Commande pour exécuter l'application TypeScript directement
# Make sure ts-node is installed in your devDependencies
# CMD ["npx", "ts-node", "src/index.ts"]
CMD ["./start.sh"]