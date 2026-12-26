import React, { useEffect, useState } from 'react';
import { GuardPolicies } from '../core/types';

interface SettingsViewProps {
  policies: GuardPolicies;
  onUpdatePolicies: (patch: Partial<GuardPolicies>) => void;
  speechSupported: boolean;
  ttsSupported: boolean;
}

const PHASES = [
  { phase: 'Phase 1', title: 'Native Android project, OLED hybrid UI, diagnostics', state: 'Scaffolded + ready for CI build' },
  { phase: 'Phase 2', title: 'AI provider abstraction & live planner/chat', state: 'Live in web via server-side Gemini; Puter OAuth pending' },
  { phase: 'Phase 3', title: 'Task planner, strict schemas, Guard, local memory', state: 'Implemented + unit-tested' },
  { phase: 'Phase 4', title: 'OmniShizuku / Shizuku integration', state: 'Planned (not root access)' },
  { phase: 'Phase 5', title: 'AccessibilityService & MediaProjection capture', state: 'Service scaffolded; device testing pending' },
  { phase: 'Phase 6', title: 'Voice interface & push-to-talk fallback', state: 'Browser Web Speech live; wake-word model pending' },
  { phase: 'Phase 7', title: 'Creator Studio & backup snapshots', state: 'Implemented in web workspace' },
  { phase: 'Phase 8', title: 'Development Operator workflows', state: 'Planner wired; Android cross-app execution pending' },
  { phase: 'Phase 9', title: 'Recovery assistant & WorkManager jobs', state: 'Checklist + manifest config ready' },
  { phase: 'Phase 10', title: 'ARMv7 device verification & APK release', state: 'Requires GitHub Actions + physical Mobicel F51' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  policies,
  onUpdatePolicies,
  speechSupported,
  ttsSupported,
}) => {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [androidCount, setAndroidCount] = useState<number>(0);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { aiConfigured?: boolean }) => setAiConfigured(Boolean(d.aiConfigured)))
      .catch(() => setAiConfigured(false));
    fetch('/api/android-files')
      .then((r) => r.json())
      .then((d: { count?: number }) => setAndroidCount(d.count ?? 0))
      .catch(() => setAndroidCount(0));
  }, []);

  const navInfo = typeof navigator !== 'undefined' ? navigator : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <header className="border-b border-[#1E2633] pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Settings & Diagnostics</h1>
        <p className="mt-1 text-sm text-[#98A3B3]">
          Runtime environment detection, quiet hours, and honest verification status.
        </p>
      </header>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#1E2633] bg-[#0D1117] p-5">
          <h2 className="text-sm font-semibold text-[#EDF1F5]">Detected Runtime</h2>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#6C7787]">Server AI route</dt>
              <dd className={aiConfigured ? 'text-[#34D399]' : 'text-[#FBBF24]'}>
                {aiConfigured === null ? 'Checking…' : aiConfigured ? 'Connected (gemini-helium)' : 'Key missing'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6C7787]">Android Kotlin files</dt>
              <dd className="tabular-nums text-[#EDF1F5]">{androidCount}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6C7787]">Browser SpeechRecognition</dt>
              <dd className="text-[#EDF1F5]">{speechSupported ? 'Available' : 'Unavailable (text fallback)'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6C7787]">Browser SpeechSynthesis</dt>
              <dd className="text-[#EDF1F5]">{ttsSupported ? 'Available' : 'Unavailable'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6C7787]">Online state</dt>
              <dd className="text-[#EDF1F5]">{navInfo?.onLine ? 'Online' : 'Offline'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6C7787]">Target Android ABI</dt>
              <dd className="font-mono text-[#EDF1F5]">armeabi-v7a (32-bit)</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-[#1E2633] bg-[#0D1117] p-5">
          <h2 className="text-sm font-semibold text-[#EDF1F5]">Quiet Hours & Background Limits</h2>
          <label className="mt-3 flex min-h-[38px] cursor-pointer items-center justify-between text-sm text-[#EDF1F5]">
            <span>Enable quiet hours</span>
            <input
              type="checkbox"
              checked={policies.quietHoursEnabled}
              onChange={(e) => onUpdatePolicies({ quietHoursEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#38BDF8]"
            />
          </label>
          <div className="mt-2 flex items-center gap-3 text-xs text-[#98A3B3]">
            <input
              aria-label="Quiet hours start"
              type="time"
              value={policies.quietHoursStart}
              onChange={(e) => onUpdatePolicies({ quietHoursStart: e.target.value })}
              className="rounded-lg border border-[#1E2633] bg-[#06080B] px-2.5 py-1.5 text-[#EDF1F5] tabular-nums"
            />
            <span>to</span>
            <input
              aria-label="Quiet hours end"
              type="time"
              value={policies.quietHoursEnd}
              onChange={(e) => onUpdatePolicies({ quietHoursEnd: e.target.value })}
              className="rounded-lg border border-[#1E2633] bg-[#06080B] px-2.5 py-1.5 text-[#EDF1F5] tabular-nums"
            />
          </div>
          <p className="mt-3 text-xs text-[#6C7787]">
            Android Doze and battery savers may delay or pause background WorkManager jobs. Uninterrupted always-on execution is never guaranteed.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-base font-semibold text-[#EDF1F5]">Honest Build & Phase Report</h2>
        <div className="mt-3 divide-y divide-[#1E2633] border-y border-[#1E2633]">
          {PHASES.map((item) => (
            <div key={item.phase} className="grid grid-cols-1 gap-1 py-3 text-sm sm:grid-cols-[90px_1fr_240px]">
              <span className="font-mono text-xs text-[#6C7787]">{item.phase}</span>
              <span className="text-[#EDF1F5]">{item.title}</span>
              <span className="text-xs text-[#98A3B3] sm:text-right">{item.state}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
