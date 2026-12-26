import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyActionDecision,
  applyEmergencyStop,
  derivePresenceState,
  evaluateGuardPolicy,
  exportMemoryJson,
  parseMemoryImport,
  toggleTaskPause,
  updateStudioFileWithBackup,
  validateActionSchema,
} from './skydiveEngine';
import { DEFAULT_POLICIES, INITIAL_MEMORY, INITIAL_STUDIO_FILES, INITIAL_TASKS } from './seedData';

test('validateActionSchema blocks arbitrary shell commands and unknown types', () => {
  assert.equal(
    validateActionSchema({ type: 'shell_exec', target: 'sh', summary: 'rm -rf /', risk: 'low' }),
    null
  );
  assert.equal(
    validateActionSchema({ type: 'root_command', target: 'su', summary: 'elevate', risk: 'high' }),
    null
  );
  assert.equal(
    validateActionSchema({ type: 'magic_hack', target: 'phone', summary: 'unknown', risk: 'low' }),
    null
  );
});

test('validateActionSchema accepts valid structured action', () => {
  const valid = validateActionSchema({
    type: 'device_inspect',
    target: 'Mobicel F51',
    summary: 'Inspect ABI and RAM',
    risk: 'low',
  });
  assert.ok(valid);
  assert.equal(valid.type, 'device_inspect');
  assert.equal(valid.status, 'proposed');
});

test('evaluateGuardPolicy always requires confirmation for destructive actions', () => {
  assert.equal(
    evaluateGuardPolicy({ type: 'app_uninstall', risk: 'low' }, { ...DEFAULT_POLICIES, autoApproveLowRisk: true }),
    'require_approval'
  );
  assert.equal(
    evaluateGuardPolicy({ type: 'file_delete', risk: 'low' }, { ...DEFAULT_POLICIES, autoApproveLowRisk: true }),
    'require_approval'
  );
  assert.equal(
    evaluateGuardPolicy({ type: 'security_change', risk: 'low' }, { ...DEFAULT_POLICIES, autoApproveLowRisk: true }),
    'require_approval'
  );
  assert.equal(
    evaluateGuardPolicy({ type: 'shell_exec', risk: 'low' }, { ...DEFAULT_POLICIES, autoApproveLowRisk: true }),
    'deny'
  );
});

test('evaluateGuardPolicy allows low-risk read action when enabled', () => {
  assert.equal(
    evaluateGuardPolicy({ type: 'device_inspect', risk: 'low' }, DEFAULT_POLICIES),
    'allow'
  );
  assert.equal(
    evaluateGuardPolicy({ type: 'ui_interact', risk: 'low' }, { ...DEFAULT_POLICIES, allowAccessibility: false }),
    'require_approval'
  );
});

test('applyActionDecision approves and completes task when last action approved', () => {
  const task = INITIAL_TASKS[0];
  const approved = applyActionDecision(task, 'act-103', true, '2026-12-26T15:00:00.000Z');
  assert.equal(approved.status, 'completed');
  assert.equal(approved.actions.find((a) => a.id === 'act-103')?.verified, true);

  const denied = applyActionDecision(task, 'act-103', false, '2026-12-26T15:00:00.000Z');
  assert.equal(denied.actions.find((a) => a.id === 'act-103')?.status, 'cancelled');
});

test('applyEmergencyStop pauses active and awaiting_approval tasks', () => {
  const { tasks, stoppedCount } = applyEmergencyStop(INITIAL_TASKS, '2026-12-26T15:00:00.000Z');
  assert.equal(stoppedCount, 1);
  assert.equal(tasks[0].status, 'paused');
  assert.equal(tasks[1].status, 'completed');
});

test('toggleTaskPause toggles between paused and running cleanly', () => {
  const paused = toggleTaskPause(INITIAL_TASKS[0]);
  assert.equal(paused.status, 'paused');
  const resumed = toggleTaskPause({ ...paused, status: 'paused', actions: paused.actions.map((a) => ({ ...a, status: a.status === 'completed' ? 'completed' : 'paused' })) });
  assert.equal(resumed.status, 'running');
});

test('updateStudioFileWithBackup preserves previous version before overwrite', () => {
  const original = INITIAL_STUDIO_FILES[0];
  const updated = updateStudioFileWithBackup(original, '<h1>Updated</h1>', '2026-12-26T15:00:00.000Z');
  assert.equal(updated.backups.length, 1);
  assert.equal(updated.backups[0].content, original.content);
});

test('derivePresenceState reflects priority accurately', () => {
  assert.equal(derivePresenceState(INITIAL_TASKS, true, false, false), 'listening');
  assert.equal(derivePresenceState(INITIAL_TASKS, false, true, false), 'planning');
  assert.equal(derivePresenceState(INITIAL_TASKS, false, false, true), 'paused');
  assert.equal(derivePresenceState(INITIAL_TASKS, false, false, false), 'awaiting_approval');
});

test('memory export and import round-trips cleanly', () => {
  const json = exportMemoryJson(INITIAL_MEMORY);
  const parsed = parseMemoryImport(json);
  assert.ok(parsed);
  assert.equal(parsed.length, INITIAL_MEMORY.length);
  assert.equal(parseMemoryImport('{bad json'), null);
});
