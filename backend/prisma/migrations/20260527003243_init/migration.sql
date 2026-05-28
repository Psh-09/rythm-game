-- CreateTable
CREATE TABLE "Score" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "songTitle" TEXT NOT NULL,
    "genre" TEXT NOT NULL,
    "vibe" TEXT NOT NULL,
    "bpm" INTEGER NOT NULL,
    "difficulty" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "accuracy" REAL NOT NULL,
    "maxCombo" INTEGER NOT NULL,
    "miss" INTEGER NOT NULL,
    "rank" TEXT NOT NULL,
    "playedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "keyLane0" TEXT NOT NULL DEFAULT 'd',
    "keyLane1" TEXT NOT NULL DEFAULT 'f',
    "keyLane2" TEXT NOT NULL DEFAULT 'j',
    "keyLane3" TEXT NOT NULL DEFAULT 'k',
    "masterVol" REAL NOT NULL DEFAULT 1.0,
    "drumVol" REAL NOT NULL DEFAULT 1.0,
    "bassVol" REAL NOT NULL DEFAULT 0.8,
    "melodyVol" REAL NOT NULL DEFAULT 0.8,
    "sfxVol" REAL NOT NULL DEFAULT 1.0,
    "noteSpeed" REAL NOT NULL DEFAULT 1.0
);
