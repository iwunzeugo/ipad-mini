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

GitHub Actions runs automated smoke tests using pinned Playwright WebKit on Ubuntu 24.04. The initial smoke workflow passed on run 51981832793. The virtual viewport is 768 × 954 CSS pixels (landscape 1024 × 698), representing ordinary Safari with the address bar expanded, with device scale factor 2 and touch/mobile rendering enabled. Screenshot artifacts use synthetic browser sessions and expire after seven days. Modern WebKit is a regression-testing approximation, not an iOS 12 Safari emulator. Screenshot generation and retrieval were verified on run 51982552692. Historical engine fidelity is not verified. Physical-device validation remains authoritative. Treat all repository and CI content as public; see AGENTS.md for privacy requirements.


## Physical-device validation and debugging

Default to guided interactive testing on the target iPad, with observations reported conversationally. Use the virtual lab to investigate and regression-test corrections. Escalate to manual JSON diagnostic export when exact measurements or recorded results are needed; share reports privately, never in the public repository. Defer automated remote reporting until repeated manual transfers demonstrate a meaningful need. No remote reporting infrastructure is required for the initial platform.


## Public record of device testing

Keep physical-device results, measurements, photographs and exported reports private. This specification states requirements and test procedures only. Optional chaining and nullish coalescing are not available on the target browser; avoid both in deployed scripts.


## v0.1.3 maintenance release

CI parses application and shared JavaScript as ECMAScript 2018 classic scripts using Acorn; this is a conservative syntax gate, not a complete Safari API compatibility test. JSON selection is the primary export action, with download or copy fallback available. Storage keys and schema remain unchanged. If the launcher and an application show different versions after a release, ordinary navigation through the My iPad link is the first update-recovery procedure; preserve local data and avoid requiring reinstallation. Automated syntax and WebKit smoke tests passed on run 51985934653.

## Arithmetic Practice v0.1

Second application at `apps/arithmetic/`. Continuous addition practice with all 21 ordered nonnegative operand pairs whose sum is at most five. Three distinct randomized choices from 0–5; no immediate repeat of the same ordered problem. The equation is left of three vertically stacked answer buttons in both orientations. Incorrect selections retain the problem; correct selections lock input and advance after 650 ms. My iPad navigation ends practice. No scores, timers, learner records, persistence or external requests. Physical-device validation pending.

## Safari-first runtime decision (2026-12-26)

Ordinary Safari tabs are the primary supported runtime; bookmark the root launcher in Safari. Standalone Home Screen installation is optional legacy behavior, not a release acceptance requirement. Do not assume that a standalone shortcut refreshes after a release or shares stored data with Safari or another shortcut. Do not delete existing installations as an update procedure. No custom standalone update mechanism is planned.

### Safari layout sizes

Design and test for these CSS viewports, which allow for an expanded address bar: portrait 768 × 954 and landscape 1024 × 698. They are the primary virtual lab dimensions. Layouts must also tolerate a collapsed address bar.

### Safari persistence

Saved data should remain available after Safari is closed and reopened. Do not rely on indefinite retention, resistance to storage eviction, or transfer between installations.

## Arithmetic Practice 18.1.0 integration

Replaces the historical v0.1 bare-bones game in `apps/arithmetic/` using the supplied full application's curriculum v2 and session schema 2.1. Five counting levels and six arithmetic levels retain shuffled domain decks, three distinct choices, first-answer and retry timing, feedback, parent-selected practice durations and classification, and completion on the first correct answer after the target time. Counting records object touches; parent screens retain progress, heatmaps, mix-up analysis, charts, session review, notes, classification, thresholds, distractor configuration and isolated demonstration data. Counting distractor ranges are bounded to valid quantities for the selected level to prevent impossible picture generation. The existing launcher entry and relative My iPad navigation remain.

Two stable generic learner IDs (`learner1`, `learner2`) retain independent level, duration and session history; optional local display names are escaped when displayed. Store settings, completed records and active draft with PlatformStorage under `ipad-mini:v2:arithmetic:`. On reload, recover the draft up to the last recorded event. A failed storage operation is reported and in-memory records remain exportable. Browser storage is not permanent. No external runtime services, fonts, network synchronization or analytics. JSON export uses the existing text-selection/download helper; JSON import uses FileReader or pasted text and validates duplicates/conflicts. Schema 2.0 records without a profile map to learner1; older named IDs are matched only against locally configured display names, otherwise rejected. CSVs join by session_id and sequence.

Compatibility adaptations: classic ES2018 scripts; unsupported operators lowered during preparation, local helpers for newer collection methods, grid and explicit flex spacing, viewport-driven play sizing, local fonts, explicit modal overlay, touch fallback and resize events. Test lab adds deterministic domain/session/import checks and modern WebKit UI checks for both measured Safari viewports, profile names, arithmetic and counting, parent review, persistence/recovery, export/import, demonstration and launcher navigation. Actual legacy Safari behavior remains pending physical validation; modern WebKit is not an emulator.

### Typing in Settings (18.1.11)
Names, heatmap cut-offs and wrong-answer ranges are saved when the box loses focus. Saving no longer redraws the page, because the redraw removed the button or box being tapped, lost the tap and closed the open level. The affected text and numbers are updated in place. Tapping a button or link first takes focus from the box, so typed text is saved in browsers that would leave it focused. Records and the settings format are unchanged. Physical validation is pending.

### More than one open copy (18.1.8)
Two tabs, or a page Safari kept for the Back button, can each hold the records in memory. Every save of the sessions also writes a small `revision` key. Before changing sessions or settings, and when a page is shown again, the game compares that key with the one it last saw and reads the stored records again if they differ. Sessions held only in memory after a failed save are kept. Records and their format are unchanged. Physical validation is pending.

### Restoring and deleting many sessions (18.1.7)
Restoring a backup and deleting everything each write storage once, instead of once per session. If that write fails, nothing is added or deleted and the dialog says so. Records and their format are unchanged. Physical validation is pending.

### Parent dashboard shading (18.1.1)
Heatmap and mix-up shading uses `rgba()` over the page background, because iOS 12 Safari has no CSS `color-mix()`. `--blue-rgb` and `--h1-rgb` must match `--blue` and `--h1` in both colour schemes. The smoke test rejects `color-mix()` in application files and checks the computed shading. Physical validation is pending.

### Touch focus styling (18.1.6)
Track touch/mouse versus keyboard input using classic event listeners. Suppress focus outlines on buttons and links after pointer interaction, retain keyboard focus styling and explicit heatmap selection outlines. Physical validation pending.

## v0.1.4 maintenance release

Marked same-origin launcher/app links request fresh HTML using a per-navigation `_nav` timestamp. Preserve query parameters, relative destinations, storage origin, and ordinary modified-click behavior. Versioned shared script assets bootstrap the change; previously cached HTML may require a one-time refresh. This does not implement standalone update machinery or guarantee freshness of an upstream deployment. Physical validation pending.
