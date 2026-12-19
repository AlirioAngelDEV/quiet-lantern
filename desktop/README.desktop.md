# Quiet Lantern 0.4.0 · Windows desktop

Open Quiet Lantern. Spanish is the default. Use ES / EN at the upper right of the planner or timer to switch languages without stopping the clock. The selection stays in %LOCALAPPDATA%\EmberFocus\language.txt so existing Ember data is preserved; task titles, personal names and notes are never translated. The book opens on today's local date. Choose Together or Solo, click a name to edit it and click its colored star to rotate the ink. Enter a task and a pomodoro estimate. The first open task on each page is selected automatically. Pick a different row or use the pencil to edit a task and leave a return note. Check a circle to finish a task; the estimate is not a deadline.

Use the arrows for other days. Click the date to return to today, or Today next to an open task to carry its current progress and note forward. The previous day's record is preserved. Start together runs one timer. Only a completed focus credits the two selected goals. Pause, reset, switching and breaks never count. The planner is unavailable during active or paused focus. During a break the clock keeps running while you plan. Press Esc to return to the timer.

Plans are local to this Windows profile in %LOCALAPPDATA%\EmberFocus\daybook.json. There is no account or external sync. Open only one instance at a time. The previous two notes are copied once on first use; earlier versions keep their own fields.

A shared-screen focus timer for two people. Built for Windows x64, with a Rust clock and a bundled local interface rendered by WebView2 (Tao + Wry). No server, login or sync.

## Use

Run Quiet Lantern on Windows with Microsoft Edge WebView2 Runtime. Write one next step each in the two optional fields. Choose Break to set 5 or 10 minutes, then Focus to set 10, 15, 25 or 45 minutes. Use the main button or Space to start, pause or resume. Reset and switch ask before discarding an active interval.

The lantern is a silent play area, not a timer control. Hover, stroke the flame or click to interact. Focus stories are shuffled without repeats per interval and stop before the last 20%. The closing sequence follows the native countdown. A paused interval uses real waiting time for the chair (five minutes) and nap (ten minutes). The next focus always waits for you. Windows reduced motion keeps the original still artwork.

At zero the alarm plays once unless muted. The timer waits for you: click Start break to begin resting or reset for another round of the same kind. A break does not count as a focus session. The lamp rests after finishing until the next focus session starts. The four markers cycle; the number counts finished focus sessions since launch.

- Space: start, pause or resume when not editing or using a focused control
- F11: toggle full screen; Escape: dismiss a panel or leave full screen
- R: reset; S: switch modes; T: open the planner outside active focus
- Speaker: choose music or ambience, adjust the master volume, mute or preview the native chime

The app saves note text, durations and volume as plain JSON in %LOCALAPPDATA%\EmberFocus\preferences.json. WebView2 uses a separate profile inside the same directory. Closing the window ends the current interval. Keep the computer awake for timely sound. No system volume changes or background service.

## Development

Use Rust stable (edition 2024), the Windows MSVC build tools, Windows SDK and WebView2. The build embeds the shared local sound module and audio from `../web/public`; it never fetches media at runtime. Node is used for the optional expression and integration tests.

    cargo test --release --locked
    node motion.test.js
    node --test director.test.js
    node --test *.test.js
    cargo build --release --locked

Run target\release\quiet-lantern.exe. For manual end-to-end testing, cargo run --release --locked --features preview uses a separate local profile and 60x speed (25 minutes in 25 seconds). Never distribute the preview binary. The preview can skip short stories. ui/director.js selects the pose, ui/performer.js draws it and ui/motion.js supplies the fallback art.

The monotonic timer is in src/timer.rs. The native event loop and local preferences are in src/main.rs. build.rs synthesizes a soft piano-like arpeggio and embeds the Windows icon. The local UI is under ui/. The forest is procedurally drawn on resize, not every frame. The lantern stays still; the character layers respond to elapsed time. Windows reduced-motion settings disable continuous movement.
