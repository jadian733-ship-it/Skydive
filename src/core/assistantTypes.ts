export type ResultKind = 'beat' | 'organize' | 'email' | 'phone_action' | 'answer';

export interface BeatData {
  title: string;
  bpm: number;
  style: string;
  kick: number[];
  snare: number[];
  hihat: number[];
  bass: number[];
  bassNotes: string[];
}

export interface OrganizeGroup {
  label: string;
  items: Array<{ id: string; text: string; done: boolean; priority: 'high' | 'normal' | 'low' }>;
}

export interface OrganizeData {
  title: string;
  groups: OrganizeGroup[];
}

export interface EmailData {
  to: string;
  subject: string;
  body: string;
  tone: string;
  requiresApproval: boolean;
}

export interface PhoneActionData {
  action: 'open_app' | 'open_url' | 'open_settings' | 'compose_email' | 'set_timer' | 'share_text' | 'search_web' | 'accessibility_task';
  target: string;
  label: string;
  intentSummary: string;
  uri?: string;
  requiresApproval: boolean;
  risk: 'low' | 'medium' | 'high';
}

export interface AssistantTurn {
  id: string;
  prompt: string;
  timestamp: string;
  kind: ResultKind;
  summary: string;
  beat?: BeatData;
  organize?: OrganizeData;
  email?: EmailData;
  phoneAction?: PhoneActionData;
  followUps?: string[];
  status: 'ready' | 'approved' | 'denied' | 'executed';
}
