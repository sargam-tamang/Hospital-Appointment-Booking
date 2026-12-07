FROM node:22-alpine

WORKDIR /app

COPY backend/package*.json ./
RUN npm i
COPY backend/ ./
COPY RAG /RAG

EXPOSE 3000

CMD ["npm", "start"]
