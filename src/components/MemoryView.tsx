import React, { useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { exportMemoryJson, parseMemoryImport } from '../core/skydiveEngine';
import { MemoryItem } from '../core/types';

interface MemoryViewProps {
  items: MemoryItem[];
  onAdd: (item: Omit<MemoryItem, 'id' | 'updatedAt'>) => void;
  onToggleContext: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: (items: MemoryItem[]) => void;
}

export const MemoryView: React.FC<MemoryViewProps> = ({
  items,
  onAdd,
  onToggleContext,
  onDelete,
  onImport,
}) => {
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('preference');
  const [includeInAiContext, setIncludeInAiContext] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !value.trim()) return;
    onAdd({
      category,
      title: title.trim(),
      value: value.trim(),
      includeInAiContext,
    });
    setTitle('');
    setValue('');
    setNotice('Saved to local browser storage.');
  };

  const handleExport = () => {
    const blob = new Blob([exportMemoryJson(items)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skydive-memory.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseMemoryImport(text);
    if (!parsed) {
      setNotice('Invalid memory JSON file.');
      return;
    }
    onImport(parsed);
    setNotice(`Imported ${parsed.length} items.`);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2633] pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Memory & Routines</h1>
          <p className="mt-1 text-sm text-[#98A3B3]">
            Stored locally. Only items you toggle on are included in AI planning requests.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs font-medium text-[#EDF1F5] hover:bg-[#131922]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs font-medium text-[#EDF1F5] hover:bg-[#131922]">
            <Upload className="h-3.5 w-3.5" />
            Import
            <input type="file" accept="application/json" onChange={handleImportFile} className="sr-only" />
          </label>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="mt-6 rounded-2xl border border-[#1E2633] bg-[#0D1117] p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[150px_1fr]">
          <select
            aria-label="Memory category"
            value={category}
            onChange={(e) => setCategory(e.target.value as MemoryItem['category'])}
            className="min-h-[42px] rounded-lg border border-[#1E2633] bg-[#06080B] px-3 text-sm text-[#EDF1F5]"
          >
            <option value="preference">Preference</option>
            <option value="goal">Goal</option>
            <option value="device">Device</option>
            <option value="routine">Routine</option>
          </select>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title, e.g. Low-data build preference"
            className="min-h-[42px] rounded-lg border border-[#1E2633] bg-[#06080B] px-3 text-sm text-[#EDF1F5] placeholder-[#6C7787]"
          />
        </div>
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Details to remember locally"
          rows={2}
          className="mt-3 w-full rounded-lg border border-[#1E2633] bg-[#06080B] p-3 text-sm text-[#EDF1F5] placeholder-[#6C7787]"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#98A3B3]">
            <input
              type="checkbox"
              checked={includeInAiContext}
              onChange={(e) => setIncludeInAiContext(e.target.checked)}
              className="h-4 w-4 accent-[#38BDF8]"
            />
            Share with AI planner requests
          </label>
          <button
            type="submit"
            disabled={!title.trim() || !value.trim()}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#38BDF8] px-4 text-xs font-semibold text-[#06080B] hover:bg-[#7DD3FC] disabled:bg-[#1A2332] disabled:text-[#6C7787]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add item
          </button>
        </div>
        {notice && <p className="mt-2 text-xs text-[#34D399]">{notice}</p>}
      </form>

      <div className="mt-6 divide-y divide-[#1E2633] border-y border-[#1E2633]">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6C7787]">No stored memory items.</p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#EDF1F5]">{item.title}</p>
                <p className="mt-1 text-sm text-[#98A3B3]">{item.value}</p>
                <p className="mt-1 text-xs text-[#6C7787]">
                  {item.category} · {item.includeInAiContext ? 'Shared with planner' : 'Local only'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggleContext(item.id)}
                  className="min-h-[36px] whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs text-[#98A3B3] hover:text-[#EDF1F5]"
                >
                  {item.includeInAiContext ? 'Keep local' : 'Include in AI'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`Delete memory ${item.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6C7787] hover:text-[#F87171]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
