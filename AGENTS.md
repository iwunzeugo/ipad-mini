# iPad Mini Application Platform — Development Instructions

## Purpose

This repository contains custom web applications designed to extend the useful life of an Apple iPad Mini 2 without jailbreaking or modifying its operating system.

## Target environment

* Primary device: Apple iPad Mini 2.
* Operating system: iOS 12.5.x.
* Browser: bundled Safari/WebKit.
* Physical display: 2048 × 1536 pixels.
* Expected CSS viewport: approximately 768 × 1024 pixels in portrait orientation.
* Device pixel ratio: 2.
* Available physical RAM: 1 GB.
* Network connectivity: Wi-Fi.

Actual browser capabilities and viewport dimensions must be established through device testing.

## Architecture

* All application logic executes client-side.
* Deploy static assets through GitHub Pages.
* Do not introduce a backend, database server or required external computing service without explicit approval.
* Use vanilla HTML, CSS and JavaScript.
* Do not introduce runtime frameworks, external CDNs or mandatory build tooling without justification and approval.
* Each application must reside in its own directory under apps/.
* Reusable platform utilities belong under shared/.
* All internal URLs must support deployment under a GitHub Pages repository subpath.

## Compatibility

* Target the WebKit version included with iOS 12.
* Use conservative JavaScript syntax and browser APIs.
* Do not use optional chaining, nullish coalescing, native JavaScript modules or other modern features without verifying compatibility.
* Use feature detection for optional browser capabilities.
* Do not rely on CSS flexbox gap, modern viewport units or unsupported CSS selectors.
* Provide graceful fallbacks where necessary.
* Desktop browser success does not establish target-device compatibility.

## Interface

* Design for touch-first interaction.
* Use touch targets of at least 44 × 44 CSS pixels, preferably larger for primary controls.
* Support portrait and landscape orientations.
* Avoid hover-dependent interactions.
* Provide consistent navigation back to the application launcher.
* Prefer simple layouts, system fonts and restrained animations.
* Avoid unnecessary scrolling, especially in interactive learning applications.

## Performance

* Minimize JavaScript execution, DOM complexity and memory consumption.
* Avoid large image assets and unnecessary dependencies.
* Avoid continuous background processing.
* Release unused resources and event listeners.
* Test representative workloads on the actual device.

## Data persistence

* Use namespaced, versioned localStorage keys for small persistent datasets.
* Handle unavailable storage, malformed data and quota errors gracefully.
* Never assume browser storage is permanent.
* Provide data export and import for applications with important user-generated records.
* Do not store credentials, API secrets or sensitive personal information.

## Deployment

* Maintain a static, directly deployable repository.
* Use relative asset paths.
* Include .nojekyll for GitHub Pages.
* Maintain a documented deployment and device-testing procedure.
* Do not require offline operation or service workers in the initial platform release.

## Development discipline

* Keep applications independently executable.
* Reuse shared utilities when they provide substantive value.
* Do not overengineer the platform in anticipation of hypothetical applications.
* Update the repository specification when architectural decisions change.
* Distinguish automated browser tests from physical-device verification.
* Never report physical-device compatibility as verified unless the application has actually been tested on the target iPad.


## Privacy by design

Treat the repository, commit messages, issues, pull requests, CI logs and artifacts, and deployed GitHub Pages assets as public. Do not include personal names, identifying household details, real learner records, private diagnostic reports, credentials, or other sensitive information. Use synthetic fixtures and generic labels. Keep personal application data on the device by default; do not transmit it to external services without explicit approval and a privacy review. Never embed secrets in client-side code. Review changes for accidental disclosure before committing.

## Safari-first operation

Use ordinary Safari tabs and bookmark the root launcher. Standalone Home Screen installation is optional and no longer a release requirement. Validate layout and persistence in Safari; do not require shortcut replacement or implement custom standalone update machinery. See specification.md for observed limitations.
