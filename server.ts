import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_TEXT = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const CATEGORIES = ['strategy', 'design', 'build', 'writing', 'ops'] as const;
const PRIORITIES = ['high', 'medium', 'low'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch =
    (isRecord(err) && typeof err.status === 'number' ? err.status : undefined) ??
    (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
      ? 429
      : rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')
      ? 403
      : rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('API key')
      ? 400
      : 502);

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'AI features are not connected yet. Check your API key in Settings > Secrets.',
    };
  }
  if (statusMatch === 403 || statusMatch === 400) {
    return {
      status: statusMatch,
      message: 'Could not reach the AI service. Please check your API key in Settings > Secrets.',
    };
  }
  if (statusMatch === 429) {
    return {
      status: 429,
      message: 'The AI service is temporarily rate-limited. Please wait a moment and try again.',
    };
  }
  return {
    status: statusMatch >= 400 && statusMatch < 600 ? statusMatch : 502,
    message: 'Something went wrong while generating that response. Please try again.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = msg.includes('429') || msg.includes('503') || msg.includes('ECONNRESET');
      if (!retryable || attempt === maxAttempts - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/ai/parse-tasks', async (req: Request, res: Response) => {
  const { text, todayKey } = req.body ?? {};
  if (typeof text !== 'string' || text.trim().length < 3) {
    res.status(400).json({ error: 'Please enter a few words describing your tasks.' });
    return;
  }
  if (text.length > 4000) {
    res.status(400).json({ error: 'Brain dump text must be under 4,000 characters.' });
    return;
  }
  const safeToday = typeof todayKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayKey)
    ? todayKey
    : new Date().toISOString().slice(0, 10);

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'You are a sharp, friendly productivity planner. Extract clean, concrete, actionable tasks from messy user notes. Keep titles crisp (3 to 10 words, action verb first). Estimate realistic minutes between 10 and 120. Return between 1 and 8 tasks.',
        input: `Today is ${safeToday}. Convert these messy notes into structured tasks:\n\n${text.trim()}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                priority: { type: 'string', enum: [...PRIORITIES] },
                category: { type: 'string', enum: [...CATEGORIES] },
                estimateMinutes: { type: 'integer' },
                dueDate: { type: 'string', description: 'YYYY-MM-DD' },
                notes: { type: 'string' },
              },
              required: ['title', 'priority', 'category', 'estimateMinutes', 'dueDate', 'notes'],
            },
          },
        },
      })
    );

    const raw = interaction.output_text?.trim() || '[]';
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      res.status(502).json({ error: 'Unexpected AI response format. Please try again.' });
      return;
    }

    const tasks = parsed.slice(0, 8).map((item) => {
      const priority = PRIORITIES.includes(item.priority) ? item.priority : 'medium';
      const category = CATEGORIES.includes(item.category) ? item.category : 'strategy';
      const estimate = Number(item.estimateMinutes);
      const dueDate =
        typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
          ? item.dueDate
          : safeToday;
      return {
        title: String(item.title ?? '').trim().slice(0, 120),
        priority,
        category,
        estimateMinutes: Number.isFinite(estimate) ? Math.min(240, Math.max(10, Math.round(estimate))) : 30,
        dueDate,
        notes: String(item.notes ?? '').trim().slice(0, 300),
      };
    }).filter((t) => t.title.length > 0);

    res.json({ tasks });
  } catch (err) {
    const mapped = getFriendlyApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/subtasks', async (req: Request, res: Response) => {
  const { title, notes, category } = req.body ?? {};
  if (typeof title !== 'string' || title.trim().length < 2) {
    res.status(400).json({ error: 'Task title is required to suggest subtasks.' });
    return;
  }

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'Break the given task into 4 to 6 short, practical, concrete checklist steps someone can finish immediately. Start each step with an everyday verb and keep it under 12 words.',
        input: `Task: ${title.trim()}\nCategory: ${String(category ?? 'strategy')}\nNotes: ${String(notes ?? '').trim() || 'None'}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      })
    );

    const parsed = JSON.parse(interaction.output_text?.trim() || '[]');
    const steps = Array.isArray(parsed)
      ? parsed.map((s) => String(s).trim()).filter((s) => s.length >= 3).slice(0, 6)
      : [];
    res.json({ steps });
  } catch (err) {
    const mapped = getFriendlyApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/write-assist', async (req: Request, res: Response) => {
  const { action, title, content } = req.body ?? {};
  const validActions = ['summarize', 'action_items', 'brighten', 'expand'] as const;
  if (!validActions.includes(action)) {
    res.status(400).json({ error: 'Unknown writing action.' });
    return;
  }
  if (typeof content !== 'string' || content.trim().length < 5) {
    res.status(400).json({ error: 'Add a bit more text to your note before running AI polish.' });
    return;
  }
  if (content.length > 10000) {
    res.status(400).json({ error: 'Note text must be under 10,000 characters.' });
    return;
  }

  const instructions: Record<(typeof validActions)[number], string> = {
    summarize:
      'Summarize the note into a tight 2-sentence overview followed by 3 crisp bullet takeaways using "- " bullets. Use clear plain text with no markdown bold asterisks.',
    action_items:
      'Extract concrete action items from this note as a clean bullet list using "- " bullets (3 to 7 actionable items, each starting with a strong everyday verb). No intro or outro prose.',
    brighten:
      'Rewrite this note so it sounds warm, energetic, crystal-clear, and concise while preserving every factual point and structure. Plain text only without markdown asterisks.',
    expand:
      'Expand this rough note into a structured, practical project brief with clear headings (Goal:, Plan:, Open Questions:) and crisp bullet points. Plain text only without markdown asterisks or hashtags.',
  };

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction: instructions[action as (typeof validActions)[number]],
        input: `Title: ${String(title ?? 'Untitled').trim()}\n\n${content.trim()}`,
        store: false,
      })
    );

    const text = interaction.output_text?.trim() ?? '';
    if (!text) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }
    res.json({ result: text });
  } catch (err) {
    const mapped = getFriendlyApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/weekly-digest', async (req: Request, res: Response) => {
  const { statsSummary } = req.body ?? {};
  if (!isRecord(statsSummary)) {
    res.status(400).json({ error: 'Missing weekly summary statistics.' });
    return;
  }

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'You are a supportive creative studio coach. Write a warm, encouraging weekly momentum digest based strictly on the real stats provided. Never invent fake scores or numbers. Keep the headline punchy, the recap concise (2-3 sentences), and include exactly 3 concrete next-week focus suggestions.',
        input: `Workspace stats JSON:\n${JSON.stringify(statsSummary)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              summary: { type: 'string' },
              suggestions: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['headline', 'summary', 'suggestions'],
          },
        },
      })
    );

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      headline: String(parsed.headline ?? 'Steady momentum this week'),
      summary: String(parsed.summary ?? ''),
      suggestions: Array.isArray(parsed.suggestions)
        ? parsed.suggestions.map((s: unknown) => String(s)).slice(0, 3)
        : [],
    });
  } catch (err) {
    const mapped = getFriendlyApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/visual-brief', async (req: Request, res: Response) => {
  const { idea, category, aspectRatio } = req.body ?? {};
  if (typeof idea !== 'string' || idea.trim().length < 4) {
    res.status(400).json({ error: 'Describe your visual concept in at least a few words.' });
    return;
  }

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'You are a playful editorial art director who loves crisp sunlit studio photography, Bauhaus color blocks, and tactile paper textures. Turn the user idea into a vivid visual direction brief with a short title, a 4-color hex palette (tasteful high-contrast studio tones), lighting/composition guidance, and a ready-to-paste photography prompt (zero text in image).',
        input: `Project concept: ${idea.trim()}\nCategory: ${String(category ?? 'design')}\nAspect ratio: ${String(aspectRatio ?? '16:9')}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              mood: { type: 'string' },
              compositionTip: { type: 'string' },
              palette: {
                type: 'array',
                items: { type: 'string', description: 'Hex color like #FF5C35' },
              },
              photoPrompt: { type: 'string' },
            },
            required: ['title', 'mood', 'compositionTip', 'palette', 'photoPrompt'],
          },
        },
      })
    );

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    const safePalette = Array.isArray(parsed.palette)
      ? parsed.palette
          .map((c: unknown) => String(c).trim())
          .filter((c: string) => /^#[0-9a-fA-F]{6}$/.test(c))
          .slice(0, 4)
      : ['#FF5C35', '#2563EB', '#F5B700', '#10B981'];

    res.json({
      title: String(parsed.title ?? 'Creative Concept').slice(0, 80),
      mood: String(parsed.mood ?? ''),
      compositionTip: String(parsed.compositionTip ?? ''),
      palette: safePalette.length >= 3 ? safePalette : ['#FF5C35', '#2563EB', '#F5B700', '#10B981'],
      photoPrompt: String(parsed.photoPrompt ?? idea.trim()),
    });
  } catch (err) {
    const mapped = getFriendlyApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function start() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Daypop server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
