import type { PreparationSession } from './session';

export interface MomentHushSdkConfig {
  hasApiKey: boolean;
  apiKey: string;
  enableTelemetry: boolean;
  sdkVersion: string;
}

export interface MomentHushBridge {
  getSdkConfig: () => Promise<MomentHushSdkConfig>;
  setCameraConsent: (granted: boolean) => Promise<{ granted: boolean }>;
  listSessions: () => Promise<PreparationSession[]>;
  saveSession: (session: PreparationSession) => Promise<PreparationSession>;
  deleteSession: (sessionId: string) => Promise<{ deleted: boolean; remaining: number }>;
  clearSessions: () => Promise<{ cleared: boolean }>;
}

declare global {
  interface Window {
    readyroom?: MomentHushBridge;
  }
}

export {};
