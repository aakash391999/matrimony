import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// In-memory translation cache & in-flight deduplication keyed by targetCode
const translationCache = new Map<string, Record<string, string>>();
const inFlightTranslations = new Map<string, Promise<Record<string, string>>>();

let cachedAiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function isRateLimitError(err: unknown): boolean {
  if (!err) return false;
  const text = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;
  return (
    status === 429 ||
    /429|rate.?limit|too_many_requests|resource_exhausted/i.test(text)
  );
}

function parseRetrySeconds(err: unknown): number {
  const text = err instanceof Error ? err.message : String(err);
  const match = text.match(/retry in (\d+(?:\.\d+)?)s/i);
  if (match) {
    return Math.min(60, Math.max(3, Math.ceil(Number(match[1]))));
  }
  return 12;
}

function extractJsonObject(raw: string): Record<string, string> | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  const candidate = fenced ? fenced[1] : raw;
  const braceMatch = candidate.match(/\{[\s\S]*\}/);
  if (!braceMatch) return null;
  try {
    const parsed = JSON.parse(braceMatch[0]) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const clean: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val === 'string') {
        clean[key] = val;
      }
    }
    return clean;
  } catch {
    return null;
  }
}

async function translateDictionaryWithGemini(
  ai: GoogleGenAI,
  targetCode: string,
  targetName: string,
  nativeName: string,
  entries: Array<[string, string]>
): Promise<Record<string, string>> {
  const cleanStrings = Object.fromEntries(entries);
  const prompt = [
    `Translate the following JSON dictionary values from English into ${targetName} (${nativeName || targetName}, ISO code: ${targetCode}).`,
    'Rules:',
    '1. Return ONLY a single valid JSON object with the EXACT same keys.',
    '2. Keep the brand name "PARINAY" untranslated in Latin letters unless natural transliteration accompanies it.',
    '3. Keep placeholders like {name}, {count}, {min}, {max}, {pct} completely intact.',
    '4. Use natural, refined, respectful matrimonial & luxury editorial phrasing appropriate for native speakers.',
    '5. Do not include any commentary or markdown outside the JSON object.',
    '',
    JSON.stringify(cleanStrings),
  ].join('\n');

  const systemInstruction =
    'You are an expert literary localization specialist fluent in all world languages. Respond strictly with valid JSON matching the exact input keys.';

  // Prefer high-throughput gemini-3.1-flash-lite first, with automatic fallback to gemini-4-hydrogen
  const modelAttempts: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ];

  let lastError: unknown = null;

  for (const attempt of modelAttempts) {
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: attempt.thinkingLevel,
          },
        },
      });

      const rawText = response.text ?? '';
      const parsed = extractJsonObject(rawText);
      if (parsed && Object.keys(parsed).length > 0) {
        const merged: Record<string, string> = {};
        for (const [k, fallbackVal] of entries) {
          merged[k] = parsed[k] && parsed[k].trim().length > 0 ? parsed[k] : fallbackVal;
        }
        return merged;
      }
      lastError = new Error(`Model ${attempt.model} returned unparseable JSON.`);
    } catch (err) {
      lastError = err;
      // Fall through to the next model candidate on rate-limit or transient model error
    }
  }

  throw lastError ?? new Error('Unable to translate language pack right now.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/translate', async (req, res) => {
    try {
      const body = req.body as {
        targetCode?: unknown;
        targetName?: unknown;
        nativeName?: unknown;
        strings?: unknown;
      };

      const targetCode = typeof body.targetCode === 'string' ? body.targetCode.trim() : '';
      const targetName = typeof body.targetName === 'string' ? body.targetName.trim() : '';
      const nativeName = typeof body.nativeName === 'string' ? body.nativeName.trim() : '';
      const strings =
        body.strings && typeof body.strings === 'object' && !Array.isArray(body.strings)
          ? (body.strings as Record<string, unknown>)
          : null;

      if (!targetCode || !targetName || !strings) {
        res.status(400).json({ error: 'Invalid translation request parameters.' });
        return;
      }

      const entries = Object.entries(strings).filter(
        ([k, v]) => typeof k === 'string' && typeof v === 'string' && k.length <= 80 && v.length <= 600
      ) as Array<[string, string]>;

      if (entries.length === 0 || entries.length > 600) {
        res.status(400).json({ error: 'Translation payload size out of bounds.' });
        return;
      }

      const existingCache = translationCache.get(targetCode) ?? {};
      const missingEntries = entries.filter(([k]) => !existingCache[k]);
      if (missingEntries.length === 0) {
        const subset: Record<string, string> = {};
        for (const [k] of entries) {
          subset[k] = existingCache[k];
        }
        res.json({ translations: subset, cached: true });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Translation service is not configured with a GEMINI_API_KEY on the server.',
        });
        return;
      }

      const inflightKey = `${targetCode}:${missingEntries.length}:${missingEntries[0]?.[0] ?? ''}`;
      let pending = inFlightTranslations.get(inflightKey);
      if (!pending) {
        pending = translateDictionaryWithGemini(ai, targetCode, targetName, nativeName, missingEntries)
          .then((result) => {
            const updated = { ...(translationCache.get(targetCode) ?? {}), ...result };
            translationCache.set(targetCode, updated);
            return result;
          })
          .finally(() => {
            inFlightTranslations.delete(inflightKey);
          });
        inFlightTranslations.set(inflightKey, pending);
      }

      const translatedMissing = await pending;
      const merged: Record<string, string> = {};
      for (const [k, fallbackVal] of entries) {
        merged[k] = existingCache[k] || translatedMissing[k] || fallbackVal;
      }
      res.json({ translations: merged, cached: false });
    } catch (err) {
      if (isRateLimitError(err)) {
        const retryAfterSeconds = parseRetrySeconds(err);
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({
          error: `Live translation is temporarily busy. Please try again in ${retryAfterSeconds} seconds.`,
          retryAfterSeconds,
        });
        return;
      }

      const message =
        err instanceof Error ? err.message : 'Failed to translate into the selected language.';
      res.status(502).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PARINAY server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
