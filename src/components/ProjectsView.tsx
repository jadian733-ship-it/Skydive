import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Copy, Download, FolderGit2 } from 'lucide-react';

interface AndroidFile {
  path: string;
  content: string;
  size: number;
}

interface ProjectsViewProps {
  onDelegateGoal: (goal: string) => Promise<void>;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({ onDelegateGoal }) => {
  const [files, setFiles] = useState<AndroidFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/android-files')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ files: AndroidFile[] }>;
      })
      .then((data) => {
        if (!active) return;
        setFiles(data.files || []);
        const preferred =
          data.files.find((f) => f.path.endsWith('build-apk.yml')) ??
          data.files.find((f) => f.path.endsWith('MainActivity.kt')) ??
          data.files[0];
        setSelectedPath(preferred?.path ?? '');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load Android project files.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeFile = files.find((f) => f.path === selectedPath);

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    for (const file of files) {
      zip.file(file.path, file.content);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skydive-android-phase1.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2633] pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Projects & Dev Operator</h1>
          <p className="mt-1 text-sm text-[#98A3B3]">
            Native Kotlin/Jetpack Compose source under android-skydive · ARMv7 + GitHub Actions APK pipeline.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={files.length === 0}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#38BDF8] px-4 text-sm font-semibold text-[#06080B] hover:bg-[#7DD3FC] disabled:bg-[#1A2332] disabled:text-[#6C7787]"
        >
          <Download className="h-4 w-4" />
          Download Android ZIP
        </button>
      </header>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2633] bg-[#0D1117] px-4 py-3 text-xs text-[#98A3B3]">
        <span className="inline-flex items-center gap-2">
          <FolderGit2 className="h-4 w-4 text-[#38BDF8]" />
          Cloud APK compilation runs via <span className="font-mono text-[#EDF1F5]">.github/workflows/build-apk.yml</span> (this web container has no Android SDK or JDK installed).
        </span>
        <button
          type="button"
          onClick={() =>
            onDelegateGoal('Continue Godot 2D player movement task in Development Operator mode with human approval gates')
          }
          className="whitespace-nowrap font-medium text-[#38BDF8] hover:text-[#7DD3FC]"
        >
          Plan Godot operator flow
        </button>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-[#98A3B3]">Loading native Android source files…</p>
      ) : error ? (
        <p className="mt-8 text-sm text-[#F87171]">Error: {error}</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[290px_1fr]">
          <aside className="max-h-[520px] space-y-0.5 overflow-y-auto pr-1">
            <p className="mb-2 text-xs font-medium text-[#6C7787] tabular-nums">
              {files.length} source files
            </p>
            {files.map((file) => {
              const selected = file.path === selectedPath;
              const slashIdx = file.path.lastIndexOf('/');
              const fileName = slashIdx >= 0 ? file.path.slice(slashIdx + 1) : file.path;
              const dirName = slashIdx >= 0 ? file.path.slice(0, slashIdx) : 'root';
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-[#131B27] text-[#38BDF8]'
                      : 'text-[#EDF1F5] hover:bg-[#0D1117]'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-xs font-medium">{fileName}</span>
                    <span className="block truncate font-mono text-[10px] text-[#6C7787]">{dirName}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#6C7787] tabular-nums">
                    {(file.size / 1024).toFixed(1)}k
                  </span>
                </button>
              );
            })}
          </aside>

          {activeFile && (
            <section className="min-w-0">
              <div className="flex items-center justify-between gap-3 pb-2">
                <h2 className="truncate font-mono text-xs font-medium text-[#EDF1F5]">
                  android-skydive/{activeFile.path}
                </h2>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 text-xs text-[#98A3B3] hover:text-[#EDF1F5]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="max-h-[480px] overflow-auto rounded-xl border border-[#1E2633] bg-[#0D1117] p-4 font-mono text-xs leading-relaxed text-[#EDF1F5]">
                <code>{activeFile.content}</code>
              </pre>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
