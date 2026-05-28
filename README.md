# AI Rhythm Game

React + Express + SQLite + Gemini API 기반 풀스택 리듬 게임

## 구조

```
rhythm-game/
  backend/    Node.js + Express + Prisma (SQLite)
    public/   빌드된 프론트엔드 정적 파일 (빌드 시 자동 생성)
  frontend/   React + Vite + TypeScript + Tailwind CSS
```

## 로컬 개발

```bash
git clone <repo-url>
cd rhythm-game
npm run install:all        # 루트에서 전체 의존성 설치

# backend/.env 파일 생성
cp backend/.env.example backend/.env
# .env에 GEMINI_API_KEY 입력

cd backend && npx prisma migrate dev --name init
cd ..
npm run dev                # 루트에서 프론트 + 백엔드 동시 실행
```

- 프론트엔드: http://localhost:3000
- 백엔드 API: http://localhost:3001

## Railway 배포 방법

1. [railway.app](https://railway.app) 가입 (GitHub 로그인)
2. **New Project → Deploy from GitHub repo** → 이 저장소 선택
3. **Settings → Environment Variables** 에서 아래 값 입력:

   | 키 | 값 |
   |----|-----|
   | `GEMINI_API_KEY` | 발급받은 Gemini API 키 |
   | `DATABASE_URL` | `file:/app/backend/prisma/prod.db` |
   | `PORT` | `3000` |

4. **Deploy** 클릭
5. 배포 완료 후 생성된 `.railway.app` URL로 접속

### 주의사항

- Railway 무료 플랜: 월 $5 크레딧 제공 (소규모 서비스 무료 운영 가능)
- SQLite 파일은 컨테이너 재시작 시 유지됨 (Railway 볼륨 기본 제공)
- `GEMINI_API_KEY`는 Railway 환경변수에만 입력, 코드에 절대 포함 금지

## API

| Method | Path | 설명 |
|--------|------|------|
| POST | /api/song/generate | Gemini로 곡 파라미터 생성 |
| GET  | /api/scores | 최근 20개 기록 조회 |
| POST | /api/scores | 기록 저장 |
| GET  | /api/settings | 설정 조회 |
| PUT  | /api/settings | 설정 저장 |

## 조작법

| 키 | 레인 |
|----|------|
| D  | 1번 (보라) |
| F  | 2번 (하늘) |
| J  | 3번 (노랑) |
| K  | 4번 (분홍) |
| Space / Esc | 일시정지 |

설정 화면에서 키 변경 가능.

## 기술 스택

- **Frontend**: React 18 + Vite + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **DB**: SQLite + Prisma ORM
- **AI**: Google Gemini 2.0 Flash API
- **Audio**: Web Audio API (외부 라이브러리 없음)
