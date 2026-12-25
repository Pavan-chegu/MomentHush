import React, { useEffect, useRef } from 'react';
import { History, Moon, Shield, Sun, Waves, X } from 'lucide-react';
import { ProgressIndicator } from '@/components/ProgressIndicator';
import { BreathingScreen } from '@/features/breathing/BreathingScreen';
import { HistoryPanel } from '@/features/history/HistoryPanel';
import { BaselineScreen } from '@/features/measurement/BaselineScreen';
import { CameraSetupScreen } from '@/features/measurement/CameraSetupScreen';
import { PostMeasurementScreen } from '@/features/measurement/PostMeasurementScreen';
import { ConsentScreen } from '@/features/onboarding/ConsentScreen';
import { PrivacyPanel } from '@/features/onboarding/PrivacyPanel';
import { ScenarioScreen } from '@/features/onboarding/ScenarioScreen';
import { WelcomeScreen } from '@/features/onboarding/WelcomeScreen';
import { PostSelfAssessmentScreen } from '@/features/preparation/PostSelfAssessmentScreen';
import { PreparationScreen } from '@/features/preparation/PreparationScreen';
import { SessionSummaryScreen } from '@/features/preparation/SessionSummaryScreen';
import { WarmUpScreen } from '@/features/warmup/WarmUpScreen';
import { PracticeCoach } from '@/features/warmup/PracticeCoach';
import { useSessionStore } from '@/store/session-store';

