/**
 * Signal and measurement data models matching MomentHush PRD v1.0 (§7 & §10)
 * and the official @smartspectra/node-sdk v3.5.0 protobuf schema.
 */

export type SignalQuality =
  | 'INITIALIZING'
  | 'WAITING_FOR_SIGNAL'
  | 'AVAILABLE'
  | 'LOW_QUALITY'
  | 'UNAVAILABLE'
  | 'STOPPED';

export interface MeasurementValue {
  value: number;
  confidence?: number;
  stable: boolean;
  timestamp: number;
}

export interface HRVValue {
  rmssd: number;
  meanNn: number;
  sdnn: number;
  baevsky?: number;
  confidence: number;
  stable: boolean;
  timestamp: number;
}

export interface WaveformPoint {
  /** Seconds relative to the first trace sample */
  t: number;
  /** Chest breathing movement trace (upperTrace) */
  chest?: number;
  /** Abdomen breathing movement trace (lowerTrace) */
  abdomen?: number;
  /** Timestamp in microseconds from SDK */
  timestampUs: number;
  /** Inherited breathing stability verdict */
  stable: boolean;
  chestStable?: boolean;
  abdomenStable?: boolean;
}

export interface MeasurementSnapshot {
  capturedAt: string;
  durationSeconds: number;
  pulseRate?: MeasurementValue;
  breathingRate?: MeasurementValue;
  hrv?: HRVValue;
  signalStatus: SignalQuality;
}

export interface LiveMetricsState {
  processingStatus: number; // ProcessingStatus enum from SDK
  processingLabel: string;
  validationCode: number; // ValidationCode enum from SDK
  validationHint: string;
  overallQuality: SignalQuality;
  pulse?: MeasurementValue;
  breathingRate?: MeasurementValue;
  hrv?: HRVValue;
  chestStable: boolean;
  abdomenStable: boolean;
  waveform: WaveformPoint[];
  lastError?: {
    code: number;
    message: string;
    retryable: boolean;
  };
  sampleCount: number;
  lastUpdatedAt?: number;
  lastTraceAt?: number;
}

export const MEASUREMENT_WINDOWS_SECONDS = {
  pulseRate: 12,
  breathingRate: 30,
  breathingWaveform: 30,
  hrv: 60,
} as const;

// Let a packet arrive after the full analysis window has filled.
export const MEASUREMENT_PACKET_GRACE_SECONDS = 3;

export const SDK_STABILITY_THRESHOLDS = {
  pulseConfidence: 40,
  breathingConfidence: 45,
  hrvConfidence: 50,
} as const;
