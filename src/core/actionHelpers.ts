import { BeatData } from './assistantTypes';

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.max(60, Math.min(200, Math.round(bpm)));
}

export function normalizeStepArray(input: unknown, length = 16): number[] {
  const out = new Array<number>(length).fill(0);
  if (!Array.isArray(input)) return out;
  for (let i = 0; i < length && i < input.length; i++) {
    out[i] = Number(input[i]) > 0 ? 1 : 0;
  }
  return out;
}

export function normalizeBeatData(raw: Partial<BeatData>): BeatData {
  const defaultNotes = ['C2', 'C2', 'Eb2', 'F2', 'G2', 'G2', 'F2', 'Eb2'];
  const rawNotes = Array.isArray(raw.bassNotes) && raw.bassNotes.length > 0
    ? raw.bassNotes.map((n) => String(n))
    : defaultNotes;

  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'SKYDIVE Beat',
    bpm: clampBpm(Number(raw.bpm || 138)),
    style: typeof raw.style === 'string' && raw.style.trim() ? raw.style.trim() : 'Trap / 808',
    kick: normalizeStepArray(raw.kick, 16),
    snare: normalizeStepArray(raw.snare, 16),
    hihat: normalizeStepArray(raw.hihat, 16),
    bass: normalizeStepArray(raw.bass, 16),
    bassNotes: rawNotes.slice(0, 16),
  };
}

export function buildMailtoUri(to: string, subject: string, body: string): string {
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const query = params.toString();
  return `mailto:${encodeURIComponent(to.trim())}${query ? `?${query}` : ''}`;
}

export function noteToFrequency(note: string): number {
  const match = /^([A-Ga-g])([#b]?)(\d)$/.exec(note.trim());
  if (!match) return 65.41; // C2
  const baseMap: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let semitone = baseMap[match[1].toUpperCase()] ?? 0;
  if (match[2] === '#') semitone += 1;
  if (match[2] === 'b') semitone -= 1;
  const octave = Number(match[3]);
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}
