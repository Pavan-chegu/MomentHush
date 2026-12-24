import React from 'react';
import { ArrowRight, CameraOff } from 'lucide-react';
import { ReadinessScale } from '@/components/ReadinessScale';
import { useSessionStore } from '@/store/session-store';

export const PostSelfAssessmentScreen: React.FC = () => {
  const currentSession = useSessionStore((s) => s.currentSession);
  const setSelfAssessmentAfter = useSessionStore((s) => s.setSelfAssessmentAfter);
  const finishSummaryAndComplete = useSessionStore((s) => s.finishSummaryAndComplete);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <span className="text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
          Personal reflection
        </span>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          One quick check-in before your summary
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Your camera has been turned off automatically. Record how prepared you feel in
          your own words.
        </p>
      </div>

      {currentSession?.mode === 'BIOMETRIC' && (
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-950/35 px-3 py-1.5 text-xs text-emerald-200">
          <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
          Camera stopped and released
        </div>
      )}

      <div className="glass-card rounded-2xl p-6">
        <ReadinessScale
          value={currentSession?.selfAssessmentAfter}
          onChange={setSelfAssessmentAfter}
          title="How prepared do you feel now?"
          subtitle="Stored separately from your physiological measurements — never inferred or scored."
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={!currentSession?.selfAssessmentAfter}
          onClick={finishSummaryAndComplete}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-pear px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-45"
        >
          View session summary
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
