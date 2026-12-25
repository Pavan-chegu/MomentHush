import { SCENARIOS } from '@/utils/constants';
import { ArrowRight, Briefcase, Clock3, MicOff, ShieldCheck, Trash2, Waves } from 'lucide-react';
import { useSessionStore } from '@/store/session-store';
import { getScenarioDefinition } from '@/utils/constants';
import tuckfern from '@/assets/tuckfern.png';

export function WelcomeScreen() {
  const startNewFlow = useSessionStore((s) => s.startNewFlow);
  const startBreathPreview = useSessionStore((s) => s.startBreathPreview);
  const startRoutine = useSessionStore((s) => s.startRoutine);
  const removeRoutine = useSessionStore((s) => s.removeRoutine);
  const routines = useSessionStore((s) => s.routines);
  const setOverlay = useSessionStore((s) => s.setOverlay);
  const sdkConfig = useSessionStore((s) => s.sdkConfig);
  const sdkConfigLoaded = useSessionStore((s) => s.sdkConfigLoaded);
  const isDesktop = useSessionStore((s) => s.isElectronBridgeAvailable);

  return (
    <div className="space-y-8">
      <section className="welcome-hero relative isolate grid items-center overflow-hidden rounded-[2rem] border px-6 py-10 sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:px-14 lg:py-14">
        <div className="relative z-10 max-w-xl">
          <p className="mb-5 flex items-center gap-2 text-sm font-medium text-accent-moss-soft">
            <Clock3 className="h-4 w-4" aria-hidden="true" /> A 4–5 minute reset
          </p>
          <h1 className="hero-heading text-white">
            What are you getting ready for?
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-300">
            Get ready for an interview, presentation, or tough conversation. Take a baseline,
            follow a breathing guide, and see what changed.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" onClick={startNewFlow} className="welcome-primary">
              Start a session <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button id="try-breath-mirror" type="button" onClick={startBreathPreview}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-accent-pear-soft/60">
              Try Breath Mirror
            </button>
            <button id="practice-from-welcome" type="button" onClick={() => setOverlay('coach')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-accent-pear-soft/60">
              Practice a question
            </button>
          </div>
          <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
            <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-accent-moss-soft" aria-hidden="true" />
            Camera optional. No video recording.
          </p>
        </div>
        <figure className="mascot-portrait relative mx-auto mt-8 flex min-h-44 w-full max-w-[390px] flex-col items-center justify-center overflow-hidden rounded-[1.5rem] px-2 pb-5 lg:my-0 lg:ml-auto">
          <img src={tuckfern} alt="A soft felt grub with a green head and a sprout on its tail" className="w-full" />
          <figcaption className="text-sm font-medium">Tuckfern, your breathing companion</figcaption>
        </figure>
      </section>

      {sdkConfigLoaded && (!isDesktop || !sdkConfig.hasApiKey) && (
        <p role="status" className="glass-card rounded-xl px-4 py-3 text-sm text-slate-300">
          {isDesktop
            ? 'Timer mode is ready. Add SMARTSPECTRA_API_KEY to .env and restart to enable camera sensing.'
            : 'Timer mode is ready. Open the MomentHush desktop window for camera sensing.'}
        </p>
      )}

      <section aria-label="Choose a situation" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map(item => <button key={item.id} className="mh-choice text-left" onClick={() => {
          startNewFlow();
          useSessionStore.getState().selectScenario(item.id);
        }}>
          <strong className="block">{item.label}</strong><span className="text-xs">{item.description}</span>
        </button>)}
      </section>

      {routines.length > 0 && (
        <section aria-labelledby="routines-heading">
          <h2 id="routines-heading" className="mb-3 text-sm font-semibold text-white">Saved routines</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {routines.slice(0, 4).map((routine) => (
              <div key={routine.id} className="glass-card group flex items-center gap-2 rounded-2xl transition hover:border-accent-pear/50">
                <button type="button" onClick={() => startRoutine(routine)} className="flex flex-1 items-center gap-3 p-3.5 text-left">
                  <span className="rounded-xl bg-accent-pear/15 p-2.5 text-accent-pear-soft">
                    <Briefcase className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{routine.name}</span>
                    <span className="mt-0.5 block text-xs text-slate-400">
                      {getScenarioDefinition(routine.scenario).shortLabel} · {routine.exerciseDurationSeconds}s breathing
                    </span>
                  </span>
                  <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-accent-pear-soft" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => removeRoutine(routine.id)} aria-label={`Remove routine ${routine.name}`}
                  className="mr-2 rounded-lg p-2 text-slate-400 hover:bg-rose-950/40 hover:text-rose-200">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5"><Waves className="h-3.5 w-3.5" aria-hidden="true" /> Sensing by Presage SmartSpectra</span>
        <span className="inline-flex items-center gap-1.5"><MicOff className="h-3.5 w-3.5" aria-hidden="true" /> Practice without a microphone</span>
      </div>
    </div>
  );
}
