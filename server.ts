import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const ANDROID_DIR = path.resolve(ROOT, 'android-skydive');

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function collectAndroidFiles(dir: string, base: string): Array<{ path: string; content: string; size: number }> {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const out: Array<{ path: string; content: string; size: number }> = [];
  for (const entry of entries) {
    const full = path.resolve(dir, entry.name);
    if (!full.startsWith(ANDROID_DIR)) continue;
    if (entry.isDirectory()) {
      out.push(...collectAndroidFiles(full, base));
    } else if (entry.isFile()) {
      const rel = path.relative(base, full).replace(/\\/g, '/');
      const content = fs.readFileSync(full, 'utf8');
      out.push({ path: rel, content, size: Buffer.byteLength(content, 'utf8') });
    }
  }
  return out;
}

const ALLOWED_ACTION_TYPES = new Set([
  'device_inspect',
  'app_launch',
  'ui_interact',
  'file_create',
  'file_delete',
  'app_install',
  'app_uninstall',
  'messaging',
  'purchase',
  'security_change',
]);

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'skydive',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      androidScaffoldExists: fs.existsSync(ANDROID_DIR),
    });
  });

  app.get('/api/android-files', (_req, res) => {
    try {
      const files = collectAndroidFiles(ANDROID_DIR, ANDROID_DIR);
      res.json({
        root: 'android-skydive',
        count: files.length,
        files,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to read Android project files';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/skydive/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add it in Settings > Secrets to enable live AI replies.',
      });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'command';
    const contextItems = Array.isArray(req.body?.memoryContext)
      ? req.body.memoryContext.slice(0, 8).filter((s: unknown) => typeof s === 'string')
      : [];

    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: message.slice(0, 4000),
        system_instruction: [
          'You are SKYDIVE, an autonomous, voice-first Android AI agent workspace targeting Mobicel F51 (ARMv7 / 32-bit userspace).',
          `Current operating mode: ${mode}.`,
          'Be concise, direct, honest, and practical. Never claim an Android action executed unless verified.',
          'Never pretend Shizuku/OmniShizuku is root access. Never propose arbitrary shell commands.',
          contextItems.length > 0 ? `Approved user context:\n- ${contextItems.join('\n- ')}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim() || 'No text output returned.';
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upstream AI error';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/skydive/plan', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add it in Settings > Secrets to generate AI task plans.',
      });
      return;
    }

    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : '';
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'autonomous';
    const contextItems = Array.isArray(req.body?.memoryContext)
      ? req.body.memoryContext.slice(0, 8).filter((s: unknown) => typeof s === 'string')
      : [];

    if (!goal) {
      res.status(400).json({ error: 'Goal is required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Plan safe, verifiable steps for this goal in ${mode} mode on an ARMv7 Android phone (Mobicel F51): ${goal.slice(0, 1500)}`,
        system_instruction: [
          'You are the SKYDIVE task planner. Return a concise user-visible reasoningSummary and 2 to 5 structured steps.',
          'Only use allowed action types: device_inspect, app_launch, ui_interact, file_create, file_delete, app_install, app_uninstall, messaging, purchase, security_change.',
          'Mark destructive/sensitive actions as risk: "high". Never emit shell commands or bypass Android permissions.',
          contextItems.length > 0 ? `Approved user context:\n- ${contextItems.join('\n- ')}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reasoningSummary: { type: 'string' },
              actions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: { type: 'string' },
                    target: { type: 'string' },
                    summary: { type: 'string' },
                    risk: { type: 'string', enum: ['low', 'medium', 'high'] },
                  },
                  required: ['type', 'target', 'summary', 'risk'],
                },
              },
            },
            required: ['reasoningSummary', 'actions'],
          },
        },
      });

      const raw = JSON.parse(interaction.output_text?.trim() || '{}') as {
        reasoningSummary?: string;
        actions?: Array<{ type?: string; target?: string; summary?: string; risk?: string }>;
      };

      const sanitized = (raw.actions || [])
        .filter((a) => a && typeof a.type === 'string' && ALLOWED_ACTION_TYPES.has(a.type))
        .slice(0, 6)
        .map((a, idx) => ({
          id: `act-${Date.now()}-${idx}`,
          type: a.type as string,
          target: String(a.target || 'device').slice(0, 180),
          summary: String(a.summary || 'Planned action').slice(0, 260),
          risk: a.risk === 'high' || a.risk === 'medium' ? a.risk : 'low',
        }));

      res.json({
        reasoningSummary: String(raw.reasoningSummary || 'Structured plan ready for SKYDIVE Guard evaluation.'),
        actions: sanitized,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate plan';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/skydive/create', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add it in Settings > Secrets to generate Creator Studio files.',
      });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const kind = typeof req.body?.kind === 'string' ? req.body.kind : 'python';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Generate a clean, lightweight, ready-to-use ${kind} file for: ${prompt.slice(0, 1500)}`,
        system_instruction:
          'Return JSON with filename (no spaces), language, and complete working content. Keep assets compact and fast for low-RAM ARMv7 Android targets.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              language: { type: 'string' },
              content: { type: 'string' },
            },
            required: ['name', 'language', 'content'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        name?: string;
        language?: string;
        content?: string;
      };
      if (!parsed.content) {
        res.status(502).json({ error: 'Model returned empty file content.' });
        return;
      }

      res.json({
        name: String(parsed.name || `skydive_${kind}.txt`).replace(/[^a-zA-Z0-9._-]/g, '_'),
        language: String(parsed.language || kind),
        content: String(parsed.content),
        kind,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create project file';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/skydive/do', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add it in Settings > Secrets to run SKYDIVE commands.',
      });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Say or type what you want SKYDIVE to do.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt.slice(0, 2500),
        system_instruction: [
          'You are SKYDIVE, an ultra-fast autonomous voice-first phone agent that can do anything the user asks.',
          'Classify the request and populate the exact matching structured payload:',
          '- kind: "beat" when user asks for music, a beat, trap loop, drill, amapiano, lofi, or drums. Provide 16-step binary arrays (0 or 1, length 16) for kick, snare, hihat, bass, plus bpm (60-200), style, title, and bassNotes (e.g. ["C2","Eb2","F2","G2"]). Make the groove genuinely hard/fire and musically rhythmic!',
          '- kind: "organize" when user asks to organize, sort, plan, clean up, prioritize, or break down items/day/tasks/files. Provide title and 2-4 groups with concrete items.',
          '- kind: "email" when user asks to write/answer/draft/reply to an email or message. Provide to, subject, body, tone, requiresApproval: true.',
          '- kind: "phone_action" when user asks to open an app, open a website, change phone settings, set a timer, share text, search web, or control Android UI. Provide action, target, label, intentSummary, optional https uri, requiresApproval, risk. Never claim you secretly executed it inside a browser preview.',
          '- kind: "answer" for anything else (facts, code, writing, ideas, translations, math). Keep summary crisp, helpful, and direct.',
          'Always provide 2-3 short followUps strings (2-5 words each).',
        ].join('\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              kind: { type: 'string', enum: ['beat', 'organize', 'email', 'phone_action', 'answer'] },
              summary: { type: 'string' },
              followUps: { type: 'array', items: { type: 'string' } },
              beat: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  style: { type: 'string' },
                  bpm: { type: 'number' },
                  kick: { type: 'array', items: { type: 'number' } },
                  snare: { type: 'array', items: { type: 'number' } },
                  hihat: { type: 'array', items: { type: 'number' } },
                  bass: { type: 'array', items: { type: 'number' } },
                  bassNotes: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'style', 'bpm', 'kick', 'snare', 'hihat', 'bass', 'bassNotes'],
              },
              organize: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  groups: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        label: { type: 'string' },
                        items: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              text: { type: 'string' },
                              priority: { type: 'string', enum: ['high', 'normal', 'low'] },
                            },
                            required: ['text', 'priority'],
                          },
                        },
                      },
                      required: ['label', 'items'],
                    },
                  },
                },
                required: ['title', 'groups'],
              },
              email: {
                type: 'object',
                properties: {
                  to: { type: 'string' },
                  subject: { type: 'string' },
                  body: { type: 'string' },
                  tone: { type: 'string' },
                  requiresApproval: { type: 'boolean' },
                },
                required: ['to', 'subject', 'body', 'tone', 'requiresApproval'],
              },
              phoneAction: {
                type: 'object',
                properties: {
                  action: {
                    type: 'string',
                    enum: ['open_app', 'open_url', 'open_settings', 'compose_email', 'set_timer', 'share_text', 'search_web', 'accessibility_task'],
                  },
                  target: { type: 'string' },
                  label: { type: 'string' },
                  intentSummary: { type: 'string' },
                  uri: { type: 'string' },
                  requiresApproval: { type: 'boolean' },
                  risk: { type: 'string', enum: ['low', 'medium', 'high'] },
                },
                required: ['action', 'target', 'label', 'intentSummary', 'requiresApproval', 'risk'],
              },
            },
            required: ['kind', 'summary', 'followUps'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as Record<string, unknown>;
      res.json(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to execute command';
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SKYDIVE server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
