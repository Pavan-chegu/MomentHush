import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, StopCircle } from 'lucide-react';
import type { CameraProfile } from '@/services/camera/capture';
import type { SignalQuality } from '@/types/metrics';
import { SignalQualityBadge } from './SignalQualityBadge';
import { usePreviewFraming } from './usePreviewFraming';
import { usePreviewFrameRate } from './usePreviewFrameRate';

interface CameraPreviewProps {
  stream: MediaStream | null;
  quality: SignalQuality;
  hint?: string;
  onStopCamera?: () => void;
  showFramingGuide?: boolean;
  compact?: boolean;
  showCameraTools?: boolean;
  cameraCheck?: { profile: CameraProfile; sdkReportsLowFps: boolean };
  reducedMotion?: boolean;
}

// Advisory threshold for a preview that requests 30 fps.
const SLOW_PREVIEW_FPS = 24;

function getCameraCheckHint(
  frameRate: ReturnType<typeof usePreviewFrameRate>,
  { profile, sdkReportsLowFps }: NonNullable<CameraPreviewProps['cameraCheck']>,
) {
  if (frameRate.status === 'stalled') {
    return 'No preview frames arriving. Close other apps using the webcam, then stop and restart the camera.';
  }
  if (sdkReportsLowFps || (frameRate.status === 'measured' && frameRate.fps < SLOW_PREVIEW_FPS)) {
    const issue = sdkReportsLowFps ? 'SmartSpectra reports slow capture.' : 'The preview is running slowly.';
    const fix = profile === 'standard'
      ? 'Switch to Low load below.'
      : 'Add steady front lighting and close other apps using the webcam. If it stays slow, turn off Auto-frame.';
    return `${issue} ${fix}`;
  }
  if (frameRate.status === 'unavailable') {
    return 'Preview FPS is unavailable. Use Breath Mirror to check live tracking.';
  }
  if (frameRate.status === 'checking') {
    return 'Checking the preview over a few seconds…';
  }
  return 'Preview frame rate looks good. Watch for Tracking in Breath Mirror.';
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({
  stream,
  quality,
  hint,
  onStopCamera,
  showFramingGuide = true,
  compact = false,
  showCameraTools = false,
  cameraCheck,
  reducedMotion = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [autoFrame, setAutoFrame] = useState(true);
  const { crop, unavailable } = usePreviewFraming(videoRef, stream, showCameraTools && autoFrame);
  const frameRate = usePreviewFrameRate(videoRef, showCameraTools ? stream : null);
  const fps = frameRate.status === 'measured' ? frameRate.fps : undefined;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream) {
      el.srcObject = stream;
      void el.play().catch(() => {
        // Autoplay may settle once frames arrive
      });
    } else {
      el.srcObject = null;
    }
  }, [stream]);

  const preview = (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-950/80 shadow-calm ${
        compact ? 'aspect-[4/3]' : 'aspect-video'
      }`}
    >
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute h-full w-full max-w-none -scale-x-100 object-contain ${reducedMotion ? '' : 'motion-safe:transition-[top,left,width,height] motion-safe:duration-300'}`}
          aria-label="Live camera preview (mirrored locally for positioning; not recorded)"
          style={crop && autoFrame ? {
            left: `${-100 * crop.left / crop.width}%`,
            top: `${-100 * crop.top / crop.height}%`,
            width: `${100 / crop.width}%`,
            height: `${100 / crop.height}%`,
          } : { left: 0, top: 0 }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/80 text-slate-400">
            <CameraOff className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-200">Camera inactive</p>
            <p className="text-xs text-slate-400">
              Your camera only activates after you give explicit consent.
            </p>
          </div>
        </div>
      )}

      {/* Subtle framing guide for face + upper chest */}
      {stream && showFramingGuide && !crop && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center">
            <div
              className={`rounded-full border-2 border-dashed ${
                quality === 'AVAILABLE'
                  ? 'border-emerald-300/60'
                  : quality === 'LOW_QUALITY'
                  ? 'border-amber-300/70'
                  : 'border-white/35'
              } ${compact ? 'h-24 w-20' : 'h-32 w-24'}`}
            />
            <div
              className={`-mt-2 rounded-t-[44px] border-2 border-b-0 border-dashed ${
                quality === 'AVAILABLE'
                  ? 'border-emerald-300/45'
                  : quality === 'LOW_QUALITY'
                  ? 'border-amber-300/55'
                  : 'border-white/25'
              } ${compact ? 'h-16 w-40' : 'h-24 w-56'}`}
            />
          </div>
        </div>
      )}

      {/* Top overlay status */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-slate-950/80 to-transparent p-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-sm">
            <Camera className="h-3 w-3 text-accent-moss" aria-hidden="true" />
            {stream ? 'Not recorded' : 'Off'}
          </span>
          <SignalQualityBadge state={quality} compact />
        </div>

        {stream && onStopCamera && (
          <button
            type="button"
            onClick={onStopCamera}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-600/70 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-200 backdrop-blur-sm transition hover:border-rose-400/60 hover:bg-rose-950/70 hover:text-rose-100"
          >
            <StopCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Stop camera
          </button>
        )}
      </div>

      {/* Bottom hint overlay */}
      {(hint || (stream && showCameraTools)) && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/65 to-transparent px-4 pb-3 pt-6">
          {hint && <p className="text-xs font-medium text-slate-100">{hint}</p>}
          {stream && showCameraTools && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-100">
              <button type="button" aria-pressed={autoFrame} disabled={unavailable}
                onClick={() => setAutoFrame((on) => !on)}
                className="rounded-full border border-slate-400/55 bg-slate-950/80 px-2.5 py-1 disabled:opacity-60">
                {unavailable ? 'Auto-frame unavailable' : autoFrame ? 'Auto-frame on' : 'Auto-frame off'}
              </button>
              {crop && autoFrame && <span>Preview centered</span>}
              {!cameraCheck && fps !== undefined && (
                <span className="ml-auto tabular-nums">Preview {fps} fps</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (!stream || !cameraCheck) return preview;

  return (
    <>
      {preview}
      <div className="mt-3 rounded-xl border border-slate-700/60 px-3 py-2 text-xs text-slate-300">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="font-medium text-slate-100">Camera frame-rate check</p>
          {fps !== undefined && <p className="tabular-nums">Preview {fps} fps</p>}
        </div>
        <p role="status" className="mt-1">{getCameraCheckHint(frameRate, cameraCheck)}</p>
      </div>
    </>
  );
};
