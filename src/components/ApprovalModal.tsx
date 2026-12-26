import React from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { AgentTask, ProposedAction } from '../core/types';

interface ApprovalModalProps {
  task: AgentTask;
  action: ProposedAction;
  onApprove: () => void;
  onDeny: () => void;
  onClose: () => void;
}

export const ApprovalModal: React.FC<ApprovalModalProps> = ({
  task,
  action,
  onApprove,
  onDeny,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="approval-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#1E2633] bg-[#0D1117] p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 text-[#FBBF24]">
            <ShieldAlert className="h-5 w-5" />
            <h2 id="approval-modal-title" className="text-base font-semibold text-[#EDF1F5]">
              Confirm sensitive action
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close approval dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#98A3B3] hover:bg-[#1A2332] hover:text-[#EDF1F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#98A3B3]">
          SKYDIVE Guard paused execution for explicit approval before continuing.
        </p>

        <dl className="mt-4 space-y-2 border-y border-[#1E2633] py-4 text-xs">
          <div className="flex justify-between gap-4">
            <dt className="text-[#6C7787]">Action type</dt>
            <dd className="font-mono text-[#EDF1F5]">{action.type}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6C7787]">Target</dt>
            <dd className="text-right text-[#EDF1F5]">{action.target}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6C7787]">Risk level</dt>
            <dd className="font-medium text-[#FBBF24]">{action.risk}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6C7787]">Parent goal</dt>
            <dd className="text-right text-[#98A3B3]">{task.goal}</dd>
          </div>
        </dl>

        <p className="mt-3 text-sm text-[#EDF1F5]">{action.summary}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onDeny}
            className="min-h-[42px] rounded-xl border border-[#1E2633] px-4 text-sm font-medium text-[#EDF1F5] hover:bg-[#1A2332]"
          >
            Deny
          </button>
          <button
            type="button"
            onClick={onApprove}
            className="min-h-[42px] rounded-xl bg-[#38BDF8] px-5 text-sm font-semibold text-[#06080B] hover:bg-[#7DD3FC]"
          >
            Approve action
          </button>
        </div>
      </div>
    </div>
  );
};
