import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowUp,
  Check,
  Download,
  LogIn,
  LogOut,
  Mic,
  MicOff,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { PresenceOrb } from './components/PresenceOrb';
import { PresenceState } from './core/types';

interface PuterUser {
  username?: string;
  email?: string;
}

interface PuterGlobal {
  auth: {
    signIn: () => Promise<PuterUser>;
    signOut: () => void;
    isSignedIn: () => boolean;
    getUser: () => Promise<PuterUser>;
  };
  ai: {
    chat: (
      prompt: string,
      options?: { model?: string; temperature?: number }
    ) => Promise<string | { message?: { content?: string }; toString?: () => string }>;
  };
}

function getPuter(): PuterGlobal | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { puter?: PuterGlobal };
  return w.puter ?? null;
}

interface AgentStep {
  id: string;
  type: string;
  target: string;
  detail: string;
}

interface AgentRun {
  id: string;
  command: string;
  reply: string;
  steps: AgentStep[];
  time: string;
}

type SpeechRecognitionCtor = new () => {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: {
    resultIndex: number;
    results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
  }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function parsePuterOutput(raw: unknown): { reply: string; steps: AgentStep[] } {
  let text = '';
  if (typeof raw === 'string') {
    text = raw;
  } else if (raw && typeof raw === 'object') {
    const obj = raw as { message?: { content?: string }; text?: string };
    text = obj.message?.content || obj.text || String(raw);
  }

  const trimmed = text.trim();
  const jsonStart = trimmed.indexOf('{');
  const jsonEnd = trimmed.lastIndexOf('}');
  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    try {
      const parsed = JSON.parse(trimmed.slice(jsonStart, jsonEnd + 1)) as {
        reply?: string;
        steps?: Array<{ type?: string; target?: string; detail?: string }>;
      };
      if (parsed.reply) {
        return {
          reply: String(parsed.reply),
          steps: Array.isArray(parsed.steps)
            ? parsed.steps.slice(0, 8).map((s, idx) => ({
                id: `st-${Date.now()}-${idx}`,
                type: String(s.type || 'action'),
                target: String(s.target || 'device'),
                detail: String(s.detail || ''),
              }))
            : [],
        };
      }
    } catch {
      /* fall through to plain text */
    }
  }
  return { reply: trimmed || 'No response from Puter AI.', steps: [] };
}

const PERMS_KEY = 'skydive_perms_accepted_v1';

