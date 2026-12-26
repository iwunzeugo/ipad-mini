# iPad Mini Application Platform

Specification v0.1

| Area | Design |
| --- | --- |
| Repository | `ipad-mini` |
| Target | iPad Mini 2 on iOS 12.5.x Safari |
| Hosting | GitHub Pages, `main` branch root |
| Runtime | Client-side HTML, CSS and JavaScript |
| Connectivity | Wi-Fi |
| Persistence | Versioned, application-namespaced localStorage |

## Repository

```text
ipad-mini/
├── AGENTS.md
├── README.md
├── specification.md
├── index.html
├── .nojekyll
├── shared/
│   ├── css/base.css
│   ├── js/storage.js
│   ├── js/platform.js
│   └── assets/icons/platform.png
├── apps/
│   └── diagnostics/
│       ├── index.html
│       ├── diagnostics.css
│       ├── diagnostics.js
│       └── test-tone.wav
└── tests/
    └── device-test-checklist.md
```

The launcher lists working apps and uses touch targets suitable for portrait and landscape. Apps are independently executable. Keep platform utilities and visual conventions in `shared/`, and keep app-specific behavior in the app directory. Use relative asset and navigation paths so the repository works under a Pages subpath. The launcher supplies Apple home screen metadata and an icon.

All assets are served statically. Browser capabilities are detected at runtime with conservative classic-script syntax, and optional features have fallbacks. Treat localStorage as best-effort. Its keys are scoped as `ipad-mini:v<version>:<app>:<name>`. The storage utility reports exceptions from storage access and JSON handling to the caller. Keep secrets and sensitive data out of the site.

## Diagnostics

The application captures browser-reported environment fields, checks selected language features and browser APIs, probes storage with reversible writes, measures event counts and timing, runs bounded benchmarks on request, plays a user-initiated WAV test tone through HTML audio, and tests same-origin asset loading. The asset probe uses XMLHttpRequest with a unique query parameter and verifies the expected stylesheet marker. It retains the latest 20 attempts for comparison during Wi-Fi recovery. Animation benchmarks sample 45 frame intervals with a four-second timeout. Touch timing uses event timestamps where their clock can be compared to handler time. Counts include possible compatibility clicks after touch input. The latest counts and latency summary are stored in localStorage and IndexedDB when available. Diagnostics restores the newer snapshot, including any reset, and reports which store restored it.

A persistent probe record includes its creation time and page instance ID so subsequent visits can confirm whether it survived. Manual observations cover layout, standalone behavior, persistence, touch responsiveness and audio audibility. Performance is reported in measured units. Device model, RAM and CPU speed require independent confirmation.

Reports use JSON schema version 1. Each report contains the platform version, session and export timestamps, the latest environment snapshot, grouped test results, asset-request history, and manual observations and notes. Individual results include a status, timestamp and any associated details or values. Status values are `not_tested`, `supported`, `unsupported`, `error`, `measured`, and `manual_verification`. An unstarted test has a null test timestamp. The report can be downloaded or selected as text.

## Roadmap

After implementation, publish to GitHub Pages, collect reports on the target iPad, and use them to guide later applications. The first planned substantive app is a child-oriented arithmetic practice game. Offline caching, service workers, accounts, cloud synchronization, external AI integrations and native apps are outside v0.1.


## Development lab

GitHub Actions runs automated smoke tests using pinned Playwright WebKit on Ubuntu 24.04. The initial smoke workflow passed on run 51981832793. The virtual viewport is 768 × 954 CSS pixels (landscape 1024 × 698), matching measured Safari with expanded address bar, with device scale factor 2 and touch/mobile rendering enabled. Screenshot artifacts use synthetic browser sessions and expire after seven days. Modern WebKit is a regression-testing approximation, not an iOS 12 Safari emulator. Screenshot generation and retrieval were verified on run 51982552692. Historical engine fidelity is not verified. Physical-device validation remains authoritative. Treat all repository and CI content as public; see AGENTS.md for privacy requirements.


## Physical-device validation and debugging

Default to guided interactive testing on the target iPad, with observations reported conversationally. Use the virtual lab to investigate and regression-test corrections. Escalate to manual JSON diagnostic export when exact measurements or recorded results are needed; share reports privately, never in the public repository. Defer automated remote reporting until repeated manual transfers demonstrate a meaningful need. No remote reporting infrastructure is required for the initial platform.


## Initial physical-device findings (2026-12-26)

On platform v0.1.2, the target device reports iOS 12.5.8, Safari 12.1.2, AppleWebKit 605.1.15, standalone portrait viewport 768 × 1004, CSS screen 768 × 1024, DPR 2. User observations confirm launcher and diagnostics navigation, standalone display, automated checks completing, audible audio and registered taps. A photograph confirms persistence of a saved record from an earlier page instance following user-reported closure and reopening. Visible capability probes report support for block scope/const, arrow and async functions, promises, Fetch, XMLHttpRequest, touch events, animation frames, Web Audio, HTML audio, flexbox, localStorage and sessionStorage. Optional chaining and nullish coalescing are unsupported; avoid both in deployed scripts. A new root-URL Home Screen installation displays v0.1.2; an earlier shortcut created from Diagnostics displayed v0.1.1. Existing-installation update behavior remains unresolved. Subsequent user-guided tests confirm restart persistence, landscape viewport 1024 × 748 with accessible controls, network failure and recovery without restart, and JSON generation with selected text for copying. Actual report transfer and detailed automated measurements remain unverified. Keep original photos and reports private.


