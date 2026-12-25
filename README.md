# MomentHush

**A quiet minute before the big moment.**

MomentHush is a camera-powered personal preparation assistant built with Electron, React, TypeScript, and the **Presage SmartSpectra SDK (`@smartspectra/node-sdk@3.5.0`)**. It helps people prepare before interviews, presentations, important meetings, and difficult conversations using a calm feedback loop:

`Measure → Prepare → Re-measure → Reflect → Get ready`

**Try Breath Mirror** starts a short preview after camera consent. Tuckfern follows fresh SmartSpectra chest or abdominal motion and pauses when the input is lost. The preview labels unconfirmed trace data **Live motion** and stable trace data **Tracking**. During the exercise, the guide continues through interruptions, and **Check camera framing** opens the existing preview without acquiring a second stream.

Choose an interview, presentation, important meeting, difficult conversation, exam or viva, or another moment. Use **Practice without a camera** for scenario-specific prompts. After a reset, rehearse an opening and keep a line on your Moment Card.

In **1.1**, the camera defaults to **Low load** (requests 640×480 at 30 fps). **Higher detail** requests up to 1280×720. Setup shows the preview's observed frame rate, and **Auto-frame** follows one face locally. The crop affects the mirrored preview only. SmartSpectra receives the complete camera stream with its original timestamps. If SmartSpectra stops for low frame rate, retry under steady lighting or switch camera mode.

[Product requirements](MomentHush_PRD_v1.1.md) · [Demo and submission draft](DEMO_AND_SUBMISSION.md)

---

## Features

### Core Preparation Flow (V1 — PRD P0 & P1)
- **Scenario personalization:** Job interview, presentation, important meeting, difficult conversation, exam, or another moment.
- **Explicit camera consent gate:** Clear disclosure before activating the webcam, enforced in both UI and Electron's `setPermissionRequestHandler` / `setPermissionCheckHandler`, with a **breathing timer-only fallback**.
- **Environment check & live signal quality:** Mirrored camera preview with face/upper-chest framing guide and real-time `validationStatus` hints (lighting, framing, motion, face count).
- **Personal baseline & post-exercise capture:** Displays waiting states honestly (never zeroes or fake defaults), computes conservative medians from stable samples, and compares **only** reliable metrics present in both periods.
- **Guided breathing exercise:** Gentle breathing, Guided slow breathing (configurable inhale/exhale), or Natural breathing, with a live Breath Mirror and SmartSpectra waveform.
- **Subjective self-assessment (1–5):** Captured before and after, strictly separate from physiological data.
- **Neutral session summary & local export:** Before/after snapshot table, descriptive notes (no confidence/anxiety/medical claims), and one-click `.md` export (**FR-022**).
- **Local session history & trends (FR-019–021):** Opt-in local persistence in Electron `userData` (`readyroom-sessions.json`) with scenario filters, Recharts trends, and individual or bulk deletion. The existing profile and filename preserve data from the ReadyRoom build.

### Personalization & Accessibility (V2)
- **Custom saved routines (FR-023):** Default presets (*Quick 3-min interview reset*, *Stage prep*) plus save/launch/delete custom routines.
- **Optional breathing audio cues:** Pure Web Audio API gentle inhale/exhale tones (muted by default, zero external files/network).
- **Cream and Pine themes:** Persistent theme switch in the header.
- **Keyboard & motion accessibility:** `Esc` closes overlays, `Space` toggles the practice timer, full `prefers-reduced-motion` support + manual toggle, icon + text signal badges.
- **Live SDK Diagnostics drawer:** Collapsible real-time readout of `sdkVersion`, `processingStatus`, `validationCode`, waveform point count, last packet time, and errors.

### Interview Practice Studio (V3 — Strictly Separate from Biometrics)
- **Curated Question Library:** 14 questions across Introduction, Behavioral (STAR), Problem solving, Collaboration, and Role & motivation with difficulty tags, structure checkpoints, and self-review rubrics.
- **Timed spoken warm-up:** Accessible from both the Home screen and the Session Summary (after camera sensing has stopped).
- **100% local structure & clarity check:** Analyzes optional draft bullet notes in memory (word count, estimated speaking time @ ~135 wpm, filler phrases, sentence length, STAR keyword cues). Zero microphone recording, zero AI, zero cloud uploads.

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure your Presage SmartSpectra API key
Copy `.env.example` to `.env` and add your API key from [physiology.presagetech.com](https://physiology.presagetech.com/auth/login):

```env
SMARTSPECTRA_API_KEY=your_actual_api_key_here
SMARTSPECTRA_ENABLE_TELEMETRY=false
```

> `.env` is gitignored. Never commit your API key to source control.

### 3. Run in development
```bash
npm run dev
```

### 4. Build & run production preview
```bash
npm run build
npm run preview
```

### 5. Run type checks & unit tests
```bash
npm run typecheck
npm test
```

---

## SmartSpectra Metrics Used

Only the 5 MVP metrics defined in `ReadyRoom_PRD_v1.0.txt` are requested (facial expressions are excluded):
- `CHEST_BREATHING` (`upperTrace`)
- `ABDOMEN_BREATHING` (`lowerTrace`)
- `BREATHING_RATE`
- `PULSE_RATE`
- `HRV` (optional; requires full ~60s steady window)

---

## Consent and Data Handling

- **Explicit camera consent** is required before webcam activation or SmartSpectra initialization.
- **No recording:** MomentHush never records, stores, or uploads camera video, raw image frames, audio, or draft practice text.
- **Waveforms:** Continuous breathing traces stay in memory for live rendering only and are not saved to disk.
- **Auto-framing:** A bundled face detector estimates face location in memory and uses it only to position the preview. Frames and coordinates are neither saved nor sent by the detector.
- **SmartSpectra telemetry:** Configured with `enableTelemetry: false` by default. Disabling diagnostic telemetry does **not** disable all SDK network traffic — SmartSpectra still sends authenticated service requests required for measurement operation. See [Presage SDK Telemetry & Privacy](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy).
- **Local storage:** Opt-in minimal session summaries only (medians, self-assessments, lightweight warm-up metadata) stored in Electron `userData`, deletable at any time.
- **Non-medical scope:** MomentHush does not diagnose anxiety, stress, or medical conditions, and does not score confidence or emotional states.

Auto-framing uses [pico.js](https://github.com/nenadmarkus/picojs/tree/afffa50ec4134a47005f2cbf8112eaa69f65f37e) and its demo's [facefinder cascade](https://github.com/nenadmarkus/pico/blob/c2e81f9d23cc11d1a612fd21e4f9de0921a5d0d9/rnt/cascades/facefinder), vendored under the [MIT license](src/services/camera/vendor/LICENSE).

---

## Packaging Note (electron-builder)

When packaging desktop builds with `electron-builder`, include the per-OS native runtime directory using cross-build-safe blocks:

```json
"build": {
  "mac":   { "extraResources": [{ "from": "node_modules/@smartspectra/node-sdk-darwin-${arch}/", "to": "smartspectra/" }] },
  "win":   { "extraResources": [{ "from": "node_modules/@smartspectra/node-sdk-win32-${arch}/",  "to": "smartspectra/" }] },
  "linux": { "extraResources": [{ "from": "node_modules/@smartspectra/node-sdk-linux-${arch}/",  "to": "smartspectra/" }] }
}
```
