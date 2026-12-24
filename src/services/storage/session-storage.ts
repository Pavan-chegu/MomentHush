import type { AppSettings, CustomRoutine, PreparationSession } from '@/types/session';

const SETTINGS_KEY = 'readyroom:settings:v1';
const FALLBACK_SESSIONS_KEY = 'readyroom:sessions:v1';
const ROUTINES_KEY = 'readyroom:routines:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  baselineDurationSeconds: 60,
  postDurationSeconds: 60,
  reducedMotion: false,
  autoSaveSessions: false,
  audioCuesEnabled: false,
  theme: 'dark',
  customScenarioLabel: 'Personal moment',
  inhaleSeconds: 4,
  exhaleSeconds: 6,
};

export const DEFAULT_ROUTINES: CustomRoutine[] = [
  {
    id: 'preset-interview-reset',
    name: 'Quick 3-min interview reset',
    scenario: 'INTERVIEW',
    baselineDurationSeconds: 30,
    exerciseType: 'GUIDED_SLOW',
    exerciseDurationSeconds: 90,
    inhaleSeconds: 4,
    exhaleSeconds: 6,
    createdAt: '2026-12-19T00:00:00.000Z',
  },
  {
    id: 'preset-presentation-calm',
    name: 'Stage prep (even rhythm)',
    scenario: 'PRESENTATION',
    baselineDurationSeconds: 60,
    exerciseType: 'GENTLE_BREATHING',
    exerciseDurationSeconds: 90,
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    createdAt: '2026-12-19T00:00:00.000Z',
  },
];

export function loadRoutines(): CustomRoutine[] {
  try {
    const raw = localStorage.getItem(ROUTINES_KEY);
    if (!raw) return [...DEFAULT_ROUTINES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_ROUTINES];
  } catch {
    return [...DEFAULT_ROUTINES];
  }
}

export function saveRoutines(routines: CustomRoutine[]): void {
  try {
    localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
  } catch {
    // ignore storage errors
  }
}

export async function listSavedSessions(): Promise<PreparationSession[]> {
  if (window.readyroom) {
    return window.readyroom.listSessions();
  }
  try {
    const raw = localStorage.getItem(FALLBACK_SESSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveSessionLocally(
  session: PreparationSession
): Promise<PreparationSession> {
  if (window.readyroom) {
    return window.readyroom.saveSession(session);
  }
  const existing = await listSavedSessions();
  const next = [session, ...existing.filter((item) => item.id !== session.id)].slice(0, 100);
  localStorage.setItem(FALLBACK_SESSIONS_KEY, JSON.stringify(next));
  return session;
}

export async function deleteSavedSession(sessionId: string): Promise<void> {
  if (window.readyroom) {
    await window.readyroom.deleteSession(sessionId);
    return;
  }
  const existing = await listSavedSessions();
  const next = existing.filter((item) => item.id !== sessionId);
  localStorage.setItem(FALLBACK_SESSIONS_KEY, JSON.stringify(next));
}

export async function clearAllSavedSessions(): Promise<void> {
  if (window.readyroom) {
    await window.readyroom.clearSessions();
    return;
  }
  localStorage.removeItem(FALLBACK_SESSIONS_KEY);
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}
