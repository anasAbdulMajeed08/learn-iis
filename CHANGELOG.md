# IIS Mastery release notes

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
