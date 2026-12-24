import { parseDecodedMetrics, type ParsedMetricsUpdate, type RawSmartSpectraMetrics } from './metrics';
import { cameraConstraints, type CameraProfile } from '@/services/camera/capture';

export interface SmartSpectraClientCallbacks {
  onStreamAvailable: (stream: MediaStream) => void;
  onProcessingStatus: (status: number) => void;
  onValidationStatus: (code: number, timestampUs: number, hint: string) => void;
  onMetrics: (update: ParsedMetricsUpdate, timestampUs: number) => void;
  onError: (code: number, message: string, retryable: boolean) => void;
}

export interface SmartSpectraStartConfig {
  apiKey: string;
  enableTelemetry: boolean;
  cameraProfile: CameraProfile;
}

interface RendererSdkInstance {
  start(): Promise<void>;
  useMediaStream(stream: MediaStream): unknown;
  destroy(): void;
  on(event: string, cb: (...args: unknown[]) => void): RendererSdkInstance;
}

/**
 * Wrapper around the official @smartspectra/node-sdk/renderer Electron entry point.
 *
 * Requests only the PRD v1.0 MVP metrics:
 *   CHEST_BREATHING, ABDOMEN_BREATHING, BREATHING_RATE, PULSE_RATE, HRV
 * Facial expressions are deliberately excluded.
 *
 * Diagnostic telemetry defaults to false for the privacy-first MVP.
 */
export class MomentHushSmartSpectraClient {
  private sdk: RendererSdkInstance | null = null;
  private activeStream: MediaStream | null = null;
  private generation = 0;

  async start(
    config: SmartSpectraStartConfig,
    callbacks: SmartSpectraClientCallbacks
  ): Promise<void> {
    if (!config.apiKey.trim()) {
      const error = new Error(
        'Missing SmartSpectra API key. Add SMARTSPECTRA_API_KEY to your .env file and restart MomentHush.'
      );
      throw error;
    }

    // Ensure clean state before creating a new instance
    this.stop();
    const generation = this.generation;

    // Dynamic imports keep unit tests and non-Electron environments safe
    const rendererMod = await import('@smartspectra/node-sdk/renderer');
    const messagesMod = await import('@smartspectra/node-sdk/messages');
    if (generation !== this.generation) return;

    const { SmartSpectraSDK, MetricType } = rendererMod;
    const { decodeMetrics } = messagesMod;

    // Exact 5 MVP metrics from PRD §7.1 (facial expressions intentionally excluded)
    const requestedMetrics: number[] = [
      MetricType.CHEST_BREATHING,
      MetricType.ABDOMEN_BREATHING,
      MetricType.BREATHING_RATE,
      MetricType.PULSE_RATE,
      MetricType.HRV,
    ];

    const stream = await navigator.mediaDevices.getUserMedia(cameraConstraints(config.cameraProfile));
    if (generation !== this.generation) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    this.activeStream = stream;

    try {
      await this.startStream(SmartSpectraSDK, requestedMetrics, config, callbacks, stream, decodeMetrics);
    } catch (err) {
      if (generation === this.generation) this.stop();
      throw err;
    }
  }

  private async startStream(
    SmartSpectraSDK: typeof import('@smartspectra/node-sdk/renderer').SmartSpectraSDK,
    requestedMetrics: number[],
    config: SmartSpectraStartConfig,
    callbacks: SmartSpectraClientCallbacks,
    stream: MediaStream,
    decodeMetrics: typeof import('@smartspectra/node-sdk/messages').decodeMetrics
  ): Promise<void> {
    const instance = new SmartSpectraSDK({
      apiKey: config.apiKey,
      requestedMetrics,
      enableTelemetry: config.enableTelemetry,
      sendTimeoutMs: 30000,
    }) as unknown as RendererSdkInstance;

    instance.on('processingStatus', (statusArg: unknown) => {
      if (this.sdk !== instance) return;
      callbacks.onProcessingStatus(Number(statusArg));
    });

    instance.on('validationStatus', (codeArg: unknown, tsArg: unknown, hintArg: unknown) => {
      if (this.sdk !== instance) return;
      callbacks.onValidationStatus(Number(codeArg), Number(tsArg), String(hintArg ?? ''));
    });

    instance.on('metrics', (bufArg: unknown, tsArg: unknown) => {
      if (this.sdk !== instance) return;
      try {
        const buf = bufArg as Uint8Array | ArrayBuffer;
        const decoded = decodeMetrics(buf) as unknown as RawSmartSpectraMetrics;
        const timestampUs = Number(tsArg) || Date.now() * 1000;
        const parsed = parseDecodedMetrics(decoded, timestampUs);
        callbacks.onMetrics(parsed, timestampUs);
      } catch (err) {
        console.warn('[MomentHush] Could not decode metrics buffer:', err);
      }
    });

    instance.on('error', (codeArg: unknown, msgArg: unknown, retryableArg: unknown) => {
      if (this.sdk !== instance) return;
      callbacks.onError(Number(codeArg), String(msgArg ?? 'Unknown SDK error'), Boolean(retryableArg));
    });

    this.sdk = instance;
    instance.useMediaStream(stream);
    callbacks.onStreamAvailable(stream);
    await instance.start();
  }

  stop(): void {
    this.generation += 1;
    const sdk = this.sdk;
    this.sdk = null;
    this.releaseStreamTracks();
    try {
      sdk?.destroy();
    } catch (err) {
      console.warn('[MomentHush] Error destroying SmartSpectra SDK:', err);
    }
  }

  private releaseStreamTracks(): void {
    if (this.activeStream) {
      for (const track of this.activeStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      this.activeStream = null;
    }
  }
}

export const smartSpectraClient = new MomentHushSmartSpectraClient();
