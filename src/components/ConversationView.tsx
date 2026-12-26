import React, { useState } from 'react';
import { ArrowUp, Mic, MicOff, Square, Volume2 } from 'lucide-react';
import { AgentMode, ChatMessage } from '../core/types';

interface ConversationViewProps {
  messages: ChatMessage[];
  mode: AgentMode;
  isSending: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  speechSupported: boolean;
  ttsSupported: boolean;
  onSend: (text: string) => Promise<void>;
  onToggleListen: () => void;
  onSpeak: (text: string) => void;
  onStopSpeaking: () => void;
}

export const ConversationView: React.FC<ConversationViewProps> = ({
  messages,
  mode,
  isSending,
  isListening,
  isSpeaking,
  speechSupported,
  ttsSupported,
  onSend,
  onToggleListen,
  onSpeak,
  onStopSpeaking,
}) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    await onSend(trimmed);
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2633] pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Conversation & Voice</h1>
          <p className="mt-1 text-sm text-[#98A3B3]">
            Wake phrase target: “Hey Skydive” · Push-to-talk fallback active in browser
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#98A3B3]">
          <span>Mic: {isListening ? 'Active' : speechSupported ? 'Ready' : 'Unavailable'}</span>
          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 py-1 text-xs font-medium text-[#EDF1F5] hover:bg-[#131922]"
            >
              <Square className="h-3 w-3" />
              Stop speech
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto py-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="mb-1 flex items-center gap-2 text-xs text-[#6C7787]">
              <span>{msg.role === 'user' ? 'You' : 'SKYDIVE'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#162130] text-[#EDF1F5]'
                  : 'border border-[#1E2633] bg-[#0D1117] text-[#EDF1F5]'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.text}</p>
              {msg.role === 'assistant' && ttsSupported && (
                <button
                  type="button"
                  onClick={() => onSpeak(msg.text)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#98A3B3] hover:text-[#38BDF8]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Read aloud
                </button>
              )}
            </div>
          </div>
        ))}
        {isSending && (
          <div className="text-sm text-[#38BDF8]">Thinking via {mode} mode…</div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-[#1E2633] pt-4">
        <div className="flex items-center gap-2 rounded-2xl border border-[#1E2633] bg-[#0D1117] p-2 focus-within:border-[#38BDF8]/60">
          <button
            type="button"
            onClick={onToggleListen}
            aria-label={isListening ? 'Stop microphone' : 'Start push-to-talk'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
              isListening
                ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                : 'text-[#98A3B3] hover:bg-[#161E29] hover:text-[#EDF1F5]'
            }`}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>
          <label htmlFor="chat-input" className="sr-only">
            Message SKYDIVE
          </label>
          <input
            id="chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask a question or give a direct instruction"
            className="min-h-[44px] w-full bg-transparent px-2 text-sm text-[#EDF1F5] placeholder-[#6C7787] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSending}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8] text-[#06080B] hover:bg-[#7DD3FC] disabled:bg-[#1A2332] disabled:text-[#6C7787]"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-xs text-[#6C7787]">
          Always-on background microphone listening is restricted by Android OS policies and privacy indicators. Voice stays off until you enable it.
        </p>
      </form>
    </div>
  );
};
