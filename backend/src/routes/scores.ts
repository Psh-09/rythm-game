import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const scores = await prisma.score.findMany({
      orderBy: { playedAt: 'desc' },
      take: 20,
    });
    res.json(scores);
  } catch {
    res.status(500).json({ error: 'Failed to fetch scores' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const score = await prisma.score.create({ data: req.body });
    res.json(score);
  } catch {
    res.status(500).json({ error: 'Failed to save score' });
  }
});

export default router;
