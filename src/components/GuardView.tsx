import React from 'react';
import { OctagonX, ShieldCheck } from 'lucide-react';
import { AgentTask, AuditLogEntry, GuardPolicies, ProposedAction } from '../core/types';

interface GuardViewProps {
  policies: GuardPolicies;
  onUpdatePolicies: (patch: Partial<GuardPolicies>) => void;
  pendingApprovals: Array<{ task: AgentTask; action: ProposedAction }>;
  onReviewAction: (task: AgentTask, action: ProposedAction) => void;
  auditLog: AuditLogEntry[];
  onEmergencyStop: () => void;
}

export const GuardView: React.FC<GuardViewProps> = ({
  policies,
  onUpdatePolicies,
  pendingApprovals,
  onReviewAction,
  auditLog,
  onEmergencyStop,
}) => {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2633] pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#EDF1F5]">SKYDIVE Guard</h1>
          <p className="mt-1 text-sm text-[#98A3B3]">
            Permissions, confirmation gates, and immutable local action audit log.
          </p>
        </div>
        <button
          type="button"
          onClick={onEmergencyStop}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#F87171]/40 px-4 text-sm font-medium text-[#F87171] hover:bg-[#F87171]/10"
        >
          <OctagonX className="h-4 w-4" />
          Emergency stop
        </button>
      </header>

      <section className="mt-6">
        <h2 className="text-base font-semibold text-[#EDF1F5]">
          Pending approvals ({pendingApprovals.length})
        </h2>
        {pendingApprovals.length === 0 ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-[#34D399]">
            <ShieldCheck className="h-4 w-4" />
            All actions cleared.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#1E2633] border-y border-[#1E2633]">
            {pendingApprovals.map(({ task, action }) => (
              <div key={action.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-medium text-[#EDF1F5]">{action.summary}</p>
                  <p className="mt-0.5 text-xs text-[#98A3B3]">
                    <span className="font-mono text-[#FBBF24]">{action.type}</span>
                    <span aria-hidden="true"> · </span>
                    <span>Target: {action.target}</span>
                    <span aria-hidden="true"> · </span>
                    <span>Task: {task.goal}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onReviewAction(task, action)}
                  className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg bg-[#FBBF24] px-4 text-xs font-semibold text-[#06080B] hover:bg-[#FCD34D]"
                >
                  Inspect action
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#1E2633] bg-[#0D1117] px-4 py-3 text-sm text-[#EDF1F5]">
          <span>Auto-approve low-risk read actions</span>
          <input
            type="checkbox"
            checked={policies.autoApproveLowRisk}
            onChange={(e) => onUpdatePolicies({ autoApproveLowRisk: e.target.checked })}
            className="h-4 w-4 accent-[#38BDF8]"
          />
        </label>
        <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#1E2633] bg-[#0D1117] px-4 py-3 text-sm text-[#EDF1F5]">
          <span>Allow routine pre-approved replies</span>
          <input
            type="checkbox"
            checked={policies.allowRoutineReplies}
            onChange={(e) => onUpdatePolicies({ allowRoutineReplies: e.target.checked })}
            className="h-4 w-4 accent-[#38BDF8]"
          />
        </label>
        <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#1E2633] bg-[#0D1117] px-4 py-3 text-sm text-[#EDF1F5]">
          <span>Allow deferrable background work</span>
          <input
            type="checkbox"
            checked={policies.allowBackgroundWork}
            onChange={(e) => onUpdatePolicies({ allowBackgroundWork: e.target.checked })}
            className="h-4 w-4 accent-[#38BDF8]"
          />
        </label>
        <div className="flex min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[#1E2633] bg-[#0D1117] px-4 py-3 text-sm text-[#98A3B3]">
          <span>Arbitrary AI shell commands</span>
          <span className="font-medium text-[#F87171]">Always blocked</span>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-base font-semibold text-[#EDF1F5]">Local Audit Log</h2>
        <div className="mt-3 overflow-x-auto border-y border-[#1E2633]">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#1E2633] text-[#6C7787]">
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">Action</th>
                <th className="py-2.5 pr-4 font-medium">Target</th>
                <th className="py-2.5 pr-4 font-medium">Decision</th>
                <th className="py-2.5 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2633]/60 text-[#98A3B3]">
              {auditLog.slice(0, 20).map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-4 tabular-nums whitespace-nowrap">
                    {new Date(row.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[#EDF1F5] whitespace-nowrap">{row.actionType}</td>
                  <td className="py-2.5 pr-4">{row.target}</td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">{row.decision.replace(/_/g, ' ')}</td>
                  <td className="py-2.5">{row.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
