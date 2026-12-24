import { useEffect, useState, type RefObject } from 'react';
import { previewCrop, type PreviewCrop, type PreviewFace } from '@/services/camera/framing';

export function usePreviewFraming(
  videoRef: RefObject<HTMLVideoElement>,
  stream: MediaStream | null,
  enabled: boolean,
) {
  const [crop, setCrop] = useState<PreviewCrop>();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    setCrop(undefined);
    setUnavailable(false);
    const video = videoRef.current;
    if (!enabled || !stream || !video) return;
    if (typeof Worker === 'undefined' || typeof createImageBitmap === 'undefined') {
      setUnavailable(true);
      return;
    }

    let worker: Worker | undefined;
    let active = true;
    let busy = false;
    let consecutiveFaces = 0;
    let lastFrameTime = -1;
    const interval = window.setInterval(async () => {
      if (!worker || busy || document.hidden || !video.videoWidth || video.readyState < 2) return;
      if (video.currentTime === lastFrameTime) {
        consecutiveFaces = 0;
        setCrop(undefined);
        return;
      }
      lastFrameTime = video.currentTime;
      busy = true;
      try {
        const width = 224;
        const frame = await createImageBitmap(video, {
          resizeWidth: width,
          resizeHeight: Math.round((width * video.videoHeight) / video.videoWidth),
        });
        if (active && worker) worker.postMessage(frame, [frame]);
        else frame.close();
      } catch {
        busy = false;
        if (active) setCrop(undefined);
      }
    }, 500);

    const updateCrop = ({ data: face }: MessageEvent<PreviewFace | undefined>) => {
      if (!active) return;
      busy = false;
      const viewport = video.parentElement;
      if (!face || !viewport?.clientWidth || !viewport.clientHeight) {
        consecutiveFaces = 0;
        setCrop(undefined);
        return;
      }
      consecutiveFaces += 1;
      if (consecutiveFaces < 2) return;
      setCrop(previewCrop(
        face,
        video.videoWidth / video.videoHeight,
        viewport.clientWidth / viewport.clientHeight,
      ));
    };
    const workerUnavailable = () => {
      active = false;
      window.clearInterval(interval);
      worker?.terminate();
      setCrop(undefined);
      setUnavailable(true);
    };
    void import('@/services/camera/framing.worker?worker&inline').then(({ default: FramingWorker }) => {
      if (!active) return;
      worker = new FramingWorker();
      worker.onmessage = updateCrop;
      worker.onerror = workerUnavailable;
    }).catch(() => {
      if (active) workerUnavailable();
    });
    return () => {
      active = false;
      window.clearInterval(interval);
      worker?.terminate();
    };
  }, [stream, enabled, videoRef]);

  return { crop, unavailable };
}
