FROM node:20-alpine

WORKDIR /app

# 의존성 파일만 먼저 복사 (레이어 캐시 활용)
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

RUN cd backend && npm install
RUN cd frontend && npm install

# 소스 복사
COPY backend ./backend
COPY frontend ./frontend

# 프론트엔드 빌드 → backend/public 으로 출력
RUN cd frontend && npm run build

# 백엔드 빌드
RUN cd backend && npm run build

# Prisma 클라이언트 생성
RUN cd backend && npx prisma generate

WORKDIR /app/backend

EXPOSE 3000

CMD npx prisma migrate deploy && node dist/index.js
