import { Aperture, Radio } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { MIRROR_TIMEOUT_MS, readBreathMirror } from '@/services/smartspectra/breath-mirror';
import { isCaptureClear } from '@/services/smartspectra/signal-quality';
import { liveReading } from '@/features/breathing/Garden';
import { SignalWaveform } from '@/components/SignalWaveform';
import type { LiveMetricsState } from '@/types/metrics';
import { useSessionStore } from '@/store/session-store';
import tuckfern from '@/assets/tuckfern.png';

export function BreathMirror({ live, reducedMotion, compact = false, cameraActive = true, cameraBusy = false }: {
  live: LiveMetricsState;
  reducedMotion: boolean;
  compact?: boolean;
  cameraActive?: boolean;
  cameraBusy?: boolean;
}) {
  const headingId = useId();
  const motionDisabled = reducedMotion ||
    (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const ticker = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(ticker);
  }, []);
  const traceFresh = live.lastTraceAt !== undefined && now - live.lastTraceAt < MIRROR_TIMEOUT_MS;
  const preview = useSessionStore(s => s.breathPreview === 'active');
  const stable = cameraActive ? liveReading(live, now) : undefined;
  const raw = !stable && preview && cameraActive && traceFresh && !live.lastError &&
    isCaptureClear(live.processingStatus, live.validationCode) ? readBreathMirror(live.waveform, true) : undefined;
  const reading = stable ?? raw;
  const rawOnly = !!raw;
  const canvas = useRef<HTMLCanvasElement>(null);
  const channel = reading?.channel;
  const hasTracked = useRef(false);
  useEffect(() => { if (channel) hasTracked.current = true; }, [channel]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 320, 40);
    if (!channel) return;
    const trace = live.waveform.filter(p => (rawOnly || p[`${channel}Stable`]) && Number.isFinite(p[channel])).slice(-40);
    if (trace.length < 2) return;
    const values = trace.map(p => p[channel]!);
    const min = Math.min(...values);
    const range = Math.max(...values) - min || 1;
    ctx.beginPath();
    values.forEach((value, index) => {
      const x = index * 320 / (values.length - 1);
      const y = 35 - 30 * (value - min) / range;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = rawOnly ? '#edc787' : '#a2c074';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [channel, live.waveform, rawOnly]);
  const paused = hasTracked.current || Boolean(live.lastError) || live.overallQuality === 'LOW_QUALITY' ||
    (live.lastTraceAt !== undefined && !traceFresh);
  const label = rawOnly ? 'Live motion' : reading ? 'Tracking'
    : live.lastError ? 'Tracking stopped'
    : !cameraActive ? (cameraBusy ? 'Starting camera' : 'Camera off')
    : paused ? 'Tracking paused' : 'Waiting for a steady trace';
  const scale = reading && !motionDisabled ? 0.86 + reading.level * 0.27 : 1;
  const feedback = live.lastError ? live.lastError.message
    : !cameraActive ? (cameraBusy ? 'Getting SmartSpectra ready.' : 'Live breathing tracking needs an active camera.')
    : raw ? `Raw SmartSpectra ${raw.channel} motion. Waiting for a stable breathing signal.`
    : reading
    ? motionDisabled
      ? `Tracking breathing motion at your ${reading.channel}.`
      : `Tuckfern moves with the breathing motion detected at your ${reading.channel}.`
    : live.overallQuality === 'LOW_QUALITY' ? live.validationHint
    : paused ? 'Face the camera and keep your upper chest in view to resume tracking.'
    : 'Keep your upper chest in view and breathe comfortably.';

  return (
    <section className={`mh-garden mirror-panel flex h-full flex-col rounded-[1.65rem] ${compact ? "p-4" : "min-h-64 p-5 sm:p-6"}`} aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-white">
          <Aperture className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
          Breath Mirror
        </h3>
        <span role="status" className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/70 px-2.5 py-1 text-xs text-slate-300">
          <Radio className={`h-3.5 w-3.5 ${reading ? 'text-accent-moss-soft' : 'text-slate-400'}`} aria-hidden="true" />
          {label}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center py-3" aria-hidden="true">
        <img src={tuckfern} alt="" className={`mirror-mascot w-full ${compact ? "max-w-36" : "max-w-72"} ${motionDisabled ? 'mirror-mascot-still' : ''}`}
          style={{ transform: `scale(${scale})` }} />
      </div>
      <div hidden={compact} className={compact ? "hidden" : "mb-3 flex justify-center gap-6"} aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => <span className={`mh-leaf ${motionDisabled ? '' : 'mirror-mascot'}`} key={i}
          style={{ transform: `rotate(${(i - 2) * 16}deg) scale(${reading && !motionDisabled ? 0.85 + 0.3 * reading.level : 1})` }} />)}
      </div>
      <canvas ref={canvas} width={320} height={40} className="mx-auto mb-3 h-10 w-full max-w-80" aria-hidden="true" />
      <p className="mb-2 text-center text-sm text-slate-300">
        {feedback}
      </p>
      <details className="text-xs text-slate-300">
        <summary className="cursor-pointer">How does this work?</summary>
        <p className="my-2">{rawOnly ? 'Unconfirmed motion is shown only in this preview and does not count toward your garden.' : reading ? `Fresh, stable ${reading.channel} motion from SmartSpectra.` : 'The garden rests until SmartSpectra delivers a fresh, stable breathing trace.'}</p>
        <SignalWaveform points={reading ? live.waveform.slice(-40) : []} chestStable={live.chestStable}
          abdomenStable={live.abdomenStable} height={85} />
      </details>
    </section>
  );
}

export function SessionBreathMirror({ compact = false }: { compact?: boolean }) {
  const live = useSessionStore(s => s.live);
  const cameraActive = useSessionStore(s => s.cameraActive);
  const cameraBusy = useSessionStore(s => s.cameraBusy);
  const reducedMotion = useSessionStore(s => s.settings.reducedMotion);

  return <BreathMirror live={live} cameraActive={cameraActive} cameraBusy={cameraBusy}
    reducedMotion={reducedMotion} compact={compact} />;
}
