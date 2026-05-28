import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import songRouter from './routes/song';
import scoresRouter from './routes/scores';
import settingsRouter from './routes/settings';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL]
  : ['http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error('Not allowed by CORS'));
  },
}));

app.use(express.json());

app.use('/api/song', songRouter);
app.use('/api/scores', scoresRouter);
app.use('/api/settings', settingsRouter);

app.use(express.static(path.join(__dirname, '../public')));

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
