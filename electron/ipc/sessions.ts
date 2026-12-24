import { app, ipcMain } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { AppEnvConfig } from '../env';
import { setCameraConsentGranted } from '../permissions';

interface StoredWarmUp {
  promptId: string;
  promptText: string;
  durationSeconds: number;
  clarityRating?: number;
  practiceStats?: {
    wordCount: number;
    paceLabel: string;
    fillerTotal: number;
    starCount: number;
    rubricChecked?: number;
    rubricTotal?: number;
  };
  completedAt: string;
}

interface StoredSession {
  id: string;
  scenario: string;
  startedAt: string;
  completedAt?: string;
  consentAccepted: boolean;
  baseline?: unknown;
  postExercise?: unknown;
  selfAssessmentBefore?: number;
  selfAssessmentAfter?: number;
  exerciseType?: string;
  exerciseDurationSeconds?: number;
  warmUp?: StoredWarmUp;
  status: string;
  mode?: string;
}

function sanitizeWarmUp(value: unknown): StoredWarmUp | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const w = value as Record<string, unknown>;
  if (
    typeof w.promptId !== 'string' ||
    typeof w.promptText !== 'string' ||
    typeof w.durationSeconds !== 'number' ||
    typeof w.completedAt !== 'string'
  ) {
    return undefined;
  }

  let practiceStats: StoredWarmUp['practiceStats'] | undefined;
  if (w.practiceStats && typeof w.practiceStats === 'object') {
    const ps = w.practiceStats as Record<string, unknown>;
    if (
      typeof ps.wordCount === 'number' &&
      typeof ps.paceLabel === 'string' &&
      typeof ps.fillerTotal === 'number' &&
      typeof ps.starCount === 'number'
    ) {
      practiceStats = {
        wordCount: Math.max(0, Math.round(ps.wordCount)),
        paceLabel: ps.paceLabel.slice(0, 60),
        fillerTotal: Math.max(0, Math.round(ps.fillerTotal)),
        starCount: Math.max(0, Math.min(4, Math.round(ps.starCount))),
        rubricChecked:
          typeof ps.rubricChecked === 'number'
            ? Math.max(0, Math.round(ps.rubricChecked))
            : undefined,
        rubricTotal:
          typeof ps.rubricTotal === 'number'
            ? Math.max(0, Math.round(ps.rubricTotal))
            : undefined,
      };
    }
  }

  return {
    promptId: w.promptId.slice(0, 80),
    promptText: w.promptText.slice(0, 300),
    durationSeconds: Math.max(0, Math.round(w.durationSeconds)),
    clarityRating:
      typeof w.clarityRating === 'number' && w.clarityRating >= 1 && w.clarityRating <= 5
        ? Math.round(w.clarityRating)
        : undefined,
    practiceStats,
    completedAt: w.completedAt,
  };
}

function getStorageFilePath(): string {
  return path.join(app.getPath('userData'), 'readyroom-sessions.json');
}

function readSessions(): StoredSession[] {
  const filePath = getStorageFilePath();
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[MomentHush] Failed to read saved sessions:', err);
    return [];
  }
}

function writeSessions(sessions: StoredSession[]): void {
  const filePath = getStorageFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(sessions, null, 2), 'utf8');
}

function isValidStoredSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.id === 'string' &&
    s.id.length > 0 &&
    typeof s.scenario === 'string' &&
    typeof s.startedAt === 'string' &&
    typeof s.consentAccepted === 'boolean' &&
    typeof s.status === 'string'
  );
}

/**
 * Registers narrow, validated IPC handlers for MomentHush config, consent,
 * and local session history storage (never stores video, images, or waveforms).
 */
export function registerMomentHushIpc(envConfig: AppEnvConfig, sdkVersion: string): void {
  ipcMain.handle('readyroom:config:get', () => ({
    hasApiKey: envConfig.apiKey.length > 0,
    apiKey: envConfig.apiKey,
    enableTelemetry: envConfig.enableTelemetry,
    sdkVersion,
  }));

  ipcMain.handle('readyroom:consent:set', (_event, granted: unknown) => {
    const allowed = Boolean(granted);
    setCameraConsentGranted(allowed);
    return { granted: allowed };
  });

  ipcMain.handle('readyroom:sessions:list', () => {
    return readSessions();
  });

  ipcMain.handle('readyroom:sessions:save', (_event, sessionData: unknown) => {
    if (!isValidStoredSession(sessionData)) {
      throw new Error('Invalid session payload.');
    }
    const existing = readSessions();
    const index = existing.findIndex((item) => item.id === sessionData.id);
    // Explicitly strip any unexpected heavy fields if ever passed
    const sanitized: StoredSession = {
      id: sessionData.id,
      scenario: sessionData.scenario,
      startedAt: sessionData.startedAt,
      completedAt: sessionData.completedAt,
      consentAccepted: sessionData.consentAccepted,
      baseline: sessionData.baseline,
      postExercise: sessionData.postExercise,
      selfAssessmentBefore: sessionData.selfAssessmentBefore,
      selfAssessmentAfter: sessionData.selfAssessmentAfter,
      exerciseType: sessionData.exerciseType,
      exerciseDurationSeconds: sessionData.exerciseDurationSeconds,
      warmUp: sanitizeWarmUp(sessionData.warmUp),
      status: sessionData.status,
      mode: sessionData.mode,
    };

    if (index >= 0) {
      existing[index] = sanitized;
    } else {
      existing.unshift(sanitized);
    }
    // Keep at most 100 recent session summaries locally
    writeSessions(existing.slice(0, 100));
    return sanitized;
  });

  ipcMain.handle('readyroom:sessions:delete', (_event, sessionId: unknown) => {
    if (typeof sessionId !== 'string' || !sessionId) {
      throw new Error('Invalid session ID.');
    }
    const next = readSessions().filter((item) => item.id !== sessionId);
    writeSessions(next);
    return { deleted: true, remaining: next.length };
  });

  ipcMain.handle('readyroom:sessions:clear', () => {
    const filePath = getStorageFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return { cleared: true };
  });
}
