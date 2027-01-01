# Changelog

## 1.0.7 - 2027-01-01

- Silence the drone at 0% on startup and during playback, including during fade-in.
- Show phone notifications in the header so TAP and volume controls stay visible. Keep the bottom navigation selection in sync through the end of Practice.
- Reject invalid timer durations without losing the remaining time. Disable presets and custom minutes while the timer runs.
- Localize TAP results and the accessible names of input sensitivity, BPM controls and navigation.
- Recover from invalid saved preferences while retaining valid settings.

## 1.0.6 - 2026-12-26

- Keep sensitivity and volume sliders and their values in view at large text sizes. The tracks fit the available width in Firefox and remain adjustable with the keyboard.

## 1.0.5 - 2026-12-26

- Name the accent and wake switches and wrap microphone status and BPM units at large text sizes.
- Place the version and app license in the desktop footer. Make version details, source and the license available offline in Help on phones and desktops.
- Add a version-only copy action with a manual fallback when clipboard access is denied.
- Hide the informational footer at 820px and below. Keep bottom navigation available at 680px and below.
- Move localized build information to the end of Help, preserve keyboard access and standardize the local-processing label.

## 1.0.4 - 2026-10-11

- Keep the background page still while a native modal is open, preserving the existing Help/confirmation layouts and local-processing shield.
- Add CSS contracts for root/body modal scroll locking.
- Clarify Japanese and English help by removing internal layout, implementation, and audit commentary while preserving usage guidance and cautions.

## 1.0.3 - 2026-10-10

- Replace the app icon with the supplied artwork in the canonical SVG, full-size header, and embedded favicon.
- Regenerate release HTML and the Browser Kitty root alias; verify icon and compressed-payload parity.
- Inherit the readable HTML favicon in the self-extracting loader.

## 1.0.2 - 2026-10-09

- Added a genuine screenshot from the v1.0.2 PR preview: English tuner with microphone off.
- Added explicit standalone-output and existing network-blocking metadata for catalog health checks.
- Kept application behavior, entrypoints, and network permissions unchanged.

## 1.0.1 - 2026-10-07

- Clarified the EN/JA language targets with localized accessible names and tooltips.
- Standardized the Japanese privacy badge to 完全ローカル処理 while retaining the accurate English audio-processing explanation.
- Added repeated language-switch and saved-language reload regressions.
- Added Restart ramp / 最初から練習 to repeat from the configured start BPM and first beat without losing settings.
- Fixed 0% metronome volume. Muting also silences queued clicks while visual timing continues.
- Fixed partial metronome startup and scheduling failures. The app releases partial nodes, reports localized errors and ignores stale callbacks.
- Added optional bar-based tempo ramps with start/target BPM, increase and interval settings, plus Japanese and English UI and help.
- Added audible-tempo/countdown feedback, target holding, manual/TAP exit, and safe stop/restart/interruption handling.
- Added dependency-free timing, controller and standalone-build regressions. Regenerate the Browser Kitty root alias with the release HTML.

## 1.0.0 - 2026-08-16

- Initial Music Practice Kit release.
- Added chromatic, guitar, ukulele, and bass tuning modes.
- Added adjustable A4 reference pitch and live cents/frequency display.
- Added metronome with TAP BPM, time signatures, and first-beat accent.
- Added drone tone, practice timer, microphone recording, and spectrum view.
- Added optional screen wake lock on supported secure contexts.
- Added Japanese/English UI, responsive mobile-first layout, and local settings.
