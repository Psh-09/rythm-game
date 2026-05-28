import { Router, Request, Response } from 'express';

const router = Router();

const GENRE_HINTS: Record<string, string> = {
  'K-pop':   'major key, prog I-V-vi-IV or I-vi-IV-V, standard or trap drum, lead or pluck synth, melOct:5, upbeat catchy melody',
  'EDM':     'major key, prog I-vi-IV-V, standard drum, lead synth, melOct:5, energetic dense dens values',
  'Hip-hop': 'minor key, prog i-IV-i-V or i-VI-III-VII, trap drum, pad synth, bassOct:1, melOct:4, heavy bass low melody',
  'Jazz':    'minor key, prog i-VI-III-VII, halfTime drum, bell synth, melOct:4, sparse sophisticated melody',
  'Rock':    'minor key, prog I-IV-V-I or i-VI-III-VII, standard drum, pluck synth, melOct:4, driving energetic',
  'Lo-fi':   'major key, prog I-vi-IV-V, halfTime drum, pad synth, melOct:4, bassOct:2, mellow relaxed low dens',
};

interface LyricSection { section: string; text: string; }

interface SongParams {
  title: string;
  bpm: number;
  key: string;
  mode: string;
  prog: string;
  mel: number[];
  melOct: number;
  bassOct: number;
  drum: string;
  synth: string;
  dens: number[];
  lyrics?: LyricSection[];
}

interface GenerateBody {
  genre: string;
  vibe: string;
  bpm_min: number;
  bpm_max: number;
}

function getFallback(genre: string, bpmMin: number, bpmMax: number): SongParams {
  const bpm = Math.floor(Math.random() * (bpmMax - bpmMin + 1)) + bpmMin;
  const keys = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const genreDefaults: Record<string, Partial<SongParams>> = {
    'K-pop':   { mode: 'major', prog: 'I-V-vi-IV',    drum: 'standard', synth: 'lead'  },
    'EDM':     { mode: 'major', prog: 'I-vi-IV-V',    drum: 'standard', synth: 'lead'  },
    'Hip-hop': { mode: 'minor', prog: 'i-IV-i-V',     drum: 'trap',     synth: 'pad'   },
    'Jazz':    { mode: 'minor', prog: 'i-VI-III-VII', drum: 'halfTime', synth: 'bell'  },
    'Rock':    { mode: 'minor', prog: 'I-IV-V-I',     drum: 'standard', synth: 'pluck' },
    'Lo-fi':   { mode: 'major', prog: 'I-vi-IV-V',    drum: 'halfTime', synth: 'pad'   },
  };
  const def = genreDefaults[genre] || {};
  return {
    title: `${genre} Beat`,
    bpm,
    key: keys[Math.floor(Math.random() * keys.length)],
    mode: def.mode || 'major',
    prog: def.prog || 'I-vi-IV-V',
    mel: Array.from({ length: 8 }, () => Math.floor(Math.random() * 7)),
    melOct: Math.random() > 0.5 ? 4 : 5,
    bassOct: Math.random() > 0.5 ? 1 : 2,
    drum: def.drum || 'standard',
    synth: def.synth || 'lead',
    dens: [0.2, 0.5, 0.65, 0.85, 0.55, 0.9, 0.7, 0.98, 0.3],
    lyrics: [
      { section: 'Intro', text: '' },
      { section: 'Verse', text: '' },
      { section: 'Pre-Chorus', text: '' },
      { section: 'Chorus', text: '' },
      { section: 'Verse2', text: '' },
      { section: 'Chorus2', text: '' },
      { section: 'Bridge', text: '' },
      { section: 'Final Chorus', text: '' },
      { section: 'Outro', text: '' },
    ],
  };
}

router.post('/generate', async (req: Request<{}, {}, GenerateBody>, res: Response) => {
  const { genre, vibe, bpm_min, bpm_max } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === '여기에_키_입력') {
    return res.json(getFallback(genre, bpm_min, bpm_max));
  }

  const seed = Math.floor(Math.random() * 99999);
  const hint = GENRE_HINTS[genre] || '';

  const lyricsLang = genre === 'K-pop' ? 'Korean' : 'English';
  const prompt = `Generate unique creative music parameters and song lyrics for a Web Audio API rhythm game.
Genre: ${genre}, Vibe: ${vibe}, BPM range: ${bpm_min}–${bpm_max}
Random variation seed: ${seed}

Style guidance for ${genre}: ${hint}

Requirements:
- title: unique creative name (Korean or English, max 18 chars)
- bpm: integer strictly between ${bpm_min} and ${bpm_max}
- mel: 8 integers each 0-6, interesting melodic pattern
- dens: exactly 9 floats 0.1-1.0 (intro low ~0.2, verse ~0.5, chorus high ~0.85-0.95, outro low ~0.25)
- lyrics: 9 sections in ${lyricsLang} matching the genre/vibe. Use \\n for line breaks within text.
  Sections: Intro (empty ""), Verse (4 lines), Pre-Chorus (2 lines), Chorus (4 lines, catchy hook),
  Verse2 (4 lines), Chorus2 (4 lines), Bridge (2 lines), Final Chorus (4 lines, climactic), Outro (1 line)

Return ONLY valid JSON, no markdown, no code blocks:
{"title":"<name>","bpm":<int>,"key":"<C|D|E|F|G|A|B>","mode":"<major|minor>","prog":"<I-vi-IV-V|I-IV-V-I|i-VI-III-VII|i-IV-i-V|I-V-vi-IV>","mel":[<8 ints 0-6>],"melOct":<4|5>,"bassOct":<1|2>,"drum":"<standard|halfTime|trap|shuffle>","synth":"<lead|pluck|pad|bell>","dens":[<9 floats>],"lyrics":[{"section":"Intro","text":""},{"section":"Verse","text":"line1\\nline2\\nline3\\nline4"},{"section":"Pre-Chorus","text":"line1\\nline2"},{"section":"Chorus","text":"line1\\nline2\\nline3\\nline4"},{"section":"Verse2","text":"line1\\nline2\\nline3\\nline4"},{"section":"Chorus2","text":"line1\\nline2\\nline3\\nline4"},{"section":"Bridge","text":"line1\\nline2"},{"section":"Final Chorus","text":"line1\\nline2\\nline3\\nline4"},{"section":"Outro","text":"line1"}]}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 1.2, maxOutputTokens: 2000 },
        }),
      }
    );

    if (!response.ok) throw new Error(`Gemini API ${response.status}`);

    const data = await response.json() as {
      candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
    };
    const text = data.candidates[0].content.parts[0].text;
    const params = JSON.parse(text.replace(/```json|```/g, '').trim()) as SongParams;

    params.bpm = Math.max(bpm_min, Math.min(bpm_max, Math.round(params.bpm)));
    if (!Array.isArray(params.mel) || params.mel.length !== 8)
      params.mel = Array.from({ length: 8 }, () => Math.floor(Math.random() * 7));
    if (!Array.isArray(params.dens) || params.dens.length !== 9)
      params.dens = [0.2, 0.5, 0.65, 0.85, 0.55, 0.9, 0.7, 0.98, 0.3];
    if (!Array.isArray(params.lyrics)) params.lyrics = [];

    return res.json(params);
  } catch (err) {
    console.error('Gemini failed, using fallback:', err);
    return res.json(getFallback(genre, bpm_min, bpm_max));
  }
});

export default router;
