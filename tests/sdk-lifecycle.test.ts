import { afterEach, expect, it, vi } from 'vitest';
import { MomentHushSmartSpectraClient } from '@/services/smartspectra/sdk';

const sdk = vi.hoisted(() => ({
  listeners: new Map<string, (...args: unknown[]) => void>(),
  start: vi.fn(),
  useMediaStream: vi.fn(),
  destroy: vi.fn(),
}));

vi.mock('@smartspectra/node-sdk/renderer', () => ({
  MetricType: {},
  SmartSpectraSDK: class {
    start = sdk.start;
    useMediaStream = sdk.useMediaStream;
    destroy = sdk.destroy;
    on(event: string, listener: (...args: unknown[]) => void) {
      sdk.listeners.set(event, listener);
      return this;
    }
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const callbacks = () => ({
  onStreamAvailable: vi.fn(),
  onProcessingStatus: vi.fn(),
  onValidationStatus: vi.fn(),
  onMetrics: vi.fn(),
  onError: vi.fn(),
});

const config = { apiKey: 'test', enableTelemetry: false, cameraProfile: 'low-load' } as const;

it('uses one low-load camera stream for the preview and SDK and stops it on cancellation', async () => {
  let finishStart!: () => void;
  sdk.start.mockImplementation(() => new Promise<void>((resolve) => { finishStart = resolve; }));
  const client = new MomentHushSmartSpectraClient();
  const events = callbacks();
  const stopTrack = vi.fn();
  const stream = { getTracks: () => [{ stop: stopTrack }] };
  const getUserMedia = vi.fn().mockResolvedValue(stream);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  const start = client.start(config, events);
  await vi.waitFor(() => expect(sdk.start).toHaveBeenCalledOnce());
  expect(getUserMedia).toHaveBeenCalledWith(expect.objectContaining({
    audio: false,
    video: expect.objectContaining({ width: { ideal: 640, max: 640 }, frameRate: { ideal: 30, max: 30 } }),
  }));
  expect(sdk.useMediaStream).toHaveBeenCalledWith(stream);
  expect(events.onStreamAvailable).toHaveBeenCalledWith(stream);
  client.stop();
  sdk.listeners.get('processingStatus')?.(3);
  finishStart();
  await start;
  expect(sdk.destroy).toHaveBeenCalledOnce();
  expect(stopTrack).toHaveBeenCalledOnce();
  expect(events.onProcessingStatus).not.toHaveBeenCalled();
});

it('releases a camera that opens after cancellation without starting SmartSpectra', async () => {
  let resolveCamera!: (stream: unknown) => void;
  const getUserMedia = vi.fn(() => new Promise((resolve) => { resolveCamera = resolve; }));
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  const client = new MomentHushSmartSpectraClient();
  const events = callbacks();
  const opening = client.start(config, events);
  await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalledOnce());
  client.stop();
  const stopTrack = vi.fn();
  resolveCamera({ getTracks: () => [{ stop: stopTrack }] });
  await opening;
  expect(stopTrack).toHaveBeenCalledOnce();
  expect(events.onStreamAvailable).not.toHaveBeenCalled();
  expect(sdk.start).not.toHaveBeenCalled();
});
