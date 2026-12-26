import React, { useState } from 'react';
import { Copy, Download, Eye, History, Plus, RotateCcw, Save } from 'lucide-react';
import { StudioProjectFile } from '../core/types';

interface StudioViewProps {
  files: StudioProjectFile[];
  onUpdateFile: (fileId: string, nextContent: string) => void;
  onRestoreBackup: (fileId: string, index: number) => void;
  onGenerateFile: (prompt: string, kind: StudioProjectFile['kind']) => Promise<void>;
  isGenerating: boolean;
}

const KINDS: Array<{ id: StudioProjectFile['kind']; label: string }> = [
  { id: 'python', label: 'Python' },
  { id: 'web', label: 'Web tool' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'godot', label: 'Godot' },
  { id: 'note', label: 'Note' },
  { id: 'workflow', label: 'Workflow' },
];

export const StudioView: React.FC<StudioViewProps> = ({
  files,
  onUpdateFile,
  onRestoreBackup,
  onGenerateFile,
  isGenerating,
}) => {
  const [selectedId, setSelectedId] = useState<string>(files[0]?.id ?? '');
  const [draft, setDraft] = useState<string>(files[0]?.content ?? '');
  const [showPreview, setShowPreview] = useState(false);
  const [genPrompt, setGenPrompt] = useState('');
  const [genKind, setGenKind] = useState<StudioProjectFile['kind']>('python');
  const [notice, setNotice] = useState<string | null>(null);

  const selected = files.find((f) => f.id === selectedId) ?? files[0];

  const handleSelect = (file: StudioProjectFile) => {
    setSelectedId(file.id);
    setDraft(file.content);
    setShowPreview(file.kind === 'web');
    setNotice(null);
  };

  const handleSave = () => {
    if (!selected) return;
    onUpdateFile(selected.id, draft);
    setNotice('Saved with automatic backup snapshot.');
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(draft);
    setNotice('Copied to clipboard.');
  };

  const handleDownload = () => {
    if (!selected) return;
    const blob = new Blob([draft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selected.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genPrompt.trim() || isGenerating) return;
    await onGenerateFile(genPrompt.trim(), genKind);
    setGenPrompt('');
    setNotice('Generated new project file.');
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <header className="border-b border-[#1E2633] pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Creator Studio</h1>
        <p className="mt-1 text-sm text-[#98A3B3]">
          Create scripts, web tools, Kotlin scaffolds, and Godot files with automatic backups before edits.
        </p>
      </header>

      <form onSubmit={handleCreate} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <select
          aria-label="Artifact type"
          value={genKind}
          onChange={(e) => setGenKind(e.target.value as StudioProjectFile['kind'])}
          className="min-h-[44px] rounded-xl border border-[#1E2633] bg-[#0D1117] px-3 text-sm text-[#EDF1F5] focus:border-[#38BDF8] focus:outline-none"
        >
          {KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={genPrompt}
          onChange={(e) => setGenPrompt(e.target.value)}
          placeholder="Describe what to create, e.g. lightweight battery log parser"
          className="min-h-[44px] flex-1 rounded-xl border border-[#1E2633] bg-[#0D1117] px-4 text-sm text-[#EDF1F5] placeholder-[#6C7787] focus:border-[#38BDF8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!genPrompt.trim() || isGenerating}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#38BDF8] px-5 text-sm font-semibold text-[#06080B] hover:bg-[#7DD3FC] disabled:bg-[#1A2332] disabled:text-[#6C7787]"
        >
          <Plus className="h-4 w-4" />
          {isGenerating ? 'Creating…' : 'Create'}
        </button>
      </form>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-1">
          <p className="mb-2 text-xs font-medium text-[#6C7787]">Workspace files ({files.length})</p>
          {files.map((file) => {
            const active = selected?.id === file.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => handleSelect(file)}
                className={`flex min-h-[44px] w-full flex-col items-start rounded-xl px-3 py-2 text-left transition-colors ${
                  active ? 'bg-[#131B27] text-[#EDF1F5]' : 'text-[#98A3B3] hover:bg-[#0D1117] hover:text-[#EDF1F5]'
                }`}
              >
                <span className="w-full truncate font-mono text-xs font-medium">{file.name}</span>
                <span className="text-xs text-[#6C7787]">
                  {file.kind} · {file.backups.length} backup{file.backups.length === 1 ? '' : 's'}
                </span>
              </button>
            );
          })}
        </aside>

        {selected && (
          <section className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="font-mono text-sm font-medium text-[#EDF1F5]">{selected.name}</h2>
                {notice && <p className="mt-0.5 text-xs text-[#34D399]">{notice}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selected.kind === 'web' && (
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs font-medium text-[#EDF1F5] hover:bg-[#131922]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {showPreview ? 'Edit code' : 'Preview'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A2332] px-3 text-xs font-medium text-[#EDF1F5] hover:bg-[#243146]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save backup
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs font-medium text-[#98A3B3] hover:text-[#EDF1F5]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs font-medium text-[#98A3B3] hover:text-[#EDF1F5]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            </div>

            {showPreview && selected.kind === 'web' ? (
              <iframe
                title={`Preview of ${selected.name}`}
                sandbox="allow-scripts"
                srcDoc={draft}
                className="h-[380px] w-full rounded-xl border border-[#1E2633] bg-[#06080B]"
              />
            ) : (
              <textarea
                aria-label={`Editor for ${selected.name}`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                className="h-[380px] w-full resize-y rounded-xl border border-[#1E2633] bg-[#0D1117] p-4 font-mono text-xs leading-relaxed text-[#EDF1F5] focus:border-[#38BDF8] focus:outline-none"
              />
            )}

            {selected.backups.length > 0 && (
              <div className="mt-4 border-t border-[#1E2633] pt-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#98A3B3]">
                  <History className="h-3.5 w-3.5" />
                  Backups before edit
                </p>
                <div className="mt-2 space-y-1.5">
                  {selected.backups.map((b, idx) => (
                    <div key={`${b.timestamp}-${idx}`} className="flex items-center justify-between text-xs text-[#6C7787]">
                      <span className="tabular-nums">
                        {new Date(b.timestamp).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreBackup(selected.id, idx);
                          setDraft(b.content);
                          setNotice('Restored backup snapshot.');
                        }}
                        className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
