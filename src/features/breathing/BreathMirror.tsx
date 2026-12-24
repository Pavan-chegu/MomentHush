import { Aperture, Radio } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MIRROR_TIMEOUT_MS, readBreathMirror } from '@/services/smartspectra/breath-mirror';
import { isCaptureClear } from '@/services/smartspectra/signal-quality';
import type { LiveMetricsState } from '@/types/metrics';
import tuckfern from '@/assets/tuckfern.png';

export function BreathMirror({ live, reducedMotion }: {
  live: LiveMetricsState;
  reducedMotion: boolean;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const ticker = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(ticker);
  }, []);
  const captureClear = !live.lastError && isCaptureClear(live.processingStatus, live.validationCode);
  const traceFresh = live.lastTraceAt !== undefined && now - live.lastTraceAt < MIRROR_TIMEOUT_MS;
  const reading = captureClear && traceFresh ? readBreathMirror(live.waveform) : undefined;
  const paused = Boolean(live.lastError) || live.overallQuality === 'LOW_QUALITY' ||
    (live.lastTraceAt !== undefined && !traceFresh);
  const label = reading ? 'Tracking' : paused ? 'Tracking paused' : 'Waiting for a steady trace';
  const scale = reading && !reducedMotion ? 0.86 + reading.level * 0.27 : 1;
  const feedback = reading ? `Live movement from your ${reading.channel} trace.`
    : live.overallQuality === 'LOW_QUALITY' ? live.validationHint
    : paused ? 'Waiting for fresh camera readings.'
    : 'Keep your upper chest in view and breathe comfortably.';

  return (
    <section className="mirror-panel flex h-full min-h-64 flex-col rounded-[1.65rem] p-5 sm:p-6" aria-labelledby="mirror-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="mirror-heading" className="flex items-center gap-2 text-sm font-semibold text-white">
          <Aperture className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
          Breath Mirror
        </h3>
        <span role="status" className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/70 px-2.5 py-1 text-xs text-slate-300">
          <Radio className={`h-3.5 w-3.5 ${reading ? 'text-accent-moss-soft' : 'text-slate-400'}`} aria-hidden="true" />
          {label}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center py-3" aria-hidden="true">
        <img src={tuckfern} alt="" className={`mirror-mascot w-full max-w-72 ${reducedMotion ? 'mirror-mascot-still' : ''}`}
          style={{ transform: `scale(${scale})` }} />
      </div>
      <p className="min-h-10 text-center text-sm text-slate-300">
        {feedback}
      </p>
    </section>
  );
}
