import {
  AgentTask,
  AuditLogEntry,
  ChatMessage,
  GuardPolicies,
  MemoryItem,
  StudioProjectFile,
} from './types';

export const DEFAULT_POLICIES: GuardPolicies = {
  autoApproveLowRisk: true,
  allowAccessibility: false,
  allowScreenCapture: false,
  allowRoutineReplies: false,
  allowBackgroundWork: true,
  quietHoursEnabled: true,
  quietHoursStart: '23:00',
  quietHoursEnd: '07:00',
};

export const INITIAL_TASKS: AgentTask[] = [
  {
    id: 'task-dev-setup',
    goal: 'Prepare phone for Android development',
    mode: 'autonomous',
    status: 'awaiting_approval',
    reasoningSummary:
      'Inspected ARMv7 32-bit device profile, confirmed limited RAM budget, and proposed cloud GitHub Actions APK compilation instead of heavy on-device Gradle builds.',
    createdAt: '2026-12-26T14:10:00.000Z',
    updatedAt: '2026-12-26T14:12:00.000Z',
    actions: [
      {
        id: 'act-101',
        type: 'device_inspect',
        target: 'Mobicel F51 · ARMv7',
        summary: 'Detect Android SDK level, ABI filters, free RAM, and storage.',
        risk: 'low',
        verified: true,
        status: 'completed',
        retries: 0,
        maxRetries: 2,
      },
      {
        id: 'act-102',
        type: 'file_create',
        target: 'android-skydive/.github/workflows/build-apk.yml',
        summary: 'Generate cloud APK build pipeline on JDK 17 with debug artifact upload.',
        risk: 'low',
        verified: true,
        status: 'completed',
        retries: 0,
        maxRetries: 2,
      },
      {
        id: 'act-103',
        type: 'app_install',
        target: 'Termux (optional local editor)',
        summary: 'Request user approval before opening store/package source for local dev tooling.',
        risk: 'high',
        verified: false,
        status: 'awaiting_approval',
        retries: 0,
        maxRetries: 2,
      },
    ],
  },
  {
    id: 'task-godot-op',
    goal: 'Review Godot jump controller script and check syntax',
    mode: 'command',
    status: 'completed',
    reasoningSummary:
      'Created a lightweight GDScript player controller in Creator Studio with backup snapshots and mobile touch-friendly input mapping.',
    createdAt: '2026-12-26T13:45:00.000Z',
    updatedAt: '2026-12-26T13:47:00.000Z',
    actions: [
      {
        id: 'act-201',
        type: 'file_create',
        target: 'Creator Studio / player_controller.gd',
        summary: 'Draft clean GDScript movement script tuned for 2D mobile frame rates.',
        risk: 'low',
        verified: true,
        status: 'completed',
        retries: 0,
        maxRetries: 2,
      },
    ],
  },
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    role: 'assistant',
    text: 'SKYDIVE is ready. I prepared the ARMv7-compatible native Kotlin/Jetpack Compose scaffold under android-skydive with a GitHub Actions debug APK workflow. Give me a goal or switch to Autonomous mode to plan multi-step tasks.',
    timestamp: '2026-12-26T14:12:00.000Z',
    mode: 'command',
  },
];

