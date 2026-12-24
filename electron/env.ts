import fs from 'node:fs';
import path from 'node:path';

export interface AppEnvConfig {
  apiKey: string;
  enableTelemetry: boolean;
}

/**
 * Minimal, dependency-free .env parser for the Electron main process.
 * Reads values without overriding variables already set in process.env.
 */
export function loadEnvFile(envPath: string): void {
  if (!fs.existsSync(envPath)) return;

  try {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      const eqIndex = line.indexOf('=');
      if (eqIndex <= 0) continue;

      const key = line.slice(0, eqIndex).trim();
      let value = line.slice(eqIndex + 1).trim();

      // Strip matching surrounding quotes if present
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch (err) {
    console.warn('[MomentHush] Could not read .env file:', err);
  }
}

export function getAppEnvConfig(appRoot: string): AppEnvConfig {
  loadEnvFile(path.join(appRoot, '.env'));

  const apiKey = (process.env.SMARTSPECTRA_API_KEY ?? '').trim();
  // Privacy-first MVP default: telemetry disabled unless explicitly enabled
  const enableTelemetry =
    (process.env.SMARTSPECTRA_ENABLE_TELEMETRY ?? 'false').toLowerCase() === 'true';

  return {
    apiKey,
    enableTelemetry,
  };
}
