import React from 'react';
import { ExternalLink, Shield, Trash2, X } from 'lucide-react';
import { useSessionStore } from '@/store/session-store';

export const PrivacyPanel: React.FC = () => {
  const sdkConfig = useSessionStore((s) => s.sdkConfig);
  const settings = useSessionStore((s) => s.settings);
  const savedSessions = useSessionStore((s) => s.savedSessions);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const clearAllHistory = useSessionStore((s) => s.clearAllHistory);
  const setOverlay = useSessionStore((s) => s.setOverlay);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Privacy &amp; Settings
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Control local persistence, measurement duration, motion, and review SDK data
            handling.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOverlay('none')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Close
        </button>
      </div>

      {/* SDK Status */}
      <div className="glass-card space-y-3 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">SmartSpectra SDK status</h3>
        <div className="grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <span className="text-slate-400">API key</span>
            <p
              className={`mt-1 font-semibold ${
                sdkConfig.hasApiKey ? 'text-accent-moss-soft' : 'text-amber-300'
              }`}
            >
              {sdkConfig.hasApiKey ? 'Configured (.env)' : 'Not set'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <span className="text-slate-400">SDK telemetry</span>
            <p className="mt-1 font-semibold text-slate-100">
              {sdkConfig.enableTelemetry ? 'Enabled' : 'Disabled (false)'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <span className="text-slate-400">SDK version</span>
            <p className="mt-1 font-semibold text-slate-100">{sdkConfig.sdkVersion}</p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Setting <code className="rounded bg-slate-800 px-1 py-0.5">enableTelemetry = false</code>{' '}
          disables diagnostic session-summary and readiness telemetry. The SDK still sends
          authenticated service requests required for measurement operation.
        </p>
        <a
          href="https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-pear-soft hover:underline"
        >
          Read Presage SDK Telemetry &amp; Privacy docs
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      {/* Preferences */}
      <div className="glass-card space-y-4 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">Session preferences</h3>

        <label className="flex items-center justify-between gap-4 text-xs">
          <div>
            <p className="font-medium text-slate-100">Baseline capture duration</p>
            <p className="text-slate-400">
              60s allows optional HRV calculation alongside pulse and breathing.
            </p>
          </div>
          <select
            value={settings.baselineDurationSeconds}
            onChange={(e) => {
              const sec = Number(e.target.value);
              updateSettings({
                baselineDurationSeconds: sec,
                postDurationSeconds: sec,
              });
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
          >
            <option value={30}>30 seconds (no HRV)</option>
            <option value={45}>45 seconds</option>
            <option value={60}>60 seconds (recommended)</option>
          </select>
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-800 pt-4 text-xs">
          <div>
            <p className="font-medium text-slate-100">Gentle breathing audio cues</p>
            <p className="text-slate-400">
              Soft synthesized tones on inhale and exhale (muted by default).
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.audioCuesEnabled}
            onChange={(e) => updateSettings({ audioCuesEnabled: e.target.checked })}
            className="h-4 w-4 accent-pear-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-800 pt-4 text-xs">
          <div>
            <p className="font-medium text-slate-100">Reduced motion</p>
            <p className="text-slate-400">
              Keep the breathing orb stationary and rely on the text and progress bar.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
            className="h-4 w-4 accent-pear-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-800 pt-4 text-xs">
          <div>
            <p className="font-medium text-slate-100">Auto-save completed summaries</p>
            <p className="text-slate-400">
              Saves minimal summary values locally only (never video or raw waveforms).
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSaveSessions}
            onChange={(e) => updateSettings({ autoSaveSessions: e.target.checked })}
            className="h-4 w-4 accent-pear-500"
          />
        </label>
      </div>

      {/* Data policy summary & deletion */}
      <div className="glass-card space-y-3 rounded-2xl p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Shield className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
          Data handling summary
        </div>
        <ul className="space-y-1.5 text-xs text-slate-300">
          <li>• Camera frames: never recorded or saved by MomentHush.</li>
          <li>• Breathing waveforms: live in-memory feedback only; not persisted.</li>
          <li>• Facial expressions: deliberately excluded from MVP.</li>
          <li>• Practice Studio (V3): mic stays off; draft notes stay in memory only.</li>
          <li>• Cloud backend / third-party AI: none in MomentHush.</li>
          <li>• Saved local sessions: {savedSessions.length}</li>
        </ul>

        <div className="pt-2">
          <button
            type="button"
            disabled={savedSessions.length === 0}
            onClick={() => {
              if (window.confirm('Delete all locally saved MomentHush session data?')) {
                void clearAllHistory();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-4 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-900/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete all locally saved sessions
          </button>
        </div>
      </div>
    </div>
  );
};
