import React, { useState } from 'react';
import { ArrowUp, ChevronDown, ChevronUp, Mic, MicOff, OctagonX } from 'lucide-react';
import { AgentMode, AgentTask, PresenceState, ScreenId } from '../core/types';
import { getPresenceColorClass, getPresenceLabel, PresenceOrb } from './PresenceOrb';

interface HomeViewProps {
  presence: PresenceState;
  mode: AgentMode;
  onModeChange: (mode: AgentMode) => void;
  onSubmitGoal: (text: string) => Promise<void>;
  isPlanning: boolean;
  isListening: boolean;
  speechSupported: boolean;
  onToggleListen: () => void;
  activeTasks: AgentTask[];
  errorMessage: string | null;
  onClearError: () => void;
  onNavigate: (screen: ScreenId) => void;
  onEmergencyStop: () => void;
}

const MODE_LABELS: Array<{ id: AgentMode; label: string; hint: string }> = [
  { id: 'command', label: 'Command', hint: 'Direct single instruction' },
  { id: 'autonomous', label: 'Autonomous', hint: 'Plans and verifies permitted steps' },
  { id: 'initiative', label: 'Initiative', hint: 'Suggests pre-authorized work only' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  presence,
  mode,
  onModeChange,
  onSubmitGoal,
  isPlanning,
  isListening,
  speechSupported,
  onToggleListen,
  activeTasks,
  errorMessage,
  onClearError,
  onNavigate,
  onEmergencyStop,
}) => {
  const [input, setInput] = useState('');
  const [activityOpen, setActivityOpen] = useState(false);

  const awaitingCount = activeTasks.filter((t) => t.status === 'awaiting_approval').length;
  const activeCount = activeTasks.filter((t) => t.status === 'running' || t.status === 'awaiting_approval' || t.status === 'paused').length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isPlanning) return;
    setInput('');
    await onSubmitGoal(trimmed);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:py-16">
      <div className="flex flex-col items-center text-center">
        <PresenceOrb state={presence} size="lg" />

        <p className={`mt-5 text-sm font-medium ${getPresenceColorClass(presence)}`}>
          {getPresenceLabel(presence)}
        </p>

        <h1 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight text-[#EDF1F5] sm:text-4xl">
          What should SKYDIVE handle?
        </h1>

        <p className="mt-2 text-sm text-[#98A3B3]">
          Mobicel F51 · ARMv7 32-bit target · {MODE_LABELS.find((m) => m.id === mode)?.hint}
        </p>
      </div>

      {/* Mode segmented control */}
      <div className="mt-8 flex justify-center">
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-[#1E2633] bg-[#0D1117] p-1"
          role="group"
          aria-label="Agent mode"
        >
          {MODE_LABELS.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#1A2332] text-[#EDF1F5]'
                    : 'text-[#98A3B3] hover:text-[#EDF1F5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Single obvious command & voice input */}
      <form onSubmit={handleSubmit} className="mt-6">
        <div className="flex items-center gap-2 rounded-2xl border border-[#1E2633] bg-[#0D1117] p-2 transition-colors focus-within:border-[#38BDF8]/60">
          <button
            type="button"
            onClick={onToggleListen}
            aria-label={isListening ? 'Stop listening' : 'Speak command'}
            title={speechSupported ? 'Push to talk' : 'Speech recognition unavailable in this browser'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
              isListening
                ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                : 'text-[#98A3B3] hover:bg-[#161E29] hover:text-[#EDF1F5]'
            }`}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <label htmlFor="skydive-home-input" className="sr-only">
            Enter a command or goal
          </label>
          <input
            id="skydive-home-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'autonomous'
                ? 'Delegate a multi-step goal, e.g. Prepare phone for Android dev'
                : 'Speak or enter an instruction'
            }
            className="min-h-[44px] w-full bg-transparent px-2 text-base text-[#EDF1F5] placeholder-[#6C7787] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!input.trim() || isPlanning}
            aria-label="Send command"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8] text-[#06080B] transition-colors hover:bg-[#7DD3FC] disabled:cursor-not-allowed disabled:bg-[#1A2332] disabled:text-[#6C7787]"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#98A3B3]">
          <button
            type="button"
            onClick={() => setInput('Prepare my phone for Android development')}
            className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-[#EDF1F5] hover:underline"
          >
            Prepare phone for Android dev
          </button>
          <span aria-hidden="true" className="text-[#334055]">·</span>
          <button
            type="button"
            onClick={() => setInput('Audit storage and low-RAM apps on Mobicel F51')}
            className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-[#EDF1F5] hover:underline"
          >
            Audit low-RAM headroom
          </button>
          <span aria-hidden="true" className="text-[#334055]">·</span>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="whitespace-nowrap shrink-0 underline-offset-4 hover:text-[#EDF1F5] hover:underline"
          >
            Inspect Android Kotlin source
          </button>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-[#F87171]/30 bg-[#F87171]/10 px-4 py-3 text-sm text-[#EDF1F5]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onClearError}
            className="shrink-0 whitespace-nowrap text-xs font-medium text-[#F87171] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Compact expandable live activity view */}
      <div className="mt-10 border-t border-[#1E2633] pt-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActivityOpen((v) => !v)}
            aria-expanded={activityOpen}
            className="flex min-h-[40px] items-center gap-2 text-sm text-[#98A3B3] hover:text-[#EDF1F5]"
          >
            <span className="tabular-nums">
              {activeCount} active task{activeCount === 1 ? '' : 's'}
              {awaitingCount > 0 ? ` · ${awaitingCount} awaiting approval` : ''}
            </span>
            {activityOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onEmergencyStop}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-[#F87171] transition-colors hover:bg-[#F87171]/10"
            >
              <OctagonX className="h-3.5 w-3.5" />
              Stop all
            </button>
          )}
        </div>

        {activityOpen && (
          <div className="mt-3 space-y-2">
            {activeTasks.length === 0 ? (
              <p className="text-sm text-[#6C7787]">No tasks queued yet.</p>
            ) : (
              activeTasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-4 border-b border-[#1E2633]/60 py-2.5 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#EDF1F5]">{task.goal}</p>
                    <p className="mt-0.5 text-xs text-[#98A3B3]">
                      {task.status.replace('_', ' ')} · {task.mode} · {task.actions.length} step
                      {task.actions.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(task.status === 'awaiting_approval' ? 'guard' : 'tasks')}
                    className="shrink-0 whitespace-nowrap text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC]"
                  >
                    {task.status === 'awaiting_approval' ? 'Review' : 'Open'}
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