export default function App() {
  const [permsAccepted, setPermsAccepted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PERMS_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [puterReady, setPuterReady] = useState(false);
  const [puterUser, setPuterUser] = useState<PuterUser | null>(null);
  const [wakeOn, setWakeOn] = useState(false);
  const [working, setWorking] = useState(false);
  const [input, setInput] = useState('');
  const [lastStatus, setLastStatus] = useState('Idle');
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [apkOpen, setApkOpen] = useState(false);
  const [packingZip, setPackingZip] = useState(false);

  const wakeOnRef = useRef(false);
  const recRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  wakeOnRef.current = wakeOn;

  const speechSupported = useMemo(() => Boolean(getSpeechCtor()), []);

  useEffect(() => {
    let attempts = 0;
    const timer = window.setInterval(() => {
      const p = getPuter();
      if (p) {
        setPuterReady(true);
        try {
          if (p.auth.isSignedIn()) {
            void p.auth.getUser().then((u) => setPuterUser(u)).catch(() => null);
          }
        } catch {
          /* ignore */
        }
        window.clearInterval(timer);
      } else if (++attempts > 25) {
        window.clearInterval(timer);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, []);

  const acceptPermissions = () => {
    try {
      localStorage.setItem(PERMS_KEY, 'true');
    } catch {
      /* ignore */
    }
    setPermsAccepted(true);
  };

  const handleSignIn = async () => {
    setError(null);
    const p = getPuter();
    if (!p) {
      setError('Puter SDK did not load yet. Refresh or check your connection.');
      return;
    }
    try {
      await p.auth.signIn();
      const user = await p.auth.getUser();
      setPuterUser(user);
      setLastStatus(`Signed in as ${user.username || user.email || 'Puter user'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Puter sign-in cancelled or blocked.');
    }
  };

  const handleSignOut = () => {
    try {
      getPuter()?.auth.signOut();
    } catch {
      /* ignore */
    }
    setPuterUser(null);
    setLastStatus('Signed out');
  };

  const executeCommand = useCallback(async (raw: string) => {
    const command = raw.trim();
    if (!command) return;
    setInput('');
    setError(null);

    const p = getPuter();
    if (!p) {
      setError('Puter AI is still loading. Please try again in a second.');
      return;
    }
    if (!puterUser && !p.auth.isSignedIn()) {
      setError('Sign in with Puter first so SKYDIVE can use your AI token.');
      return;
    }

    setWorking(true);
    setLastStatus(`Running: ${command}`);

    try {
      const prompt = [
        'You are SKYDIVE, an autonomous voice-first Android agent using AccessibilityService and OmniShizuku (Shizuku API 13.1.5, non-root ADB level).',
        'When the user asks to operate an app in real time (e.g. "open FL Studio Mobile and lay a beat"), return JSON:',
        '{"reply":"short direct answer","steps":[{"type":"launch_app|dump_ui|tap|swipe|type|scroll|global_action|confirm","target":"app, label, or coords","detail":"exact real-time step"}]}',
        'Mark destructive/sensitive actions (send, delete, purchase, uninstall, security_change) as type "confirm". Never claim root access.',
        `User command: ${command}`,
      ].join('\n');

      const rawOutput = await p.ai.chat(prompt);
      const parsed = parsePuterOutput(rawOutput);

      setRuns((prev) => [
        {
          id: `run-${Date.now()}`,
          command,
          reply: parsed.reply,
          steps: parsed.steps,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev,
      ]);
      setLastStatus(parsed.steps.length > 0 ? `${parsed.steps.length} steps ready for phone` : 'Done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Puter AI request failed.');
      setLastStatus('Failed');
    } finally {
      setWorking(false);
    }
  }, [puterUser]);

  const startWakeLoop = useCallback(() => {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setError('Speech recognition is not supported in this browser. Install the Android APK for background wake word.');
      setWakeOn(false);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const item = e.results[i];
          if (!item.isFinal) continue;
          const spoken = item[0]?.transcript?.trim() || '';
          const lower = spoken.toLowerCase();
          if (lower.includes('hey skydive')) {
            const cmd = spoken.slice(lower.indexOf('hey skydive') + 11).trim();
            if (cmd) void executeCommand(cmd);
            else setLastStatus('Heard “Hey Skydive” — say a command');
          } else if (lower.includes('skydive')) {
            const cmd = spoken.slice(lower.indexOf('skydive') + 7).trim();
            if (cmd) void executeCommand(cmd);
            else setLastStatus('Heard “Skydive” — say a command');
          }
        }
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setError('Microphone permission denied.');
          setWakeOn(false);
        }
      };
      rec.onend = () => {
        if (wakeOnRef.current) {
          try { rec.start(); } catch { /* ignore restart overlap */ }
        }
      };
      recRef.current = rec;
      rec.start();
      setLastStatus('Listening for “Hey Skydive”');
    } catch {
      setError('Could not start microphone listening.');
      setWakeOn(false);
    }
  }, [executeCommand]);

  const toggleWake = () => {
    if (wakeOn) {
      setWakeOn(false);
      wakeOnRef.current = false;
      recRef.current?.stop();
      setLastStatus('Idle');
    } else {
      setError(null);
      setWakeOn(true);
      wakeOnRef.current = true;
      startWakeLoop();
    }
  };

  useEffect(() => {
    return () => {
      wakeOnRef.current = false;
      recRef.current?.stop();
    };
  }, []);

  const downloadAndroidZip = async () => {
    setPackingZip(true);
    try {
      const res = await fetch('/api/android-files');
      const data = (await res.json()) as { files?: Array<{ path: string; content: string }> };
      const zip = new JSZip();
      for (const f of data.files || []) zip.file(f.path, f.content);
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'skydive-android-omnishizuku.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setPackingZip(false);
    }
  };

  const presence: PresenceState = wakeOn
    ? 'listening'
    : working
    ? 'working'
    : error
    ? 'failed'
    : runs.length > 0
    ? 'completed'
    : 'idle';

  // Explicit pre-use permission gate
  if (!permsAccepted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#06080B] px-5 py-10 text-[#EDF1F5]">
        <div className="w-full max-w-md rounded-2xl border border-[#1E2633] bg-[#0D1117] p-6">
          <div className="flex items-center gap-2.5 text-[#38BDF8]">
            <ShieldCheck className="h-5 w-5" />
            <h1 className="font-display text-lg font-semibold text-[#EDF1F5]">
              Allow permissions before using SKYDIVE
            </h1>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#98A3B3]">
            Review what SKYDIVE requests before running commands. You stay in control and can revoke access anytime.
          </p>

          <ul className="mt-5 divide-y divide-[#1E2633] border-y border-[#1E2633] text-xs">
            <li className="py-3">
              <p className="font-medium text-[#EDF1F5]">Microphone & Wake Word</p>
              <p className="mt-0.5 text-[#98A3B3]">Used only when you enable “Hey Skydive” listening.</p>
            </li>
            <li className="py-3">
              <p className="font-medium text-[#EDF1F5]">Puter Account & AI Token</p>
              <p className="mt-0.5 text-[#98A3B3]">Signs in directly via Puter. No private keys stored.</p>
            </li>
            <li className="py-3">
              <p className="font-medium text-[#EDF1F5]">Accessibility Control (Android APK)</p>
              <p className="mt-0.5 text-[#98A3B3]">Reads UI tree and performs taps, swipes, typing, and scrolling inside other apps.</p>
            </li>
            <li className="py-3">
              <p className="font-medium text-[#EDF1F5]">OmniShizuku / Shizuku (optional, APK)</p>
              <p className="mt-0.5 text-[#98A3B3]">Uses official Shizuku API 13.1.5 for ADB-level APIs — not root access.</p>
            </li>
          </ul>

          <button
            type="button"
            onClick={acceptPermissions}
            className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#38BDF8] px-4 text-sm font-semibold text-[#06080B] hover:bg-[#7DD3FC]"
          >
            <Check className="h-4 w-4" />
            Allow & Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#06080B] text-[#EDF1F5]">
      <header className="flex h-14 items-center justify-between border-b border-[#1E2633]/60 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <PresenceOrb state={presence} size="sm" />
          <span className="font-display text-sm font-semibold tracking-tight">SKYDIVE</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPermsAccepted(false)}
            aria-label="Review permissions"
            title="Permissions"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E2633] text-[#98A3B3] hover:bg-[#0D1117] hover:text-[#EDF1F5]"
          >
            <ShieldCheck className="h-4 w-4" />
          </button>
          {puterUser ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#1E2633] px-3 text-xs text-[#EDF1F5] hover:bg-[#0D1117]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#34D399]" />
              <span>{puterUser.username || 'Puter'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={!puterReady}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#38BDF8] px-3.5 text-xs font-semibold text-[#06080B] hover:bg-[#7DD3FC] disabled:bg-[#1A2332] disabled:text-[#6C7787]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in with Puter</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setApkOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#1E2633] px-3 text-xs text-[#EDF1F5] hover:bg-[#0D1117]"
          >
            <Smartphone className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>APK</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-28 pt-10">
        <div className="flex flex-col items-center text-center">
          <PresenceOrb state={presence} size="lg" />
          <p className="mt-4 text-xs text-[#98A3B3]">{lastStatus}</p>

          <button
            type="button"
            onClick={toggleWake}
            className={`mt-5 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium transition-colors ${
              wakeOn
                ? 'bg-[#38BDF8] text-[#06080B]'
                : 'border border-[#1E2633] bg-[#0D1117] text-[#EDF1F5] hover:border-[#38BDF8]/50'
            }`}
          >
            {wakeOn ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {wakeOn ? 'Stop wake listening' : 'Enable “Hey Skydive”'}
          </button>

          {!speechSupported && (
            <p className="mt-2 text-xs text-[#6C7787]">
              Background wake calls run inside the native Android APK.
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-[#F87171]/30 bg-[#F87171]/10 px-4 py-3 text-sm"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="shrink-0 text-xs font-medium text-[#F87171]"
            >
              Dismiss
            </button>
          </div>
        )}

        {runs.length > 0 && (
          <div className="mt-8 space-y-6">
            {runs.map((run) => (
              <article key={run.id} className="border-t border-[#1E2633] pt-5">
                <div className="flex justify-between gap-2 text-xs text-[#6C7787]">
                  <span className="truncate text-[#98A3B3]">{run.command}</span>
                  <span className="shrink-0 tabular-nums">{run.time}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#EDF1F5]">{run.reply}</p>
                {run.steps.length > 0 && (
                  <div className="mt-3 divide-y divide-[#1E2633]/60 border-y border-[#1E2633]/60">
                    {run.steps.map((s) => (
                      <div key={s.id} className="py-2.5 text-xs">
                        <p className="text-[#EDF1F5]">{s.detail}</p>
                        <p className="mt-0.5 font-mono text-[#6C7787]">
                          {s.type} · {s.target}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-[#06080B] via-[#06080B]/95 to-transparent px-4 pb-5 pt-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void executeCommand(input);
          }}
          className="mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-[#1E2633] bg-[#0D1117] p-2 focus-within:border-[#38BDF8]/60"
        >
          <label htmlFor="skydive-input" className="sr-only">
            Command
          </label>
          <input
            id="skydive-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Say “Hey Skydive…” or type a command"
            className="min-h-[44px] w-full bg-transparent px-3 text-base text-[#EDF1F5] placeholder-[#6C7787] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || working}
            aria-label="Run command"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8] text-[#06080B] hover:bg-[#7DD3FC] disabled:bg-[#1A2332] disabled:text-[#6C7787]"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </form>
      </div>

      {apkOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-full w-full max-w-sm flex-col border-l border-[#1E2633] bg-[#0D1117] p-6">
            <div className="flex items-center justify-between border-b border-[#1E2633] pb-4">
              <h2 className="text-base font-semibold text-[#EDF1F5]">Android APK</h2>
              <button
                type="button"
                onClick={() => setApkOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#98A3B3] hover:bg-[#1A2332]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex-1 space-y-3 text-xs leading-relaxed text-[#98A3B3]">
              <p>
                Includes <span className="font-mono text-[#EDF1F5]">OmniShizukuBridge</span> (official Shizuku API <span className="font-mono text-[#EDF1F5]">13.1.5</span>), <span className="font-mono text-[#EDF1F5]">SkydiveActionLoop</span> (reads live UI tree → Puter AI → executes), upgraded <span className="font-mono text-[#EDF1F5]">SkydiveAccessibilityService</span> (tap, swipe, scroll, targeted typing, global actions), <span className="font-mono text-[#EDF1F5]">SkydiveWakeService</span> (“Hey Skydive”), and first-run permission onboarding.
              </p>
              <p>
                Push the ZIP to GitHub and Actions compiles <span className="font-mono text-[#EDF1F5]">app-debug.apk</span> for your Mobicel F51 (ARMv7).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void downloadAndroidZip()}
              disabled={packingZip}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#38BDF8] text-sm font-semibold text-[#06080B] hover:bg-[#7DD3FC]"
            >
              <Download className="h-4 w-4" />
              {packingZip ? 'Packing…' : 'Download Android ZIP'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
