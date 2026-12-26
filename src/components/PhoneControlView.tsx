import React, { useState } from 'react';
import { GuardPolicies } from '../core/types';

interface PhoneControlViewProps {
  policies: GuardPolicies;
  onUpdatePolicies: (patch: Partial<GuardPolicies>) => void;
  onDelegateGoal: (goal: string) => Promise<void>;
}

const CAPABILITIES = [
  {
    name: 'Inspect installed apps & launch',
    mechanism: 'PackageManager / Intents',
    status: 'Supported on Android',
    boundary: 'Standard OS query visibility rules apply on Android 11+.',
  },
  {
    name: 'Read UI labels & tap/scroll',
    mechanism: 'AccessibilityService',
    status: 'Requires manual Settings toggle',
    boundary: 'Blocked on banking apps, secure surfaces, and OS permission dialogs.',
  },
  {
    name: 'Screen capture & analysis',
    mechanism: 'MediaProjection',
    status: 'Requires per-session OS consent',
    boundary: 'Android displays a visible capture indicator during screen sharing.',
  },
  {
    name: 'Elevated supported operations',
    mechanism: 'Shizuku / OmniShizuku API',
    status: 'Optional user-started service',
    boundary: 'Shizuku grants ADB-level APIs only — it is NOT root access.',
  },
  {
    name: 'App recovery & uninstall flow',
    mechanism: 'Settings deep-link & Intent',
    status: 'Confirmation required',
    boundary: 'Never clears data, force-stops, or uninstalls without explicit approval.',
  },
];

export const PhoneControlView: React.FC<PhoneControlViewProps> = ({
  policies,
  onUpdatePolicies,
  onDelegateGoal,
}) => {
  const [message, setMessage] = useState<string | null>(null);

  const handleQueue = async (goal: string) => {
    setMessage(`Queued plan: ${goal}`);
    await onDelegateGoal(goal);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <header className="border-b border-[#1E2633] pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Phone Control & Recovery</h1>
        <p className="mt-1 text-sm text-[#98A3B3]">
          Honest capability matrix for Mobicel F51 (ARMv7). Browser previews cannot directly control Android hardware.
        </p>
      </header>

      {message && (
        <p className="mt-4 text-sm text-[#38BDF8]">{message}</p>
      )}

      <section className="mt-6">
        <h2 className="text-base font-semibold text-[#EDF1F5]">Supported Android Mechanisms</h2>
        <div className="mt-3 divide-y divide-[#1E2633] border-y border-[#1E2633]">
          {CAPABILITIES.map((cap) => (
            <div key={cap.name} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="text-sm font-medium text-[#EDF1F5]">{cap.name}</p>
                <p className="mt-0.5 font-mono text-xs text-[#6C7787]">{cap.mechanism}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#38BDF8]">{cap.status}</p>
                <p className="mt-0.5 text-xs text-[#98A3B3]">{cap.boundary}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#1E2633] bg-[#0D1117] p-5">
          <h3 className="text-sm font-semibold text-[#EDF1F5]">Permission Gates</h3>
          <p className="mt-1 text-xs text-[#98A3B3]">
            Configure which device channels SKYDIVE may request in its task planner.
          </p>
          <div className="mt-4 space-y-3">
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 text-sm text-[#EDF1F5]">
              <span>Allow Accessibility actions</span>
              <input
                type="checkbox"
                checked={policies.allowAccessibility}
                onChange={(e) => onUpdatePolicies({ allowAccessibility: e.target.checked })}
                className="h-4 w-4 accent-[#38BDF8]"
              />
            </label>
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 text-sm text-[#EDF1F5]">
              <span>Allow MediaProjection requests</span>
              <input
                type="checkbox"
                checked={policies.allowScreenCapture}
                onChange={(e) => onUpdatePolicies({ allowScreenCapture: e.target.checked })}
                className="h-4 w-4 accent-[#38BDF8]"
              />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1E2633] bg-[#0D1117] p-5">
          <h3 className="text-sm font-semibold text-[#EDF1F5]">Recovery Assistant Actions</h3>
          <p className="mt-1 text-xs text-[#98A3B3]">
            Generate safe inspection and recovery checklists before modifying apps or storage.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleQueue('Identify recent crashing apps and check storage pressure on Mobicel F51')}
              className="min-h-[42px] rounded-xl border border-[#1E2633] px-4 py-2 text-left text-sm text-[#EDF1F5] hover:bg-[#131922]"
            >
              Diagnose crashes & storage pressure
            </button>
            <button
              type="button"
              onClick={() => handleQueue('Guide safe uninstall flow for unused heavy apps')}
              className="min-h-[42px] rounded-xl border border-[#1E2633] px-4 py-2 text-left text-sm text-[#EDF1F5] hover:bg-[#131922]"
            >
              Prepare safe uninstall checklist
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
