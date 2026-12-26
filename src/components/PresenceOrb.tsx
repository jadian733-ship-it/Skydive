import React from 'react';
import { PresenceState } from '../core/types';

interface PresenceOrbProps {
  state: PresenceState;
  size?: 'lg' | 'sm';
}

const STATE_META: Record<PresenceState, { label: string; color: string; ringClass: string; orbitClass: string }> = {
  idle: {
    label: 'Idle — ready',
    color: '#38BDF8',
    ringClass: 'skydive-breathe',
    orbitClass: 'skydive-orbit',
  },
  listening: {
    label: 'Listening',
    color: '#38BDF8',
    ringClass: 'skydive-ring',
    orbitClass: 'skydive-orbit-fast',
  },
  planning: {
    label: 'Planning steps',
    color: '#38BDF8',
    ringClass: 'skydive-breathe',
    orbitClass: 'skydive-orbit-fast',
  },
  working: {
    label: 'Working',
    color: '#38BDF8',
    ringClass: 'skydive-ring',
    orbitClass: 'skydive-orbit-fast',
  },
  awaiting_approval: {
    label: 'Awaiting approval',
    color: '#FBBF24',
    ringClass: 'skydive-breathe',
    orbitClass: 'skydive-orbit',
  },
  paused: {
    label: 'Paused',
    color: '#98A3B3',
    ringClass: '',
    orbitClass: '',
  },
  completed: {
    label: 'Completed',
    color: '#34D399',
    ringClass: 'skydive-breathe',
    orbitClass: '',
  },
  failed: {
    label: 'Action failed',
    color: '#F87171',
    ringClass: '',
    orbitClass: '',
  },
};

export const PresenceOrb: React.FC<PresenceOrbProps> = ({ state, size = 'lg' }) => {
  const meta = STATE_META[state];
  const dim = size === 'lg' ? 136 : 36;
  const cx = dim / 2;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: dim, height: dim }}
      data-presence-state={state}
      aria-label={`SKYDIVE status: ${meta.label}`}
      role="img"
    >
      <svg
        width={dim}
        height={dim}
        viewBox={`0 0 ${dim} ${dim}`}
        fill="none"
        className="overflow-visible"
      >
        {/* Outer reactive ring (compositor-only opacity/scale) */}
        <circle
          cx={cx}
          cy={cx}
          r={size === 'lg' ? 58 : 16}
          stroke={meta.color}
          strokeOpacity={state === 'idle' ? 0.16 : 0.35}
          strokeWidth={size === 'lg' ? 1 : 1}
          style={{ transformOrigin: `${cx}px ${cx}px` }}
          className={meta.ringClass}
        />

        {/* Rotating geometric arc */}
        <g style={{ transformOrigin: `${cx}px ${cx}px` }} className={meta.orbitClass}>
          <circle
            cx={cx}
            cy={cx}
            r={size === 'lg' ? 46 : 12.5}
            stroke={meta.color}
            strokeOpacity={state === 'idle' ? 0.4 : 0.85}
            strokeWidth={size === 'lg' ? 1.5 : 1.2}
            strokeDasharray={size === 'lg' ? '72 220' : '22 58'}
            strokeLinecap="round"
          />
          {size === 'lg' && (
            <circle
              cx={cx + 46}
              cy={cx}
              r={2.5}
              fill={meta.color}
              fillOpacity={state === 'paused' ? 0.45 : 0.9}
            />
          )}
        </g>

        {/* Quiet solid OLED core */}
        <circle
          cx={cx}
          cy={cx}
          r={size === 'lg' ? 28 : 6.5}
          fill="#0D1117"
          stroke={meta.color}
          strokeOpacity={0.32}
          strokeWidth={1}
        />
        <circle
          cx={cx}
          cy={cx}
          r={size === 'lg' ? 6 : 2.5}
          fill={meta.color}
          fillOpacity={state === 'paused' ? 0.5 : 0.95}
        />
      </svg>
    </div>
  );
};

export function getPresenceLabel(state: PresenceState): string {
  return STATE_META[state].label;
}

export function getPresenceColorClass(state: PresenceState): string {
  switch (state) {
    case 'awaiting_approval':
      return 'text-[#FBBF24]';
    case 'completed':
      return 'text-[#34D399]';
    case 'failed':
      return 'text-[#F87171]';
    case 'paused':
      return 'text-[#98A3B3]';
    default:
      return 'text-[#38BDF8]';
  }
}
