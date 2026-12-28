import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, Modality } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1alpha',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, i)));
      }
    }
  }
  throw lastErr;
}

function getApiErrorPayload(err: unknown, fallback: string) {
  const status = (err as { status?: number })?.status;
  const rawMessage = err instanceof Error ? err.message : String(err || fallback);
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: status || 403,
      message: 'Gemini API key is missing or invalid. Please check Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Voice/story rate limit reached temporarily. Please wait a few seconds and try again.',
    };
  }
  return {
    status: status && status >= 400 && status < 600 ? status : 500,
    message: rawMessage || fallback,
  };
}

const app = express();
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/voice/synthesize', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Puck';
  const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Puck';
  const style =
    typeof req.body?.style === 'string' && req.body.style.trim()
      ? req.body.style.trim()
      : 'Expressive, playful Hindi cartoon voiceover';
  const language =
    typeof req.body?.language === 'string' && req.body.language.trim()
      ? req.body.language.trim()
      : 'hi-IN';

  if (!text) {
    res.status(400).json({ error: 'Missing narration text to synthesize.' });
    return;
  }

  try {
    const wrapPcmAsWav = (pcm: Buffer, sampleRate = 24000): Buffer => {
      const header = Buffer.alloc(44);
      header.write('RIFF', 0);
      header.writeUInt32LE(36 + pcm.length, 4);
      header.write('WAVE', 8);
      header.write('fmt ', 12);
      header.writeUInt32LE(16, 16);
      header.writeUInt16LE(1, 20);
      header.writeUInt16LE(1, 22);
      header.writeUInt32LE(sampleRate, 24);
      header.writeUInt32LE(sampleRate * 2, 28);
      header.writeUInt16LE(2, 32);
      header.writeUInt16LE(16, 34);
      header.write('data', 36);
      header.writeUInt32LE(pcm.length, 40);
      return Buffer.concat([header, pcm]);
    };

    const synthesizeWithModel = (model: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts') =>
      audioAi.interactions.create({
        model,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice,
            },
          ],
        },
        store: false,
      });

    const isRateLimit = (err: unknown) => {
      const code = (err as { status?: number })?.status;
      return code === 429 || /RESOURCE_EXHAUSTED|too_many_requests|Rate limit/i.test(String(err));
    };

    try {
      const interaction = await withRetry(() => synthesizeWithModel('gemini-3.8-flash-lite-tts'), 2);
      if (interaction.output_audio?.data) {
        res.json({
          audioBase64: interaction.output_audio.data,
          mimeType: interaction.output_audio.mime_type || 'audio/wav',
        });
        return;
      }
    } catch (firstErr: unknown) {
      if (!isRateLimit(firstErr)) throw firstErr;
    }

    try {
      const interaction = await withRetry(() => synthesizeWithModel('gemini-3.8-flash-tts'), 2);
      if (interaction.output_audio?.data) {
        res.json({
          audioBase64: interaction.output_audio.data,
          mimeType: interaction.output_audio.mime_type || 'audio/wav',
        });
        return;
      }
    } catch (secondErr: unknown) {
      if (!isRateLimit(secondErr)) throw secondErr;
    }

    try {
      const gc = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash-preview-tts',
          contents: [{ parts: [{ text: `Say in Hindi (${style}): ${text}` }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            },
          },
        })
      );
      const audioPart = gc.candidates?.[0]?.content?.parts?.[0] as
        | { inlineData?: { data?: string; mimeType?: string } }
        | undefined;
      const rawB64 = audioPart?.inlineData?.data;
      if (rawB64) {
        const rawBytes = Buffer.from(rawB64, 'base64');
        const wavBytes =
          rawBytes.subarray(0, 4).toString('ascii') === 'RIFF' ? rawBytes : wrapPcmAsWav(rawBytes, 24000);
        res.json({
          audioBase64: wavBytes.toString('base64'),
          mimeType: 'audio/wav',
        });
        return;
      }
    } catch (thirdErr: unknown) {
      if (!isRateLimit(thirdErr)) throw thirdErr;
    }

    try {
      const previewRes = await withRetry(() =>
        audioAi.interactions.create({
          model: 'gemini-3.1-flash-tts-preview',
          input: `Say in Hindi (${style}): ${text}`,
          response_format: { type: 'audio' },
          generation_config: { speech_config: [{ language, voice }] },
          store: false,
        })
      );
      const previewB64 = previewRes.output_audio?.data;
      if (previewB64) {
        const previewRaw = Buffer.from(previewB64, 'base64');
        const previewWav =
          previewRaw.subarray(0, 4).toString('ascii') === 'RIFF' ? previewRaw : wrapPcmAsWav(previewRaw, 24000);
        res.json({
          audioBase64: previewWav.toString('base64'),
          mimeType: 'audio/wav',
        });
        return;
      }
    } catch (fourthErr: unknown) {
      if (!isRateLimit(fourthErr)) throw fourthErr;
    }

    try {
      const proGc = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-2.5-pro-preview-tts',
          contents: [{ parts: [{ text: `Say in Hindi (${style}): ${text}` }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            },
          },
        })
      );
      const proPart = proGc.candidates?.[0]?.content?.parts?.[0] as
        | { inlineData?: { data?: string } }
        | undefined;
      const proB64 = proPart?.inlineData?.data;
      if (proB64) {
        const proRaw = Buffer.from(proB64, 'base64');
        const proWav =
          proRaw.subarray(0, 4).toString('ascii') === 'RIFF' ? proRaw : wrapPcmAsWav(proRaw, 24000);
        res.json({
          audioBase64: proWav.toString('base64'),
          mimeType: 'audio/wav',
        });
        return;
      }
    } catch (fifthErr: unknown) {
      if (!isRateLimit(fifthErr)) throw fifthErr;
    }

    const liveAudio = await new Promise<{ pcm: Buffer; rate: number }>((resolve, reject) => {
      const chunks: Buffer[] = [];
      let rate = 24000;
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Live voice fallback timed out.'));
        }
      }, 20000);

      liveAi.live
        .connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
            systemInstruction: `You are a Hindi cartoon voice actor (${style}). Speak ONLY the user-provided Hindi sentence aloud verbatim in Hindi, expressively. Never greet or add extra words.`,
          },
          callbacks: {
            onmessage: (msg) => {
              const parts = msg.serverContent?.modelTurn?.parts || [];
              for (const p of parts) {
                if (p.inlineData?.data) {
                  const m = /rate=(\d+)/.exec(p.inlineData.mimeType || '');
                  if (m) rate = Number(m[1]);
                  chunks.push(Buffer.from(p.inlineData.data, 'base64'));
                }
              }
              if (msg.serverContent?.turnComplete && !settled) {
                settled = true;
                clearTimeout(timer);
                resolve({ pcm: Buffer.concat(chunks), rate });
              }
            },
            onerror: (err) => {
              if (!settled) {
                settled = true;
                clearTimeout(timer);
                reject(err);
              }
            },
            onclose: () => {
              if (!settled && chunks.length > 0) {
                settled = true;
                clearTimeout(timer);
                resolve({ pcm: Buffer.concat(chunks), rate });
              }
            },
          },
        })
        .then((session) => {
          session.sendClientContent({
            turns: `Speak ONLY this Hindi line verbatim: ${text}`,
            turnComplete: true,
          });
        })
        .catch((err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(err);
          }
        });
    });

    if (liveAudio.pcm.length === 0) {
      res.status(502).json({ error: 'Voice model returned empty audio.' });
      return;
    }
    const liveWav =
      liveAudio.pcm.subarray(0, 4).toString('ascii') === 'RIFF'
        ? liveAudio.pcm
        : wrapPcmAsWav(liveAudio.pcm, liveAudio.rate);

    res.json({
      audioBase64: liveWav.toString('base64'),
      mimeType: 'audio/wav',
    });
  } catch (err) {
    const info = getApiErrorPayload(err, 'Failed to synthesize voiceover.');
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/episode/generate', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }

  const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
  const sceneCount = Math.max(3, Math.min(10, Number(req.body?.sceneCount) || 5));
  const language = req.body?.language === 'hi' ? 'hi' : 'hinglish';

  if (!topic) {
    res.status(400).json({ error: 'Please enter a cartoon story topic.' });
    return;
  }

  const systemInstruction = `You write gripping, binge-worthy 9:16 Indian cartoon drama/comedy episodes starring Chintu and his friends/family.
Characters available (roles):
- "chintu" (clever, expressive hero/Chander in blue #7 jersey)
- "chinta" (sharp, dramatic girl/Sudha with golden-ribbon pigtails and pink dress)
- "meena" (warm, kind girl/Preeti in pink #10 jersey)
- "golu" (funny, unpredictable best friend/Rahil in green #3 jersey)
- "didi" (cool older sister)
- "dad" (Papa in suit & glasses)
- "mom" (Mummy in purple sari)
- "teacher" (strict Ma'am in maroon sari)
- "guard" (guard uncle in khaki uniform)
- "boss" (serious boss)
- "uncle" (friendly neighborhood uncle/doctor)

Allowed backgrounds: "room", "door", "blackboard", "field", "road", "gate", "kitchen", "office", "night", "match", "building", "burst".
Allowed props: "none", "clock", "tiffin", "ball", "cricket-ball", "bat", "wicket", "phone", "gift", "notebook", "envelope", "school-sign", "trophy", "halo", "confetti", "caps", "bicycle", "scoreboard", "medal".
Allowed sfx: "none", "boing", "whoosh", "shimmer", "click", "drum", "bell", "ring", "knock".
Allowed poses: "down", "wave", "point", "ask", "hero", "laugh", "think", "knock", "run", "wide".
Allowed moods: "smile", "angry", "shock", "sad", "laugh", "tired".
Allowed musicStyle: "cheerful", "match", "calm".

Write natural spoken Hindi in Devanagari for each scene's "narration" (1 crisp dramatic spoken sentence, 10-18 words, numbers spelled as Hindi words for clear TTS), and short punchy ${language === 'hi' ? 'Hindi' : 'Hinglish'} text for "caption" (max 90 chars). Open Scene 1 with an irresistible 3-second curiosity hook, escalate twists in middle scenes, and if the prompt describes a multi-part series or cliffhanger, end the final scene on a thrilling Next-Part cliffhanger hook!`;

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: `Create a ${sceneCount}-scene Chintu cartoon episode about: ${topic}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              musicStyle: { type: 'string', enum: ['cheerful', 'match', 'calm'] },
              scenes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    headline: { type: 'string' },
                    caption: { type: 'string' },
                    narration: { type: 'string' },
                    background: { type: 'string' },
                    prop: { type: 'string' },
                    sfx: { type: 'string' },
                    actors: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          role: { type: 'string' },
                          pose: { type: 'string' },
                          mood: { type: 'string' },
                          speaking: { type: 'boolean' },
                        },
                        required: ['role', 'pose', 'mood', 'speaking'],
                      },
                    },
                  },
                  required: ['headline', 'caption', 'narration', 'background', 'prop', 'sfx', 'actors'],
                },
              },
            },
            required: ['title', 'musicStyle', 'scenes'],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Story writer returned empty response.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    const info = getApiErrorPayload(err, 'Failed to generate cartoon episode.');
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chintu Cartoon Video Studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