## v0.1.3 maintenance release

Virtual viewport matches measured standalone dimensions. CI parses application and shared JavaScript as ECMAScript 2018 classic scripts using Acorn; this is a conservative syntax gate, not a complete Safari API compatibility test. JSON selection is the primary export action, with download or copy fallback available. Storage keys and schema remain unchanged. Existing-installation update and persistence across release were subsequently verified on the physical iPad. Diagnostics displayed v0.1.3 while the launcher initially displayed v0.1.2; navigating back via the My iPad link refreshed the launcher to v0.1.3 without closure, reinstallation or clearing data. The existing saved record remained accessible. The exact cause of the temporary version mismatch was not isolated. Ordinary navigation is the first update-recovery procedure; preserve local data and avoid requiring reinstallation. All 13 initial guided validation areas passed, with JSON selection rather than direct download verified. Automated syntax and WebKit smoke tests passed on run 51985934653. Detailed benchmark values and full report transfer were not independently verified.

## Arithmetic Practice v0.1

Second application at `apps/arithmetic/`. Continuous addition practice with all 21 ordered nonnegative operand pairs whose sum is at most five. Three distinct randomized choices from 0–5; no immediate repeat of the same ordered problem. The equation is left of three vertically stacked answer buttons in both orientations. Incorrect selections retain the problem; correct selections lock input and advance after 650 ms. My iPad navigation ends practice. No scores, timers, learner records, persistence or external requests. Physical-device validation pending.

## Safari-first runtime decision (2026-12-26)

Ordinary Safari tabs are the primary supported runtime; bookmark the root launcher in Safari. Standalone Home Screen installation is optional legacy behavior, not a release acceptance requirement. During arithmetic rollout, Safari showed both apps and initial gameplay worked. The existing standalone launcher remained stale after return navigation and force closure. A newly installed shortcut using a query parameter showed both apps but could not retrieve the original saved probe record. The cause and storage isolation mechanism were not established. Do not delete existing installations as an update procedure. No custom standalone update mechanism is planned. Safari persistence and actual browser viewport dimensions were subsequently validated as described below; previous standalone measurements remain historical evidence. Full arithmetic validation and CI results remain pending.

### Safari viewport measurements

Physical device, ordinary Safari with address bar expanded: portrait CSS viewport 768 × 954; landscape 1024 × 698. Reported CSS screen remains 768 × 1024 in both orientations. These are the primary virtual lab dimensions, replacing the earlier standalone baseline. Collapsed address bar dimensions remain unverified.

### Safari persistence validation

User saved a diagnostic probe record in ordinary Safari and confirmed it remained accessible after force-closing and reopening Safari. This verifies persistence across the tested browser restart, not indefinite retention, storage eviction resistance, or transfer between installations.

## Arithmetic Practice 18.1.0 integration

Replaces the historical v0.1 bare-bones game in `apps/arithmetic/` using the supplied full application's curriculum v2 and session schema 2.1. Five counting levels and six arithmetic levels retain shuffled domain decks, three distinct choices, first-answer and retry timing, feedback, parent-selected practice durations and classification, and completion on the first correct answer after the target time. Counting records object touches; parent screens retain progress, heatmaps, mix-up analysis, charts, session review, notes, classification, thresholds, distractor configuration and isolated demonstration data. Counting distractor ranges are bounded to valid quantities for the selected level to prevent impossible picture generation. The existing launcher entry and relative My iPad navigation remain.

Two stable generic learner IDs (`learner1`, `learner2`) retain independent level, duration and session history; optional local display names are escaped when displayed. Store settings, completed records and active draft with PlatformStorage under `ipad-mini:v2:arithmetic:`. On reload, recover the draft up to the last recorded event. A failed storage operation is reported and in-memory records remain exportable. Browser storage is not permanent. No external runtime services, fonts, network synchronization or analytics. JSON export uses the existing text-selection/download helper; JSON import uses FileReader or pasted text and validates duplicates/conflicts. Schema 2.0 records without a profile map to learner1; older named IDs are matched only against locally configured display names, otherwise rejected. CSVs join by session_id and sequence.

Compatibility adaptations: classic ES2018 scripts; unsupported operators lowered during preparation, local helpers for newer collection methods, grid and explicit flex spacing, viewport-driven play sizing, local fonts, explicit modal overlay, touch fallback and resize events. Test lab adds deterministic domain/session/import checks and modern WebKit UI checks for both measured Safari viewports, profile names, arithmetic and counting, parent review, persistence/recovery, export/import, demonstration and launcher navigation. Actual legacy Safari behavior remains pending physical validation; modern WebKit is not an emulator.

### Parent dashboard shading (18.1.1)
Heatmap and mix-up shading uses `rgba()` over the page background, because iOS 12 Safari has no CSS `color-mix()`. `--blue-rgb` and `--h1-rgb` must match `--blue` and `--h1` in both colour schemes. The smoke test rejects `color-mix()` in application files and checks the computed shading. Physical validation is pending.
