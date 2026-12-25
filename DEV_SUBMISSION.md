---
title: "MomentHush: a breath and a first sentence before your interview"
published: false
tags: devchallenge, presagechallenge
---

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09/).*

## What I Built

Your interview starts in five minutes. You know the work. You still have to find your first sentence.

I built **MomentHush** to make those five minutes useful. In Breath Mirror, a small felt grub named Tuckfern moves with chest or abdominal motion from your webcam. You can take a guided reset, check in on how prepared you feel, then turn the camera off and practise the first thing you’ll say.

The app has six starting points: job interviews, presentations, important meetings, difficult conversations, exams or vivas, and other moments. Each has its own prompts. The interview flow shown in the demo uses a technical prompt, a 60-second rehearsal, and a Moment Card to keep one opening line.

## Demo

<!-- Replace DEMO_VIDEO_URL with the public URL for MomentHush-final-cut-4K60.mp4 before publishing. -->
[Watch the one-minute demo](DEMO_VIDEO_URL)

At **0:20**, my webcam and Breath Mirror appear side by side. Watch the chest-motion trace and Tuckfern as I step out of frame and return. At **0:42**, the walkthrough moves to camera-off rehearsal.

## Code

[MomentHush on GitHub](https://github.com/Pavan-chegu/MomentHush)

Run `npm install`, copy `.env.example` to `.env`, and set `SMARTSPECTRA_API_KEY` to your Presage key. Run `npm run dev` to launch the Electron app. Choose **Try Breath Mirror** from the welcome screen to test the camera flow. The timer and rehearsal flows are available without a camera or API key. [Setup instructions](https://github.com/Pavan-chegu/MomentHush#setup)

## How It Responds to Human Signals

MomentHush uses the SmartSpectra Node SDK in Electron. The main process binds the SDK’s IPC bridge. The renderer passes the consented camera stream to SmartSpectra and decodes metrics from the official SDK messages package. Breath Mirror uses fresh chest or abdominal trace samples to move Tuckfern. Framing loss and stale input pause the mirror. Fresh usable motion resumes it.

In the demo, **Live motion** means the preview is following actual camera-derived chest motion while SmartSpectra is still waiting to confirm a stable breathing signal. The app labels this separately from **Tracking**, which requires a stable trace. Unconfirmed motion does not count toward the Breath Garden or get used for before-and-after measurements. Optional biometric summaries use stable readings where available.

## Prize Categories

I’m entering **Best Accessibility or Wellbeing Use**. MomentHush gives people a brief, private way to prepare for a high-pressure conversation. It offers camera-free practice and a reduced-motion setting. The last step is practical: rehearse the opening and take one line with you.

## Consent and Data Handling

- **Camera access** requires an explicit checkbox and button press. Users can stop the camera at any time or use the camera-free flow. Rehearsal uses neither the camera nor microphone.
- **Video and traces.** The regular app does not save or upload raw camera footage. Continuous traces stay in memory during sensing. The demo recording is a separately consented local screen capture that includes my webcam.
- **Storage, retention, and deletion.** Any session summary you choose to save stays on the device in Electron’s local data directory until deleted. You can delete records in History or Privacy settings. Optional local exports are files you control. Rehearsal topic and text remain in session memory unless you copy or download them.
- **SDK and AI.** SmartSpectra diagnostic telemetry is off by default. The SDK makes authenticated service requests needed for operation. The app’s rehearsal prompts and optional text checks run locally without an external AI service.
