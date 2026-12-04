# Etapa 1: build de produção com Node
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# o Cypress só é usado nos testes; não baixa o binário dele na imagem
ENV CYPRESS_INSTALL_BINARY=0
RUN npm ci
COPY . .
# endereço público da API, gravado no build (ex.: --build-arg VITE_API_URL=https://api.exemplo.com)
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Etapa 2: só os arquivos estáticos, servidos pelo nginx
FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
