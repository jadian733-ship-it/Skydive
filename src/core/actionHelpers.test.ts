import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMailtoUri, clampBpm, normalizeBeatData, noteToFrequency } from './actionHelpers';

test('clampBpm keeps values in safe playable range', () => {
  assert.equal(clampBpm(20), 60);
  assert.equal(clampBpm(140.4), 140);
  assert.equal(clampBpm(999), 200);
  assert.equal(clampBpm(Number.NaN), 120);
});

test('normalizeBeatData enforces 16-step binary arrays', () => {
  const beat = normalizeBeatData({
    title: 'Night Drive',
    bpm: 150,
    kick: [1, 0, 0, 1],
    snare: [0, 0, 0, 0, 2],
  });
  assert.equal(beat.title, 'Night Drive');
  assert.equal(beat.bpm, 150);
  assert.equal(beat.kick.length, 16);
  assert.equal(beat.kick[0], 1);
  assert.equal(beat.kick[15], 0);
  assert.equal(beat.snare[4], 1);
});

test('buildMailtoUri encodes subject and body properly', () => {
  const uri = buildMailtoUri('alex@example.com', 'Quick update', 'Hi Alex');
  assert.ok(uri.startsWith('mailto:alex%40example.com?'));
  assert.ok(uri.includes('subject=Quick+update'));
  assert.ok(uri.includes('body=Hi+Alex'));
});

test('noteToFrequency maps A4 and C2 accurately', () => {
  assert.equal(Math.round(noteToFrequency('A4')), 440);
  assert.equal(Math.round(noteToFrequency('C2') * 100) / 100, 65.41);
});
