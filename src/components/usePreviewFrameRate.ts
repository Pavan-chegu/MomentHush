import { useEffect, useState, type RefObject } from 'react';

export function usePreviewFrameRate(videoRef: RefObject<HTMLVideoElement>, stream: MediaStream | null) {
  const [fps, setFps] = useState<number>();

  useEffect(() => {
    setFps(undefined);
    const video = videoRef.current;
    if (!stream || !video?.requestVideoFrameCallback) return;
    let anchor: VideoFrameCallbackMetadata | undefined;
    let lastFrameAt = performance.now();
    let frameId: number;
    const record: VideoFrameRequestCallback = (now, frame) => {
      if (!anchor || now - lastFrameAt > 1500 || frame.mediaTime < anchor.mediaTime) anchor = frame;
      lastFrameAt = now;
      const duration = frame.mediaTime - anchor.mediaTime;
      if (duration >= 1.5) {
        setFps(Math.round((frame.presentedFrames - anchor.presentedFrames) / duration));
        anchor = frame;
      }
      frameId = video.requestVideoFrameCallback(record);
    };
    frameId = video.requestVideoFrameCallback(record);
    const expiry = window.setInterval(() => {
      if (performance.now() - lastFrameAt > 1500) setFps(undefined);
    }, 1000);
    return () => {
      video.cancelVideoFrameCallback(frameId);
      window.clearInterval(expiry);
    };
  }, [stream, videoRef]);

  return fps;
}
