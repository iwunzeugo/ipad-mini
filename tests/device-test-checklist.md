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

## Arithmetic Practice (ordinary Safari)

This list holds only what needs the real iPad. The automated tests cover scoring, timing, records, recovery after a reload, history, progress, import, export and layout in both orientations. They run in a modern engine, so passing them is not verification on the iPad. Do these checks in one sitting, and keep the results private.

1. [ ] **Version.** Open Arithmetic Practice from My iPad. In Parent → Settings, confirm that the game version at the top is 18.1.11. If it is older, reload the page.
2. [ ] **Look.** On the start screen, a practice question and the celebration, check that nothing is cut off, overlapping or missing. Turn the iPad sideways and check again.
3. [ ] **Tap feel.** Play a one-minute addition session at a normal pace. Answers should look pressed when tapped, and no tap should be missed, doubled or slow.
4. [ ] **Counting.** Play a counting session as the second learner. Touch each picture and check that it lights up at once. With the volume up, check that the number is spoken after a right answer.
5. [ ] **Turning mid-question.** Turn the iPad during a question. The same question should stay, with all three answers visible.
6. [ ] **Force-close.** During practice, close Safari from the app switcher and reopen the game. The unfinished session should be in Parent → History, marked cut off, with earlier sessions still there. Then open the game in a second tab and finish a short session. Go back to the first tab: its History should show that session too.
7. [ ] **Parent tabs.** Tap Practice, Progress, History and Settings. The tab names should stay still, with no grey flash.
8. [ ] **Colours and charts.** In Settings, open the demonstration. Under Show, each choice should give coloured squares. Tap a chart to see its label. For the second learner, wrong answers under Mix-ups should be pink or red. Then leave the demonstration.
9. [ ] **Keyboard.** Type a note on a session, and check that the page does not jump or zoom in a way that hides the box. In Settings, change a display name and, without closing the keyboard, tap **Export everything**: one tap should open it. Close it, and the new name should still be there.
10. [ ] **Backup.** In Settings, export everything, select all and copy it. Open Import or restore, paste it and check it. It should say the sessions are already here.
