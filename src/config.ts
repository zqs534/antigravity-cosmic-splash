import * as vscode from 'vscode';

export type ParticleDensity = 'low' | 'medium' | 'high';

export interface CosmicSplashConfig {
  enabled: boolean;
  durationMs: number;
  particleDensity: ParticleDensity;
  titleText: string;
  playOncePerDay: boolean;
  particleCount: number;
}

export const PARTICLE_COUNT_MAP: Readonly<Record<ParticleDensity, number>> = {
  low: 700,
  medium: 1350,
  high: 2200,
};

const DEFAULT_DURATION_MS = 2800;
const MIN_DURATION_MS = 800;
const MAX_DURATION_MS = 15000;

function normalizeDensity(raw: string | undefined): ParticleDensity {
  if (raw === 'low' || raw === 'medium' || raw === 'high') {
    return raw;
  }
  return 'medium';
}

function clampDurationMs(raw: number | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return DEFAULT_DURATION_MS;
  }
  return Math.min(MAX_DURATION_MS, Math.max(MIN_DURATION_MS, Math.round(raw)));
}

/**
 * Reads and normalizes the `cosmicSplash.*` extension configuration.
 */
export function getSplashConfig(): CosmicSplashConfig {
  const cfg = vscode.workspace.getConfiguration('cosmicSplash');
  const enabled = cfg.get<boolean>('enabled', true);
  const durationMs = clampDurationMs(cfg.get<number>('durationMs', DEFAULT_DURATION_MS));
  const particleDensity = normalizeDensity(cfg.get<string>('particleDensity', 'medium'));
  const rawTitle = cfg.get<string>('titleText', 'ANTIGRAVITY');
  const titleText = typeof rawTitle === 'string' ? rawTitle : 'ANTIGRAVITY';
  const playOncePerDay = cfg.get<boolean>('playOncePerDay', false);

  return {
    enabled,
    durationMs,
    particleDensity,
    titleText,
    playOncePerDay,
    particleCount: PARTICLE_COUNT_MAP[particleDensity],
  };
}

/**
 * Returns the local calendar date key in `YYYY-MM-DD` format for daily play gating.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
