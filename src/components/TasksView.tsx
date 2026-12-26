import React, { useState } from 'react';
import { OctagonX, Pause, Play, ShieldAlert, Trash2 } from 'lucide-react';
import { AgentTask, ProposedAction, TaskStatus } from '../core/types';

interface TasksViewProps {
  tasks: AgentTask[];
  onTogglePause: (taskId: string) => void;
  onCancelTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onReviewAction: (task: AgentTask, action: ProposedAction) => void;
  onEmergencyStop: () => void;
}

const FILTERS: Array<{ id: 'all' | TaskStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'awaiting_approval', label: 'Awaiting approval' },
  { id: 'running', label: 'Running' },
  { id: 'paused', label: 'Paused' },
  { id: 'completed', label: 'Completed' },
];

function statusTone(status: TaskStatus): string {
  switch (status) {
    case 'completed':
      return 'text-[#34D399]';
    case 'awaiting_approval':
      return 'text-[#FBBF24]';
    case 'running':
      return 'text-[#38BDF8]';
    case 'failed':
    case 'cancelled':
      return 'text-[#F87171]';
    default:
      return 'text-[#98A3B3]';
  }
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  onTogglePause,
  onCancelTask,
  onDeleteTask,
  onReviewAction,
  onEmergencyStop,
}) => {
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const visible = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2633] pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">Tasks & History</h1>
          <p className="mt-1 text-sm text-[#98A3B3]">
            Persistent queue with verification states, retry limits, and user-visible reasoning summaries.
          </p>
        </div>
        <button
          type="button"
          onClick={onEmergencyStop}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#F87171]/40 px-4 py-2 text-sm font-medium text-[#F87171] transition-colors hover:bg-[#F87171]/10"
        >
          <OctagonX className="h-4 w-4" />
          Emergency stop
        </button>
      </header>

      <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Task filters">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              filter === f.id
                ? 'bg-[#1A2332] text-[#EDF1F5]'
                : 'text-[#98A3B3] hover:bg-[#0D1117] hover:text-[#EDF1F5]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-[#1E2633] bg-[#0D1117] px-6 py-12 text-center">
            <p className="text-sm text-[#98A3B3]">No tasks match this filter.</p>
          </div>
        ) : (
          visible.map((task) => (
            <article
              key={task.id}
              className="border-b border-[#1E2633] pb-6 last:border-b-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-[#EDF1F5]">{task.goal}</h2>
                  <p className="mt-1 text-xs text-[#98A3B3] tabular-nums">
                    <span className={`font-medium ${statusTone(task.status)}`}>
                      {task.status.replace('_', ' ')}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{task.mode}</span>
                    <span aria-hidden="true"> · </span>
                    <span>Updated {new Date(task.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {task.status !== 'completed' && task.status !== 'cancelled' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onTogglePause(task.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1E2633] px-3 py-1.5 text-xs font-medium text-[#EDF1F5] hover:bg-[#131922]"
                      >
                        {task.status === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                        {task.status === 'paused' ? 'Resume' : 'Pause'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCancelTask(task.id)}
                        className="min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-[#98A3B3] hover:bg-[#131922] hover:text-[#EDF1F5]"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task ${task.goal}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6C7787] hover:bg-[#131922] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#98A3B3]">
                {task.reasoningSummary}
              </p>

              <div className="mt-4 divide-y divide-[#1E2633]/70 border-t border-[#1E2633]/70">
                {task.actions.map((action) => (
                  <div
                    key={action.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[#EDF1F5]">{action.summary}</p>
                      <p className="mt-0.5 text-xs text-[#6C7787] tabular-nums">
                        <span className="font-mono">{action.type}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{action.target}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{action.risk} risk</span>
                        <span aria-hidden="true"> · </span>
                        <span className={statusTone(action.status)}>
                          {action.verified ? 'verified' : action.status.replace('_', ' ')}
                        </span>
                      </p>
                    </div>
                    {action.status === 'awaiting_approval' && (
                      <button
                        type="button"
                        onClick={() => onReviewAction(task, action)}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#FBBF24] px-3 py-1.5 text-xs font-semibold text-[#06080B] hover:bg-[#FCD34D]"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Review & approve
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
