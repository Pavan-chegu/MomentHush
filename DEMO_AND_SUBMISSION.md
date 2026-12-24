# MomentHush — Presage SmartSpectra Challenge (Round Two) Submission Pack

**Tag:** `#presagechallenge`

**Primary Category:** Best Overall Human-Sensing App

**Secondary Category:** Best Accessibility or Wellbeing Use

---

## DEV.to Submission Draft

### *MomentHush · A quiet minute before the big moment*

#### What I Built
Most interview and presentation tools focus entirely on *what* you want to say. **MomentHush** is a calm desktop preparation assistant built with **Electron, React, TypeScript**, and the **Presage SmartSpectra SDK (`@smartspectra/node-sdk@3.5.0`)** that helps people prepare *themselves* before high-pressure moments.

Instead of diagnosing stress or claiming to measure confidence, MomentHush guides users through an honest, ~4–5 minute feedback loop:

`Measure → Prepare → Re-measure → Reflect → Get ready`

Breath Mirror turns SmartSpectra's chest or abdomen trace into a live visual. When I leave the camera frame, the mirror pauses and the breathing guide keeps going. When I sit back down and settle into frame, the mirror follows my breathing again.

#### How SmartSpectra Is Integrated
- Uses Presage's official Electron architecture:
  - Main process: `bindSmartSpectraIpc(win)` from `@smartspectra/node-sdk/main`
  - Preload: `@smartspectra/node-sdk/preload` with `contextIsolation: true`
  - Renderer: `SmartSpectraSDK` from `@smartspectra/node-sdk/renderer`
  - Protobuf decoding: `decodeMetrics()` from `@smartspectra/node-sdk/messages`
- Requests only 5 focused metrics: `CHEST_BREATHING`, `ABDOMEN_BREATHING`, `BREATHING_RATE`, `PULSE_RATE`, and optional `HRV` (requires a full ~60s steady window). **Facial expressions are intentionally excluded.**
- Honors SDK `stable` flags and `validationStatus` hints:
  - Never shows fake numbers or zeroes while initializing/waiting.
  - Compares **only** metrics that stabilized reliably in both baseline and post-exercise windows.
  - Drives the live breathing waveform strictly from real SDK `upperTrace` / `lowerTrace` output — visually separate from the breathing guide orb.
  - Stops the camera and frame pump immediately on stop, completion, cancel, or terminal SDK error.

#### Key Features
- **Six preparation moments:** Job interview, presentation, important meeting, difficult conversation, exam, or another moment.
- **Guided breathing + optional audio cues:** Gentle breathing, configurable slow breathing (default 4s in / 6s out), or natural breathing, plus muted-by-default Web Audio cues and full reduced-motion support.
- **Custom saved routines & warm light / deep navy themes:** One-click reusable routines (e.g., *Quick 3-min interview reset*).
- **Local session history, trends & Markdown export:** Filterable history with Recharts trends (gaps preserved, never interpolated) and `.md` export.
- **Interview Practice Studio (V3 — separate from biometrics):** Curated 14-question library, timed warm-up, rubric checklist, and 100% local draft structure/clarity check (no mic, no recording, no AI).
- **Live SDK Diagnostics Drawer:** Real-time view of `processingStatus`, `validationCode`, waveform points, packet timestamps, and errors.

---

### Consent and Data Handling *(Mandatory Submission Section)*

MomentHush is built with privacy-by-design:

1. **Explicit Consent Before Camera Access:** The camera never activates until the user reviews the consent screen, checks the acknowledgment box, and clicks **Allow camera and continue**. Electron's `setPermissionRequestHandler` and `setPermissionCheckHandler` independently enforce this gate and restrict `media` permissions to the app's own origin. A **breathing timer-only fallback** is always available.
2. **Signals Measured:** Pulse rate, breathing rate, chest/abdomen breathing waveforms, and optional HRV (when a ~60s window stabilizes). Facial expressions are excluded.
3. **No Recording or Cloud Storage:** MomentHush never records, stores, or uploads camera video, raw image frames, microphone audio, or practice draft text. Continuous breathing waveforms stay in memory only during the session.
4. **SmartSpectra SDK Telemetry:** MomentHush explicitly configures `enableTelemetry: false` by default to disable diagnostic session-summary and readiness reports. Disabling diagnostic telemetry does **not** disable all SDK network traffic — SmartSpectra still sends authenticated service requests required for measurement operation (see [Presage SDK Telemetry & Privacy](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy)).
5. **User Control & Deletion:** Users can stop the camera at any time, opt in to saving minimal local session summaries (`userData/readyroom-sessions.json`), export individual `.md` summaries locally, and delete individual or all saved records from **History** or **Privacy & Settings**.
6. **Non-Medical & Non-Judgmental Scope:** MomentHush does not diagnose medical conditions, anxiety, or stress, and never infers confidence, nervousness, or interview competence from physiological signals.
7. **Local Auto-Framing:** The bundled pico.js face detector processes downscaled preview frames in memory. It adjusts the mirrored view while the original camera stream goes to SmartSpectra. The detector saves and transmits neither frames nor face position.

---

### Demo Video Script (2–3 minutes, PRD §17)

1. Open with ten seconds of Tuckfern moving in Breath Mirror. Show the guide and mirror together while breathing naturally. Camera setup can preview the same interaction before a full run.
2. Briefly leave the frame, show **Tracking paused**, then return and show recovery. Keep this sequence uninterrupted.
3. Cut to the beginning of that session. Choose **Job interview**, show the consent and timer-only choices, and allow the camera. Show real pulse and breathing readings in the baseline. Label edits through waiting periods.
4. Show the recheck ending and the camera switching off. Record how prepared you feel, then show the paired measurements and the separate self-assessment. Leave missing readings visible where applicable.
5. Close with the repo and reproduction instructions.

---

### Final Validation Checklist (Before Submitting)
- [ ] Run full live camera session on target machine and verify real pulse, breathing rate, waveform, and (with 60s window) optional HRV.
- [ ] Verify no terminal SDK error occurs (if one does, check the **Live SDK diagnostics** drawer or `[MomentHush SDK] error` line).
- [ ] Test edge cases (PRD §14.2): dim light, backlit, face out of frame, excessive motion, camera denied → timer-only mode.
- [ ] Confirm `.env` is NOT committed to git (`git status` should never show `.env`).
- [ ] Record demo video and publish public repo.
- [ ] Post submission with `#presagechallenge` before **December 27, 2026 at 11:59 PM PST**.

### Mascot artwork provenance

Tuckfern was created with the built-in ImageGen tool. The project asset is [tuckfern.png](src/assets/tuckfern.png).

> Use case: illustration-story. Create one original mascot cutout for the MomentHush desktop app. A tiny, calm moss grub with exactly three soft rounded oat-colored body segments, a deep moss-green head with two simple dot eyes, and a single lime sprout near the tail. Low horizontal profile, softly curled upward at the head, head facing left in a three-quarter view. Small blush-colored cheek marks and a friendly quiet expression. Editorial felt-and-paper collage with tactile matte surfaces, dark pine contours, warm cream and acid pear, recognizable at 64px. Center the entire isolated character in a landscape composition with generous transparent margins. Transparent alpha. No backdrop, ground shadows, lettering, marks, props, extra characters, robotics, or references to existing mascots.
