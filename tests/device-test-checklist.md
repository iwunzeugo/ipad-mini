# iPad Mini 2 physical-device checklist

Use an iPad Mini 2 running iOS 12.5.x. Record the iOS version from **Settings → General → About**, the Pages URL and the test date. Use the device report for observed values. The expected portrait viewport is approximately 768 × 1024 CSS pixels at a pixel ratio of 2.

## Safari

- [ ] On Wi-Fi, open the Pages launcher URL. Confirm the app name and version, tap **Diagnostics**, then use **My iPad** to return.
- [ ] Keep orientation lock off. Rotate the launcher and Diagnostics in both directions and verify readable text, usable controls, no horizontal overflow, and updated viewport dimensions. Record both layouts in Diagnostics.
- [ ] Run automated checks and record unexpected feature, storage or benchmark results. Keep the app visible during the benchmarks.
- [ ] Tap each touch target and rapidly alternate targets. Compare visible feedback and activation counts against your actions. Note missed taps, unexpected repeats and subjective responsiveness.
- [ ] Record some taps, open another app, then return to Diagnostics after it has reloaded. Verify the counts and note the storage status. Tap **Reset counts**, then reopen again to confirm they remain cleared.
- [ ] Tap **Play test tone** with media volume audible. Record whether the tone is heard.
- [ ] Tap **Retry asset load** on Wi-Fi. With Diagnostics still open, disconnect Wi-Fi and retry. Confirm a clear error, reconnect Wi-Fi, and retry until the asset succeeds. Record the sequence and timing.
- [ ] Tap **Save record** and note its timestamp. Close the Safari tab, reopen the published URL, return to Diagnostics and tap **Check record**. Compare the timestamp and record your observation.
- [ ] Restart the iPad, reopen Diagnostics in Safari, and check the same record without saving another. Record whether the timestamp survived. Re-enter earlier manual observations if needed.
- [ ] Export the report as JSON and open it if the browser offers a file. Use **Select JSON text** and copy the report as a fallback. Confirm the result contains timestamps, environment data, measurements and observations.

## Home screen

- [ ] Open the launcher URL in Safari and use **Share → Add to Home Screen**. Confirm the shortcut name and icon.
- [ ] Open **My iPad** from the shortcut. Navigate to Diagnostics and back, checking whether both remain in the expected application view. Record the reported display mode and what you observed.
- [ ] Repeat the portrait, landscape, touch and audio checks from the shortcut.
- [ ] Save and verify a persistence record within the shortcut’s own context. Check again after closing it and after restarting the device. Record each outcome.
- [ ] Export a separate standalone-session report. Review notes for personal information before sharing the reports privately.

Physical-device compatibility remains open until these checks have been performed on the target iPad.

## Arithmetic Practice 18.1.3 (ordinary Safari)

- [ ] Open Parent → Settings and confirm the game version at the top matches this heading.
- [ ] Open from the launcher; verify two generic learners and My iPad navigation. Set local names in Parent → Settings, return to start and confirm the labels.
- [ ] Test foundational addition in portrait and landscape with expanded address bar; check stable equation placement, three fully visible answer targets, incorrect retry and correct feedback.
- [ ] Test counting in both directions: touch objects and verify highlights/optional speech; match a numeral to pictures. Rotate during a session.
- [ ] Finish early with two taps, then run a short software test to natural completion. Check progress bar, celebration and parent history, attempts and review notes; confirm excluded tests do not count in progress.
- [ ] Force-close Safari during practice and reopen; confirm interrupted record recovery, completed history and settings. Check both learner histories independently.
- [ ] Inspect Progress, heatmaps, charts, demo isolation, JSON/CSV text selection, JSON import and duplicate handling. Keep actual records private. Confirm return to My iPad.
- [ ] In Parent → Settings, open the demonstration. Choose First-attempt accuracy, Median correct time, then Number of answers, and confirm the heatmap squares show lighter and darker blue. Choose the second learner and confirm wrong answers in the Mix-ups tables have red shading.
- [ ] In Parent, tap Practice, Progress, History and Settings in turn, in both orientations. Confirm the tab labels stay still and no grey or doubled text lingers.
