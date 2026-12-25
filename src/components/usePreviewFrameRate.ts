import { useEffect, useState, type RefObject } from 'react';

const SAMPLE_MS = 2000;
const STALL_MS = 3000;

type PreviewFrameRate =
  | { status: 'checking' | 'stalled' | 'unavailable' }
  | { status: 'measured'; fps: number };

export function usePreviewFrameRate(videoRef: RefObject<HTMLVideoElement>, stream: MediaStream | null) {
  const [sample, setSample] = useState<{ stream: MediaStream; result: PreviewFrameRate }>();

  useEffect(() => {
    const video = videoRef.current;
    if (!stream || !video) return;
    const report = (result: PreviewFrameRate) => setSample({ stream, result });
    if (!video.requestVideoFrameCallback) {
      report({ status: 'unavailable' });
      return;
    }
    let anchor: { now: number; count: number } | undefined;
    let lastFrameAt = performance.now();
    let frameId: number;
    let stalled = false;
    const record: VideoFrameRequestCallback = (now, frame) => {
      if (stalled) {
        stalled = false;
        report({ status: 'checking' });
      }
      if (!anchor || frame.presentedFrames < anchor.count) {
        anchor = { now, count: frame.presentedFrames };
      }
      lastFrameAt = now;
      const elapsedMs = now - anchor.now;
      if (elapsedMs >= SAMPLE_MS) {
        const fps = Math.round((frame.presentedFrames - anchor.count) * 1000 / elapsedMs);
        report({ status: 'measured', fps });
        anchor = { now, count: frame.presentedFrames };
      }
      frameId = video.requestVideoFrameCallback(record);
    };
    frameId = video.requestVideoFrameCallback(record);
    const expiry = window.setInterval(() => {
      if (!stalled && performance.now() - lastFrameAt >= STALL_MS) {
        stalled = true;
        anchor = undefined;
        report({ status: 'stalled' });
      }
    }, 500);
    return () => {
      video.cancelVideoFrameCallback(frameId);
      window.clearInterval(expiry);
    };
  }, [stream, videoRef]);

  return sample && sample.stream === stream ? sample.result : { status: 'checking' } as const;
}
