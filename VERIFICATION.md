# Verification report

## 1.0.7 — 2027-01-01

Verified on Linux with Node.js 24, PowerShell 7.5.4 and Playwright 1.58.2. The Windows batch entry point delegates to `build-standalone.ps1`. The Linux run used that script with a temporary `powershell.exe` link to `pwsh` for its verification step.

- `scripts/check-repository.ps1`, `build-standalone.ps1`, `scripts/verify-standalone.ps1` and `node --test` passed. All 87 tests passed, including the muted drone, timer validation, TAP and saved settings cases. The root alias and decompressed payload match the readable HTML byte for byte. CSP retains `connect-src 'none'`.
- `scripts/verify-ux.cjs` checked Japanese and English in Chromium, Firefox and WebKit, including 320×568, 360×640, 390×844 and 1360×900. Checks cover mobile navigation through the spectrum, notifications, accessible names across language switches, enlarged text and keyboard adjustment.
- `scripts/mobile-help.browser.cjs` checked both releases and the root alias in Chromium. All 48 cases passed, including the 680/681px navigation boundary and 820/821px footer boundary.

Additional offline Chromium checks on the generated files covered the following behavior.

- On both releases, starting the drone at 0% and returning to 0% during playback produced a measured gain of exactly zero. A 48 kHz `OfflineAudioContext` render also had zero peak amplitude across the muted samples, including a mute during the 50 ms fade-in. Unmuting restored the signal, pitch followed A4 and stopping the drone left the metronome running.
- Invalid settings from issue #14 recovered without losing valid fields. Blank, zero, negative, fractional and over-limit minutes preserved the previous time. The duration controls locked only while running. A one-minute countdown completed in real time and scheduled the chime.
- A simulated 440 Hz microphone drove the tuner and spectrum. Instrument selection, string locking, recording, playback, WebM download and clearing worked. The microphone connected only to the analyser. Denied or unavailable capture left the other tools usable.
- A simulated screen wake lock was acquired and released. Denied and unavailable wake locks did not interrupt the timer. The checked sessions had no unexpected network requests or console errors.
- Smooth scrolling and reduced motion both reached all three phone sections. Keyboard navigation reached the last line of the license and Escape returned focus to Help. Preferences survived a reload, and malformed or unavailable local storage left the app usable.

Phone sizes were emulated. Physical microphones, loudspeaker output, real instruments and device sleep behavior remain unverified.

## Initial build — 2026-08-16

Verified on 2026-08-16 in the build environment:

- Required repository files are present.
- Each build placeholder appears exactly once in source and none remain in `dist/index.html`.
- `connect-src 'none'` is present in the generated CSP.
- No external runtime script, stylesheet, iframe, `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon` path is present.
- No duplicate HTML IDs were found.
- The generated inline JavaScript passes `node --check`.
- The gzip self-extract payload restores byte-for-byte to `dist/index.html`.
- Standard guitar / ukulele / bass target frequencies were sanity-checked at A4=440 Hz.
- The pitch detector was tested with generated sine waves at 41.2034, 82.4069, 110, 261.6256, 440, 880, and 1318.51 Hz; all tested cases were within 1 cent and above the app's confidence threshold.

Not verified in this environment:

- Interactive browser layout screenshots.
- Physical microphone permission and capture on a real phone.
- Real-instrument tuning accuracy in a noisy room.
- Screen Wake Lock behavior on a physical mobile device.

Reason: the available Chromium installation is controlled by an administrator policy that blocks navigation to localhost, `file:` URLs, and `data:` URLs.


## Tempo-ramp change — 2026-10-04

Verified in the cloud build environment (Node + official PowerShell):

- 32 automated tests pass: deterministic inline-runtime timing/controller tests and standalone artifact checks.
- Covers all 2–7 beat meters, 30–300 BPM extremes, 1/64-bar intervals, non-divisible target clamping, target hold, UI countdown, repeated start, stop/restart, manual/slider/stepper/TAP exits, queued-boundary cancellation, hidden-page and AudioContext interruption, invalid persisted/input values, and JA/EN initialization without autoplay.
- Manual accent/meter changes, independent drone lifetime, and synthetic tuner pitch detection regressions pass.
- Repository checks and standalone build/verification pass. For the Linux build, a temporary `powershell.exe` command alias points to the installed official `pwsh`, because the build script invokes the Windows command name.
- Generated inline JavaScript parses; no duplicate IDs or external runtime dependency appears; CSP remains restrictive.
- `music-practice-kit.html` exactly matches `dist/index.html`, and the self-extracting gzip payload restores the same bytes.

Pending separate real-browser/preview QA: desktop and 320–390px layouts, real Web Audio output, physical microphone/recorder/wake-lock behavior, and browser console/network observations. Deterministic fixtures do not claim those device checks.