export const INITIAL_STUDIO_FILES: StudioProjectFile[] = [
  {
    id: 'file-html-tool',
    name: 'arm7_budget_calc.html',
    kind: 'web',
    language: 'html',
    updatedAt: '2026-12-26T14:00:00.000Z',
    backups: [],
    content: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  body { margin:0; padding:24px; background:#06080B; color:#EDF1F5; font-family:system-ui,sans-serif; }
  h2 { font-size:18px; margin:0 0 6px; font-weight:600; }
  p { font-size:13px; color:#98A3B3; margin:0 0 18px; }
  .row { display:flex; justify-content:space-between; padding:10px 0; border-bottom:1px solid #1E2633; font-size:13px; }
  .num { font-family:ui-monospace,monospace; color:#38BDF8; }
  input { width:100%; accent-color:#38BDF8; margin:8px 0 16px; }
</style>
</head>
<body>
  <h2>ARMv7 Memory Budget</h2>
  <p>Quick estimator for Mobicel F51 runtime headroom.</p>
  <label style="font-size:12px;color:#98A3B3">Total Device RAM (MB): <strong id="ramVal">2048</strong></label>
  <input id="ram" type="range" min="1024" max="4096" step="256" value="2048" />
  <div class="row"><span>Android OS Reserve</span><span class="num" id="os">--</span></div>
  <div class="row"><span>Target SKYDIVE Budget (<= 8%)</span><span class="num" id="app">--</span></div>
  <div class="row"><span>Free Headroom for Target Apps</span><span class="num" id="free">--</span></div>
  <script>
    const ram = document.getElementById('ram');
    function update() {
      const total = Number(ram.value);
      const os = Math.round(total * 0.55);
      const app = Math.round(total * 0.08);
      const free = total - os - app;
      document.getElementById('ramVal').textContent = total;
      document.getElementById('os').textContent = os + ' MB';
      document.getElementById('app').textContent = app + ' MB';
      document.getElementById('free').textContent = free + ' MB';
    }
    ram.addEventListener('input', update);
    update();
  </script>
</body>
</html>`,
  },
  {
    id: 'file-godot-gd',
    name: 'player_controller.gd',
    kind: 'godot',
    language: 'gdscript',
    updatedAt: '2026-12-26T13:47:00.000Z',
    backups: [],
    content: `extends CharacterBody2D

@export var speed: float = 240.0
@export var jump_velocity: float = -420.0
var gravity: float = ProjectSettings.get_setting("physics/2d/default_gravity")

func _physics_process(delta: float) -> void:
\tif not is_on_floor():
\t\tvelocity.y += gravity * delta

\tif Input.is_action_just_pressed("ui_accept") and is_on_floor():
\t\tvelocity.y = jump_velocity

\tvar direction := Input.get_axis("ui_left", "ui_right")
\tif direction:
\t\tvelocity.x = direction * speed
\telse:
\t\tvelocity.x = move_toward(velocity.x, 0, speed)

\tmove_and_slide()`,
  },
  {
    id: 'file-py-script',
    name: 'apk_size_check.py',
    kind: 'python',
    language: 'python',
    updatedAt: '2026-12-26T13:20:00.000Z',
    backups: [],
    content: `#!/usr/bin/env python3
"""Verify built SKYDIVE APK stays light for Mobicel F51 storage & data limits."""
from pathlib import Path
import sys

MAX_MB = 25.0

def main() -> int:
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "app/build/outputs/apk/debug/app-debug.apk")
    if not path.exists():
        print(f"APK not found: {path}")
        return 1
    size_mb = path.stat().st_size / (1024 * 1024)
    status = "OK" if size_mb <= MAX_MB else "WARNING"
    print(f"[{status}] {path.name}: {size_mb:.2f} MB (budget {MAX_MB:.0f} MB)")
    return 0 if size_mb <= MAX_MB else 2

if __name__ == "__main__":
    raise SystemExit(main())`,
  },
];

export const INITIAL_MEMORY: MemoryItem[] = [
  {
    id: 'mem-device',
    category: 'device',
    title: 'Primary Android Target',
    value: 'Mobicel F51 · ARMv7 / 32-bit userspace · optimize for low RAM, modest CPU, and mobile data.',
    includeInAiContext: true,
    updatedAt: '2026-12-26T14:00:00.000Z',
  },
  {
    id: 'mem-build',
    category: 'preference',
    title: 'APK Build Strategy',
    value: 'Prefer reproducible GitHub Actions cloud builds on JDK 17 instead of running Gradle locally on phone.',
    includeInAiContext: true,
    updatedAt: '2026-12-26T14:00:00.000Z',
  },
  {
    id: 'mem-voice',
    category: 'preference',
    title: 'Wake Phrase',
    value: 'Hey Skydive / Skydive, with push-to-talk fallback when background mic is unavailable.',
    includeInAiContext: false,
    updatedAt: '2026-12-26T14:00:00.000Z',
  },
  {
    id: 'mem-routine',
    category: 'routine',
    title: 'Quiet Hours Policy',
    value: 'Pause non-urgent proactive suggestions between 23:00 and 07:00.',
    includeInAiContext: false,
    updatedAt: '2026-12-26T14:00:00.000Z',
  },
];

export const INITIAL_AUDIT_LOG: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-26T14:10:02.000Z',
    actionType: 'device_inspect',
    target: 'Mobicel F51 · ARMv7',
    decision: 'allow',
    outcome: 'Read target profile & verified ARMv7 compatibility flags',
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-26T14:12:00.000Z',
    actionType: 'app_install',
    target: 'Termux (optional local editor)',
    decision: 'require_approval',
    outcome: 'Paused awaiting explicit user confirmation',
  },
];
