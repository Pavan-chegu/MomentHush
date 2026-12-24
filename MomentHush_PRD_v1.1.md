# MomentHush product requirements

Version 1.1 · Presage SmartSpectra Challenge, Round Two

## Product

MomentHush gives someone a quiet, four-to-five-minute routine before a job interview. They take a camera-assisted baseline, follow a comfortable breathing guide, see their own breathing movement on screen, and decide how ready they feel. The same flow supports presentations, meetings, exams, and difficult conversations.

The demo should make one interaction immediately legible. The guide keeps its own cadence while Breath Mirror moves with the user's measured breathing. When the signal drops, the mirror stops responding and shows its tracking state. When a steady trace returns, the mirror resumes.

Tuckfern is the felt grub that moves in Breath Mirror. The camera setup screen previews the same live interaction before the baseline. During the exercise, users can open a framing preview using the current camera stream and close it while the guide continues.

## Release priorities

| Priority | Deliverable | Acceptance criteria |
| --- | --- | --- |
| P0 | Breath Mirror | A recent, stable SmartSpectra chest trace drives the mirror. A stable abdomen trace can take over when available. The mirror shows waiting, tracking, or paused states. It stops moving when packets stall or validation fails. |
| P0 | Recover tracking | Users can check Breath Mirror during setup, reopen the camera after a setup failure, and see their existing camera preview and framing hint during the guide. |
| P0 | Auto-framing and camera load | The mirrored preview can center on one face using a local detector. A full frame continues to reach SmartSpectra. Default to low-load capture, expose the observed preview FPS, and offer a higher-detail profile. |
| P0 | Before and after | Each phase admits stable SDK samples only when validation is clear and the sample timestamp follows the metric's minimum phase window. Repeated timestamps count once. The summary shows paired deltas only where both readings are available. |
| P0 | Consent and fallback | Camera access follows explicit consent. A timer-only session reaches reflection without the camera. Ending capture clears the in-memory waveform. |
| P0 | Readiness and accessibility | The user supplies both readiness ratings. Reduced-motion mode keeps the guide and mirror readable without scaling animations. Primary actions work by keyboard. |
| P1 | Reusable preparation | Keep local history, repeatable routines, summary export, and the camera-free interview practice studio available. |

## Human-sensing behavior

- Breath Mirror visualizes relative movement over a recent trace window. The amplitude has arbitrary units and carries no absolute breath-depth meaning.
- Match chest and abdomen samples by the SDK timestamp and retain their individual stability flags. Prefer a stable chest trace and fall back to abdomen when suitable.
- Stop moving after 2.5 seconds without a new trace timestamp. Show the guide throughout the interruption and resume the mirror when enough stable samples return.
- Count at least 12 seconds for pulse, 30 seconds for breathing rate, and 60 seconds for optional HRV during each measurement phase. Allow a short packet delivery interval after the configured phase duration. Early exit can leave one or more metrics unavailable.
- Use the same seated, quiet, natural-breathing instructions for baseline and recheck. Report observed changes and the user's readiness ratings in separate sections.

## Data handling

MomentHush requires explicit camera consent, uses the SDK's camera stream without recording it, and retains live traces in memory. Users choose whether to save summary data locally and can delete it. Diagnostic telemetry defaults to off. Authenticated SmartSpectra service requests remain part of the SDK integration. Interview practice uses a timer and optional local text only.

Auto-framing processes downscaled frames in a local worker twice per second while the enabled preview is visible. It keeps face position in memory for preview placement and shows the uncropped preview when no single face is detected.

## Demo release gates

1. Complete a real Windows camera session and verify live pulse, breathing rate, and Breath Mirror movement.
2. Briefly leave the frame during breathing. Verify tracking pauses, the guide continues, and the mirror recovers after the user returns.
3. Verify a completed live recheck stops the camera and shows actual paired readings or clear unavailable states.
4. Complete the timer-only flow and verify that it reaches reflection without requesting camera permission.
5. Run the type check, tests, and production build. Record a real session for the public submission.

## Follow-up ideas

- Add an explicit choice to extend a measurement when a metric is still missing. Show the remaining time and let the user leave with the readings already captured.
- Offer a 60-second opening rehearsal after the interview reset. Carry over the selected scenario, turn the camera off, and give the user a single opening prompt.
- Explain unavailable comparisons in place. Show which measurement window is missing and whether it was ended early or lacked a stable reading.

The installed SDK and timing guidance are documented by Presage. [Measurement quality](https://presagetech.com/docs/smartspectra-sdk/measurement-quality)

The challenge requires a public repo, setup instructions, a demo video, and a submission describing consent and data handling. [Official challenge](https://dev.to/challenges/presage-2026-12-09)

The original requirements are preserved in [ReadyRoom_PRD_v1.0.txt](ReadyRoom_PRD_v1.0.txt).
