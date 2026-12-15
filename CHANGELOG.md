# IIS Mastery release notes

## 1.9.0 · 2026-12-15

### Added

- Turn on **Guide me** in the Windows Playground guided path to highlight the next control. Tips explain the action and follow changes to the foreground app, forms and simulated server.
- **Find next move** scrolls to the control and brings it into focus. Dismiss a tip with **×** or **Escape**. The three launch questions offer guidance without revealing an answer.
- The switch stays available when the panel is folded. Reduced motion keeps the outline and descriptions while turning off the pulse and light trail.

### Compatibility

Existing WEB01 saves start with the switch off. The playground stores your selection alongside its local state. Pausing the path hides guidance, and resetting the playground clears the preference.

### Verification

The Chrome walkthrough checks 87 targets across 24 steps, including a moved window, keyboard focus, compact IIS panels and certificate issuance. Additional tests cover touch layouts, saved binding repairs, motion settings and cleanup after leaving the desktop.

## 1.8.1 · 2026-12-15

### Fixed

- Step 11 now shows the certificate option actually available for the project host. The guide distinguishes issuing a certificate from selecting an existing one.
- If HTTPS replaced HTTP, the guide highlights Add and restores the original HTTP address through learner input. Editing the existing HTTPS binding prompts the learner to cancel. Progress and the existing certificate are preserved.
- The live checks and map follow the current repair. Guidance also covers a mistyped site name, folder conflicts, missing SNI, duplicate HTTPS rows, W3C fields and the compact Actions menu.

### Verification

Chrome walkthroughs use the visible controls for all 24 steps on desktop and phone layouts. Saved-state tests exercise HTTP restoration, certificate reuse, SNI, duplicate bindings, reload and site name repair in isolated browser profiles.

## 1.8.0 · 2026-12-14

### Added

- Lesson and deep dive titles enter one word at a time. Headings, paragraphs and examples tilt into view as they reach the bottom quarter of the screen and settle flat at the reading line.
- Mouse wheel scrolling and section jumps ease to a stop. Reversing the wheel starts from the visible position. Pressing a key or tapping the page interrupts a glide.
- Chrome checks cover title timing, text perspective and brightness, controls in tilted panels, rapid wheel input, changes of direction and cleanup after leaving the reader.

### Compatibility

Touch gestures, keyboard scrolling, browser zoom and nested menus retain native controls. The motion effects respect reduced motion, forced colors and the learner profile animation setting. Saved progress is unchanged.

## 1.7.0 · 2026-12-14

### Added

- The bottom quarter of each lesson and deep dive gradually brightens as you scroll. GSAP Observer follows the viewport and keeps the last lines fully visible at the end of the page.
- Select a marker on the progress line to jump directly to its section. Hover or focus to preview the heading.
- Optional auto-scroll uses GSAP ScrollToPlugin with four reading speeds. It pauses for manual interaction and stops at the knowledge check.
- Chrome tests measure rendered text at three heights on desktop and phone layouts. They also check manual takeover, motion settings and repeated navigation during active scrolling.

### Compatibility

Both editions include GSAP locally. The fade and auto-scroll are disabled with reduced motion, forced colors or the profile animation switch. Existing saved progress and XP are unchanged.

## 1.6.0 · 2026-12-14

### Added

- All 48 lessons and 12 deep dives show a sticky section title, reading percentage and gently pulsing marker. The current heading lights up as you scroll.
- Open the title menu to jump to a section or use the arrows to move between adjacent sections. System and profile motion settings control the animation and smooth scrolling.
- Browser checks cover scrolling in both directions, keyboard navigation, phone and tall screen layouts, motion preferences and cleanup across repeated visits.

### Fixed

- Direct links to reading pages load the progress bar and course navigation styles immediately, even on a first visit before opening IIS Manager.

### Compatibility

Reading position resets when you reopen a page. Scrolling leaves saved course progress, guided steps and XP unchanged.

## 1.5.1 · 2026-12-14

### Changed

- The live dot pulses and the current stage has a breathing glow. A small light travels toward the next stage. The instructions and verified progress stay still as you read.
- The guide pauses these effects behind dialogs and stops them when the path is complete. System and profile motion preferences apply to both the open and folded guide.
- Added Chrome checks for idle motion, pause and resume, reload, completion and reduced motion. Existing saves and progress are unchanged.

## 1.5.0 · 2026-12-14

### Added

