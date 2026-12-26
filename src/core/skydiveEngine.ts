import {
  ActionCategory,
  AgentTask,
  AuditLogEntry,
  GuardDecision,
  GuardPolicies,
  MemoryItem,
  PresenceState,
  ProposedAction,
  StudioProjectFile,
  TaskStatus,
} from './types';

export const ALLOWED_ACTION_CATEGORIES: ReadonlySet<ActionCategory> = new Set([
  'device_inspect',
  'app_launch',
  'ui_interact',
  'file_create',
  'file_delete',
  'app_install',
  'app_uninstall',
  'messaging',
  'purchase',
  'security_change',
]);

export const ALWAYS_CONFIRM_CATEGORIES: ReadonlySet<ActionCategory> = new Set([
  'file_delete',
  'app_install',
  'app_uninstall',
  'messaging',
  'purchase',
  'security_change',
]);

export const FORBIDDEN_CATEGORIES: ReadonlySet<string> = new Set([
  'shell_exec',
  'root_command',
  'bypass_permission',
  'silent_record',
]);

export function validateActionSchema(raw: unknown): ProposedAction | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const type = typeof candidate.type === 'string' ? candidate.type.trim() : '';
  const target = typeof candidate.target === 'string' ? candidate.target.trim() : '';
  const summary = typeof candidate.summary === 'string' ? candidate.summary.trim() : '';
  const risk = candidate.risk;

  if (!type || !target || !summary) return null;
  if (FORBIDDEN_CATEGORIES.has(type)) return null;
  if (!ALLOWED_ACTION_CATEGORIES.has(type as ActionCategory)) return null;
  if (risk !== 'low' && risk !== 'medium' && risk !== 'high') return null;

  return {
    id:
      typeof candidate.id === 'string' && candidate.id.trim()
        ? candidate.id.trim()
        : `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: type as ActionCategory,
    target: target.slice(0, 180),
    summary: summary.slice(0, 260),
    risk,
    verified: false,
    status: 'proposed',
    retries: 0,
    maxRetries: 2,
  };
}

export function evaluateGuardPolicy(
  action: { type: string; risk: 'low' | 'medium' | 'high' },
  policies: GuardPolicies
): GuardDecision {
  if (FORBIDDEN_CATEGORIES.has(action.type)) return 'deny';
  if (!ALLOWED_ACTION_CATEGORIES.has(action.type as ActionCategory)) return 'deny';

  if (action.type === 'ui_interact' && !policies.allowAccessibility) {
    return 'require_approval';
  }
  if (action.type === 'messaging' && policies.allowRoutineReplies && action.risk === 'low') {
    return 'allow';
  }
  if (ALWAYS_CONFIRM_CATEGORIES.has(action.type as ActionCategory) || action.risk === 'high') {
    return 'require_approval';
  }
  if (policies.autoApproveLowRisk && action.risk === 'low') {
    return 'allow';
  }
  return 'require_approval';
}

export function deriveTaskStatus(actions: ProposedAction[]): TaskStatus {
  if (actions.length === 0) return 'proposed';
  if (actions.every((a) => a.status === 'completed')) return 'completed';
  if (actions.every((a) => a.status === 'cancelled')) return 'cancelled';
  if (actions.some((a) => a.status === 'running')) return 'running';
  if (actions.some((a) => a.status === 'awaiting_approval')) return 'awaiting_approval';
  if (actions.some((a) => a.status === 'paused')) return 'paused';
  if (actions.some((a) => a.status === 'failed')) return 'failed';
  return 'proposed';
}

export function applyActionDecision(
  task: AgentTask,
  actionId: string,
  approved: boolean,
  nowIso: string = new Date().toISOString()
): AgentTask {
  const actions = task.actions.map((action) => {
    if (action.id !== actionId) return action;
    if (approved) {
      return { ...action, status: 'completed' as TaskStatus, verified: true, error: undefined };
    }
    return { ...action, status: 'cancelled' as TaskStatus, verified: false, error: 'Denied by SKYDIVE Guard' };
  });

  return {
    ...task,
    actions,
    status: deriveTaskStatus(actions),
    updatedAt: nowIso,
  };
}

export function applyEmergencyStop(
  tasks: AgentTask[],
  nowIso: string = new Date().toISOString()
): { tasks: AgentTask[]; stoppedCount: number } {
  let stoppedCount = 0;
  const updated = tasks.map((task) => {
    if (task.status === 'completed' || task.status === 'cancelled' || task.status === 'failed') {
      return task;
    }
    stoppedCount += 1;
    const actions = task.actions.map((action) =>
      action.status === 'completed' || action.status === 'cancelled'
        ? action
        : { ...action, status: 'paused' as TaskStatus }
    );
    return {
      ...task,
      status: 'paused' as TaskStatus,
      actions,
      updatedAt: nowIso,
    };
  });
  return { tasks: updated, stoppedCount };
}

export function toggleTaskPause(
  task: AgentTask,
  nowIso: string = new Date().toISOString()
): AgentTask {
  if (task.status === 'completed' || task.status === 'cancelled') return task;
  if (task.status !== 'paused') {
    const actions = task.actions.map((action) => {
      if (action.status === 'completed' || action.status === 'cancelled' || action.status === 'awaiting_approval') {
        return action;
      }
      return { ...action, status: 'paused' as TaskStatus };
    });
    return {
      ...task,
      status: 'paused',
      actions,
      updatedAt: nowIso,
    };
  }
  const hasAwaiting = task.actions.some((a) => a.status === 'awaiting_approval');
  const actions = task.actions.map((action) => {
    if (action.status === 'paused') {
      return { ...action, status: 'running' as TaskStatus };
    }
    return action;
  });
  return {
    ...task,
    status: hasAwaiting ? 'awaiting_approval' : 'running',
    actions,
    updatedAt: nowIso,
  };
}

export function updateStudioFileWithBackup(
  file: StudioProjectFile,
  nextContent: string,
  nowIso: string = new Date().toISOString()
): StudioProjectFile {
  if (file.content === nextContent) return file;
  const nextBackups = [
    { timestamp: nowIso, content: file.content },
    ...file.backups,
  ].slice(0, 10);
  return {
    ...file,
    content: nextContent,
    updatedAt: nowIso,
    backups: nextBackups,
  };
}

export function derivePresenceState(
  tasks: AgentTask[],
  isListening: boolean,
  isPlanning: boolean,
  emergencyStopped: boolean
): PresenceState {
  if (emergencyStopped) return 'paused';
  if (isListening) return 'listening';
  if (isPlanning) return 'planning';
  if (tasks.some((t) => t.status === 'awaiting_approval')) return 'awaiting_approval';
  if (tasks.some((t) => t.status === 'running')) return 'working';
  if (tasks.some((t) => t.status === 'failed')) return 'failed';
  if (tasks.length > 0 && tasks[0].status === 'completed') return 'completed';
  return 'idle';
}

export function createAuditEntry(
  actionType: string,
  target: string,
  decision: AuditLogEntry['decision'],
  outcome: string
): AuditLogEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actionType,
    target,
    decision,
    outcome,
  };
}

export function exportMemoryJson(items: MemoryItem[]): string {
  return JSON.stringify(
    {
      schema: 'skydive-memory-v1',
      exportedAt: new Date().toISOString(),
      items,
    },
    null,
    2
  );
}

export function parseMemoryImport(rawJson: string): MemoryItem[] | null {
  try {
    const parsed = JSON.parse(rawJson) as { items?: unknown };
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : null;
    if (!list) return null;
    const valid: MemoryItem[] = [];
    for (const row of list) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const cat = r.category;
      if (cat !== 'preference' && cat !== 'goal' && cat !== 'device' && cat !== 'routine') continue;
      if (typeof r.title !== 'string' || !r.title.trim()) continue;
      if (typeof r.value !== 'string' || !r.value.trim()) continue;
      valid.push({
        id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `mem-${Date.now()}-${valid.length}`,
        category: cat,
        title: r.title.trim().slice(0, 100),
        value: r.value.trim().slice(0, 500),
        includeInAiContext: Boolean(r.includeInAiContext),
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
      });
    }
    return valid;
  } catch {
    return null;
  }
}
