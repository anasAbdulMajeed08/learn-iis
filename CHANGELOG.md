# IIS Mastery release notes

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