- Choose **Restart guided path** on the Windows Playground map to return to step 1. The confirmation shows how many steps you have completed. **Cancel** or **Escape** keeps your progress and the selected map preview.
- A confirmed restart minimizes open windows and picks an unused project name. Files, existing sites, IIS settings, practice tasks and course progress stay intact.
- Browser checks cover cancellation, keyboard focus, a completed path, an unsaved Notepad draft, reloading and restarting on a phone while Server Manager is already open.

### Compatibility

Existing saves still work. Restart affects only the guided path on WEB01. The separate **Reset playground** action still replaces the simulated machine.

## 1.4.0 · 2026-12-14

### Added

- Windows Playground’s **Live** row now follows the active window. Type a PowerShell command or folder name to see the next character. File selection, page edits, IIS fields and Edge addresses update the guide before you submit.
- Verified steps animate the progress bar, the mini-map and the toolbar percentage. Stage completions show a trophy. Hover over a station or focus it with the keyboard to see its step count.
- The Chrome walkthrough checks typing corrections, changing an IIS port, returning to a draft, phone layouts, rapid step changes, reduced motion and reloading without replaying a reward.

### Fixed

- Returning to the same site from the guide preserves an open IIS dialog. The HTTPS guide warns when you edit the HTTP binding that later steps need.
- Edge checks draft addresses using the simulator’s URL parser, including explicit default ports and the index page.

### Compatibility

Saved progress remains on WEB01. Draft feedback is temporary and only verified actions advance the percentage. The HTTPS exercise now checks that Server Name Indication is enabled as instructed. Previously completed steps stay complete. Both motion settings use the same progress checks.

## 1.3.0 · 2026-12-14

### Added

- Windows Playground now includes a six-stage **Guided path** beside **Practice tasks**. Use its mini-map to preview any stage, then return to **You are here** and continue working.
- The guide checks 21 actions on WEB01 and three production decisions. It highlights relevant controls and offers help when the site, pool, certificate or response differs from the expected result.
- The toolbar, current step and stage overview show live progress. A collapsed guide stays visible on small screens. Progress resumes on reload and remains independent of the main course.
- Regression checks cover choosing an unused project, previewing other stages, pause and resume, mobile interaction, publishing, HTTPS, monitoring, recovery and review answers.

### Compatibility

Existing playground saves can start the guide without replacing their files. Resetting the playground clears its hosting path. The exercise runs a static site on the simulator. Deployment to a real Windows server remains outside the lab.

## 1.2.1 · 2026-12-14

### Fixed

- The Windows Playground Recycle Bin now shows paper when it contains files or folders. Hover over the desktop, Start or File Explorer shortcut to see the item count. The icon uses the existing saved contents and respects reduced motion.
- Chrome checks cover deletion, reloading the desktop, restoring one or all items, and emptying the bin.

## 1.2.0 · 2026-12-14

### Added

- Drag a simulated file from File Explorer or the desktop to Edge, its taskbar icon or its desktop shortcut. A drop target shows the filename. **Preview in Edge** also works on small screens.
- Local previews support static HTML, linked stylesheets, relative links and plain text. Save changes in Notepad and refresh Edge. Choose **Open via IIS** on a published file to send a request and inspect the server response.
- Browser checks cover drag and drop in both builds, file edits, mobile actions and a round trip between a local preview and an IIS site. The repeated navigation check now includes a local preview.

### Compatibility

Existing progress and virtual disks use the same storage format. Previews read the simulated C: drive only and work with IIS turned off.

## 1.1.0 · 2026-12-14

### Added

- StackLab displays an animated server stack before the app loads. The title, color and activity match the selected destination, including deep links to Windows Playground, IIS Manager and the guided exercises.
- Startup shows four milestones and offers immediate entry once the app is ready. The first visit includes a short introduction. Returning visits and reduced-motion users skip the pause.
- Failed downloads offer a reload action. Slow startup exposes recovery options after 12 seconds.
- The new launch checks cover web and offline editions, responsive layouts, reduced motion, route changes and failed downloads.

### Fixed

- The offline file renders its startup interface before the large application script. License notices now stay in the course document and out of the HTML starter in Notepad.

### Compatibility

Course progress and saved playground data retain their existing storage keys. To keep local progress, replace the offline file at the same path or update the site on its existing origin.

## 1.0.0 · 2026-12-14

The initial Git snapshot preserves the existing 12-module course, guided setup, quizzes, hands-on labs, request simulator and Windows Playground. The tag identifies the project as imported before the loading-screen changes.
