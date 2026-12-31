# iPad Mini Application Platform

A small collection of static, touch-first web apps for an iPad Mini 2 running Safari on iOS 12.5.x. Version 0.1.4 includes the **My iPad** launcher and **Device Diagnostics**. Arithmetic Practice 18.1.10 provides eleven counting and arithmetic levels, private local learner profiles, timed practice and a parent dashboard. See the [platform specification](specification.md) and [development instructions](AGENTS.md).

## Develop locally

Serve this directory over HTTP from your checkout. Python is one option for local testing.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/` for the launcher or `http://127.0.0.1:8000/apps/diagnostics/` for Diagnostics. Serve from a parent directory containing the checkout as `ipad-mini/` to exercise the GitHub Pages subpath locally. Make changes directly to the HTML, CSS and JavaScript, then reload the page.

To add an application, create `apps/<app-name>/index.html` with app-specific assets alongside it. Add a launcher tile in the root `index.html`, use relative paths to any shared assets and include a **My iPad** link back to `../../`. Mark links between the launcher and app with `data-app-navigation` and load `shared/js/platform.js` to request fresh HTML on same-origin navigation in Safari and standalone mode. The navigation query does not change the storage origin. Existing cached pages may need a one-time refresh or versioned launcher URL to bootstrap this change.

## Publish with GitHub Pages

1. Create an empty GitHub repository named `ipad-mini` under the intended owner. For standard public GitHub Pages hosting, choose **Public**.
2. Push this checkout’s `main` branch to that repository. For a new remote, replace `USERNAME` with the GitHub owner and run these commands from the checkout.

   ```sh
   git remote add origin https://github.com/USERNAME/ipad-mini.git
   git push -u origin main
   ```

3. In **Settings → Pages**, set **Source** to **Deploy from a branch**, select **main** and **/ (root)**, and save.
4. When GitHub reports a successful deployment, open `https://USERNAME.github.io/ipad-mini/`. Verify that Diagnostics opens from the launcher and that its network check can fetch the shared stylesheet.

## Verify the iPad

Open the published launcher in ordinary Safari and follow the [physical-device checklist](tests/device-test-checklist.md). Home screen mode is optional and is not a release gate.

In Diagnostics, basic browser and storage checks run at load. **Run automated checks** also measures network and rendering performance. Use the touch controls and audio button, then record the manual observations. Touch counts and latency measurements are saved in localStorage and backed up in IndexedDB when available. Export a report to keep a copy outside Safari’s site data. The persistence record is also stored locally. Export the other measurements and manual observations before closing the page.

Use **Select JSON to copy** or **Download or select JSON** and Safari’s Copy command. The report includes the browser user agent and any notes you enter. Review it before sharing, and keep device reports out of the public repository.

A desktop browser run can verify the workflow. The physical iPad supplies the compatibility evidence.

## Safari-first operation

Use ordinary Safari tabs and bookmark the root launcher. Standalone Home Screen installation is optional and no longer a release requirement. Validate layout and persistence in Safari; do not require shortcut replacement or implement custom standalone update machinery. See specification.md for observed limitations.

## Arithmetic Practice

Open Arithmetic Practice from My iPad. In Parent → Settings, configure two local learner display names; the stable identifiers are `learner1` and `learner2`. Each learner has independent level, duration and history. Parent Practice selects a level and official or software-test classification; Progress and History provide analysis and review; Settings exports JSON and three CSV tables, restores backups and configures thresholds and distractors. Data and names stay in this browser. Export periodically and keep backups private. Before importing older named-profile records, set matching display names locally; unknown profile IDs are rejected rather than assigned silently. Pre-profile schema 2.0 records map to learner1. There is no cloud synchronization.

The browser smoke test in GitHub Actions runs `tests/arithmetic-smoke.cjs` and `tests/arithmetic-full.cjs` in WebKit. The full checks remove browser features newer than iOS 12 and flexbox gap, then play every level in both orientations and exercise recovery, history, progress, backup and storage failures. This is an approximation, and the physical checklist remains the compatibility evidence.