export const App: React.FC = () => {
  const initializeApp = useSessionStore((s) => s.initializeApp);
  const sessionState = useSessionStore((s) => s.sessionState);
  const overlay = useSessionStore((s) => s.overlay);
  const breathPreview = useSessionStore((s) => s.breathPreview);
  const planningPreview = useSessionStore(s => s.planningPreview);
  const isPreview = breathPreview !== 'off';
  const setOverlay = useSessionStore((s) => s.setOverlay);
  const timerOnly = useSessionStore(s => s.currentSession?.mode === 'TIMER_ONLY');
  const cameraActive = useSessionStore((s) => s.cameraActive);
  const cancelSession = useSessionStore((s) => s.cancelSession);
  const savedSessions = useSessionStore((s) => s.savedSessions);
  const settings = useSessionStore((s) => s.settings);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const previousScreen = useRef({ overlay, sessionState, isPreview });

  useEffect(() => {
    const previous = previousScreen.current;
    previousScreen.current = { overlay, sessionState, isPreview };
    if (overlay === 'none' && (previous.overlay === 'coach' || previous.overlay === 'warmup')) {
      document.getElementById(sessionState === 'IDLE' ? 'practice-from-welcome' : 'practice-from-summary')?.focus();
    } else if (overlay === 'warmup' && previous.overlay === 'coach') {
      document.getElementById('practice-studio-heading')?.focus();
    } else if (overlay === 'none' && sessionState === 'IDLE' && previous.isPreview) {
      document.getElementById('try-breath-mirror')?.focus();
    } else if (overlay === 'none' && (isPreview || previous.isPreview) &&
      (sessionState !== previous.sessionState || breathPreview === 'expired')) {
      document.querySelector<HTMLElement>('main h2')?.focus();
    }
  }, [overlay, sessionState, isPreview, breathPreview]);

  useEffect(() => {
    void initializeApp();
    return () => {
      // Ensure camera shuts down on unmount
      void useSessionStore.getState().stopCamera();
    };
  }, [initializeApp]);

  // Sync light/dark theme class cleanly onto <html>
  useEffect(() => {
    document.documentElement.classList.toggle('theme-light', settings.theme === 'light');
    document.documentElement.classList.toggle('reduce-motion', settings.reducedMotion);
  }, [settings.theme, settings.reducedMotion]);

  // Escape closes any active overlay panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlay !== 'none') {
        setOverlay('none');
      } else if (e.key === 'Escape' && isPreview) {
        void cancelSession();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlay, setOverlay, isPreview, cancelSession]);

  const isInActiveFlow =
    sessionState !== 'IDLE' &&
    sessionState !== 'SESSION_SUMMARY' &&
    sessionState !== 'COMPLETED';

  const renderScreen = () => {
    if (overlay === 'history') return <HistoryPanel />;
    if (overlay === 'privacy') return <PrivacyPanel />;
    if (overlay === 'warmup') return <WarmUpScreen />;
    if (overlay === 'coach') return <PracticeCoach />;

    if (planningPreview) return <ScenarioScreen />;
    switch (sessionState) {
      case 'IDLE':
        return <WelcomeScreen />;
      case 'SCENARIO_SELECTED':
        return <ScenarioScreen />;
      case 'CONSENT_PENDING':
        return <ConsentScreen />;
      case 'CAMERA_INITIALIZING':
        return <CameraSetupScreen />;
      case 'BASELINE_MEASUREMENT':
        return <BaselineScreen />;
      case 'BASELINE_READY':
      case 'USER_SELF_ASSESSMENT':
        return <PreparationScreen />;
      case 'BREATHING_EXERCISE':
        return <BreathingScreen />;
      case 'POST_MEASUREMENT':
        return <PostMeasurementScreen />;
      case 'POST_SELF_ASSESSMENT':
        return <PostSelfAssessmentScreen />;
      case 'SESSION_SUMMARY':
      case 'COMPLETED':
        return <SessionSummaryScreen />;
      default:
        return <WelcomeScreen />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top calm app bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/70 bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <button
            type="button"
            onClick={() => {
              setOverlay('none');
              if (isPreview) {
                void cancelSession();
              } else if (sessionState !== 'IDLE' && sessionState !== 'SESSION_SUMMARY') {
                if (
                  window.confirm('End your current preparation session and return home?')
                ) {
                  void cancelSession();
                }
              } else if (sessionState === 'SESSION_SUMMARY') {
                void cancelSession();
              }
            }}
            className="flex items-center gap-2.5 text-left transition hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-accent-moss/35 bg-accent-moss/20">
              <Waves className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
            </span>
            <span className="leading-none">
              <span className="block text-sm font-semibold tracking-tight text-white">
                MomentHush
              </span>
              <span className="block text-[10px] text-slate-400">
                Personal preparation
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            {cameraActive && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-950/40 px-2.5 py-1 text-[11px] font-medium text-emerald-200 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Camera active
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${settings.theme === 'dark' ? 'cream' : 'pine'} theme`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 p-1.5 text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              disabled={isPreview}
              onClick={() => setOverlay(overlay === 'history' ? 'none' : 'history')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                overlay === 'history'
                  ? 'border-accent-pear bg-accent-pear/20 text-white'
                  : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
              {savedSessions.length > 0 && (
                <span className="rounded-full bg-slate-800 px-1.5 text-[10px] text-slate-300 tabular-nums">
                  {savedSessions.length}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isPreview}
              onClick={() => setOverlay(overlay === 'privacy' ? 'none' : 'privacy')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                overlay === 'privacy'
                  ? 'border-accent-pear bg-accent-pear/20 text-white'
                  : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Privacy</span>
            </button>

            {isInActiveFlow && overlay === 'none' && (
              <button
                type="button"
                onClick={() => {
                  if (isPreview || window.confirm('Cancel this session and stop the camera?')) {
                    void cancelSession();
                  }
                }}
                aria-label={isPreview ? 'Close Breath Mirror preview' : 'Cancel session'}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-950/40 hover:text-rose-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Progress stepper during session */}
      {overlay === 'none' && sessionState !== 'IDLE' && !isPreview && (
        <div className="border-b border-slate-800/50 bg-canvas-soft/40 px-5 py-3">
          <ProgressIndicator sessionState={sessionState} timerOnly={timerOnly} />
        </div>
      )}

      {/* Main screen content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-8">
        <div key={overlay === 'none' ? sessionState + (planningPreview ? '-plan' : '') : overlay} className={settings.reducedMotion ? undefined : 'screen-enter'}>
          {renderScreen()}
        </div>
      </main>

      {/* Quiet footer disclaimer */}
      <footer className="border-t border-slate-900/80 px-5 py-3 text-center text-[11px] text-slate-500">
        MomentHush · For personal preparation and reflection.
      </footer>
    </div>
  );
};

export default App;
