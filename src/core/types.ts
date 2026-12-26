export type AgentMode = 'command' | 'autonomous' | 'initiative';

export type PresenceState =
  | 'idle'
  | 'listening'
  | 'planning'
  | 'awaiting_approval'
  | 'working'
  | 'paused'
  | 'completed'
  | 'failed';

export type TaskStatus =
  | 'proposed'
  | 'awaiting_approval'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ActionCategory =
  | 'device_inspect'
  | 'app_launch'
  | 'ui_interact'
  | 'file_create'
  | 'file_delete'
  | 'app_install'
  | 'app_uninstall'
  | 'messaging'
  | 'purchase'
  | 'security_change'
  | 'shell_exec';

export type RiskLevel = 'low' | 'medium' | 'high';

export type GuardDecision = 'allow' | 'require_approval' | 'deny';

export interface ProposedAction {
  id: string;
  type: ActionCategory;
  target: string;
  summary: string;
  risk: RiskLevel;
  verified?: boolean;
  status: TaskStatus;
  retries: number;
  maxRetries: number;
  error?: string;
}

export interface AgentTask {
  id: string;
  goal: string;
  mode: AgentMode;
  status: TaskStatus;
  reasoningSummary: string;
  actions: ProposedAction[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mode?: AgentMode;
}

export interface StudioFileBackup {
  timestamp: string;
  content: string;
}

export interface StudioProjectFile {
  id: string;
  name: string;
  kind: 'python' | 'web' | 'kotlin' | 'godot' | 'note' | 'workflow';
  language: string;
  content: string;
  updatedAt: string;
  backups: StudioFileBackup[];
}

export interface MemoryItem {
  id: string;
  category: 'preference' | 'goal' | 'device' | 'routine';
  title: string;
  value: string;
  includeInAiContext: boolean;
  updatedAt: string;
}

export interface GuardPolicies {
  autoApproveLowRisk: boolean;
  allowAccessibility: boolean;
  allowScreenCapture: boolean;
  allowRoutineReplies: boolean;
  allowBackgroundWork: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actionType: string;
  target: string;
  decision: GuardDecision | 'approved_by_user' | 'denied_by_user' | 'emergency_stop';
  outcome: string;
}

export type ScreenId =
  | 'home'
  | 'conversation'
  | 'tasks'
  | 'studio'
  | 'phone'
  | 'projects'
  | 'memory'
  | 'guard'
  | 'settings';
