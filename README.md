# IIS Mastery

**From a release**, open `IIS Mastery.html` in a modern browser. For static hosting, extract `IIS Mastery Web.zip` into the web root.

**From a Git checkout**, run `npm ci` and `npm run build` with Node.js 22.17 or compatible to create the offline file and `dist/`. Use `npm run dev` for development. See [release notes](CHANGELOG.md) and the [version control guide](docs/releases.md).

Choose **Launch desktop** under the course introduction to explore a simulated Windows machine. Select **Setup** for a complete installation walkthrough or **Start at step 0** to join the guided course on a prepared Windows desktop. The file includes the interface, course data, fonts, simulations and images. You can study offline. Links to Microsoft Learn need an internet connection.

## Opening a workspace

StackLab shows the requested workspace while the app starts. The four marks indicate startup milestones for the initial page, application code, workspace UI and readiness. They measure startup independently of course completion. On the first visit in a tab, **Enter now** opens the app as soon as it is ready. Later visits skip the introductory pause. Long workspace transitions use the same screen.

The loader follows the operating system’s reduced motion preference and **Learner profile → Interface animations**. If a file fails to load, use **Reload**. If a download stalls, the recovery controls appear after 12 seconds.

## Reading a lesson

The bar below the introduction follows you through lessons and deep dives. Select the section title to jump to a heading, or use the arrows to move one section at a time. **Escape** closes the menu. The percentage follows your scroll position in either direction and reaches 100% at the knowledge check. Reopening a page starts at the overview. Course credit and XP still depend on passing the activities.

Titles settle into place one word at a time. As you scroll, headings, paragraphs and examples tilt into view in the bottom quarter of the screen. They sit flat at full brightness in the upper three quarters.

Wheel scrolling and section jumps ease to a stop. Reverse the wheel, tap or press a key to interrupt a glide. Touch scrolling, keyboard navigation, zoom and scrolling inside menus keep their usual controls. Hover over a dot on the progress line to preview a section title, or select the dot to jump there.

Choose **Auto-scroll** to read hands-free. On a phone, tap the play icon to reveal the speed menu. Choose 0.5×, 1×, 1.5× or 2×. Scrolling manually, interacting with the lesson or switching tabs pauses playback. It stops at the knowledge check and leaves your answers to you.

To read without motion or fading, turn off **Learner profile → Interface animations** or enable reduced motion on your device. Forced colors also disable these effects. Scrolling uses the browser’s normal behavior, section jumps are instant, progress tracking still works and auto-scroll is hidden.

## Windows Playground

Open **Launch desktop** on the home page or visit `#/sandbox`. WEB01 starts with IIS installed, a running default site and a writable virtual C: drive. You can practice without a Windows license, VM, VPS or network connection. Use **Practice tasks** to display or hide the seven objectives. On larger displays, pin the card to keep instructions beside your apps.

### Guided hosting path

Choose **Guided path → Start guide** beside Practice tasks. The 24 steps take you from Server Manager and PowerShell to publishing a static site, securing HTTPS, checking logs, recovering from an outage and reviewing a production launch. The example uses Orbit. When the name is taken, follow the alternate name and address in the guide.

Turn on **Guide me** in the top row of the live guide for step-by-step highlights. A pulsing outline follows the next control, and a short tip explains how to use it. The guide responds as you type, switch windows or correct a setting. You still choose when to save, submit or answer. In the final review, the guide highlights the question and leaves the decision to you.

Use **×** or **Escape** to hide the current tip. **Find next move** brings the control back into view and focuses it. On a phone, tap the current step to expand the panel. The switch stays available when the panel is folded. It starts off and the playground remembers your choice locally across pauses and reloads. Pausing removes highlights until you resume.

**At step 11**, keep the HTTP address. In IIS Manager, open the site, choose **Actions → Bindings… → Add…**, set **Type** to **https**, and enter the guide’s host and port. Check **Require Server Name Indication**. The **SSL certificate** list offers **Issue lab certificate for orbit.test** for a new host. If the lab already issued it, choose **orbit.test**. Click **OK**.

If the only row is already HTTPS, leave it intact. Choose **Add…** and restore **http** on **orbit.test** using port **8082**. For another project, use the host and port shown in the guide. The guide resumes after verifying both bindings. You can keep your files, certificate and progress.

**You are here** marks your current stage. Hover over a mini-map icon or focus it with the keyboard to see how many steps you’ve completed there. Choose an icon to preview the stage, then **Back to my step** to find your current task. Use **Resume guide** to return to the desktop. The percentage advances when the simulator verifies an action or a review answer. You can collapse the guide and keep working. On small screens, tap the current step to expand it again.

The **Live** row follows the active window. Type a PowerShell command or folder name to see which character comes next. The guide checks file selections, page content, addresses and IIS fields as you work. Field checks are temporary. When you complete a step, the mini-map lights up and the toolbar shows the new percentage. Turn on reduced motion to keep the same feedback without animation.

**Pause guide** or switching to **Practice tasks** pauses tracking. The saved position belongs to WEB01, separate from the main course path. A playground reset also clears this guide. Confirming a step records that you completed it, even if you later edit the site. The last three questions cover real deployment decisions. A completed lab does not provision a production server.

To start over, open **Guided path → Restart guided path** and confirm with **Restart path**. On narrow screens the button reads **Restart**. This resets the 24 steps to zero and minimizes open windows. Your files, IIS sites, practice tasks and course progress stay intact. The guide picks an unused project name if Orbit already exists. **Cancel** or **Escape** returns to the same preview.

### Free practice

**Preview a file in Edge** by dragging **Documents → Starter.html** from File Explorer onto the simulated Edge window, desktop shortcut or taskbar icon. On a phone, select the file and tap **Preview in Edge**. Edit it in Notepad, save and refresh Edge to see the new version. A local preview uses the simulated drive and works with IIS off. When a file belongs to a configured site, **Open via IIS** sends a request to that site and enables **Inspect**.

1. In File Explorer, open `C:\Sites` and create a folder called `Demo`. Open the folder, choose **New file** and create `index.html`.
2. Write `<h1>Hello from WEB01</h1>` in Notepad and save. **HTML starter** also provides a complete example page.
3. In IIS Manager, choose **Add Website…**. Enter `Demo` for the site, `C:\Sites\Demo` for the physical path and `8081` for the port. Leave the host name empty.
4. In the simulated Edge browser, visit `http://localhost:8081/`. Use **Inspect** to see the binding, worker, response headers, request path and log. Edit the file in Notepad, save and refresh Edge.
5. In **Application Pools**, stop the Demo pool. Refresh Edge and inspect the 503 response.
6. Start that pool and refresh the same URL. Check the worker process and confirm that the site returns 200.
7. On the site, select **Bindings… → Add…**. Choose HTTPS, port 443 and host `demo.test`. Issue a lab certificate for the host, save and test `https://demo.test/`.

Open apps with one click on desktop icons, the taskbar or Start. Open files and folders inside Explorer with a double-click or select an item and choose **Open**. Click a window’s small app icon for snap controls. Drag the title bar to move a window, double-click it to maximize or drag an edge to resize. Narrow screens show one window at a time with the other apps available on the taskbar. Right-click the wallpaper for desktop shortcuts and alternate colors.

Use **Start → Run** to open `inetmgr`, `services.msc`, a folder or a site address. Press Ctrl+Alt+R to open Run, Ctrl+Alt+E for Explorer, Ctrl+Alt+I for IIS Manager or Ctrl+Alt+D for the desktop. Type `help` in PowerShell to see the supported commands. Changes made in PowerShell are visible in the graphical tools. **Services** controls W3SVC and WAS. **Server Manager** can remove and restore the role while retaining practice content. Choose **Setup** on the course page for the full installation walkthrough.

### What the playground models

This is a browser simulation of Windows hosting workflows. The disk contains text files. Edge previews static HTML, basic styles and local links. Scripts, external assets, real certificates, arbitrary PowerShell and server-side runtimes are outside the simulation. Named bindings get simulated DNS entries. Use Edge inside the desktop to visit them. The feature does not open network ports, change your computer or run an operating system.

The desktop saves to `stacklab-windows-1` in local browser storage. **Reset playground** clears this machine independently of the course and guided setup. Course progress export excludes the virtual disk. Use one editing tab at a time. Browser storage can be cleared, blocked or limited, particularly for local HTML files. If you see **Session only**, changes may disappear on reload. Keep any work you need to retain in a separate copy.

The drive limits are 300 items including recycled files, 131,072 characters per file and 524,288 characters total. The playground keeps 40 request records, 50 browser history entries, 40 Explorer locations and 60 terminal commands. Closing a window releases its in-memory UI. Saved disk and server state persist. The clock pauses while the page is hidden.

## Setup simulator

Open **Setup** and choose **DVD Drive** on the virtual boot menu. Each successful action advances the simulator. **Show me** highlights the relevant control. Select **This screen** for the reason behind the action or **On Ubuntu** for a familiar comparison. Use **All screens** to revisit an individual task. Each phase can also be selected from the progress bar.

| Screens | Phase | What you do |
| --- | --- | --- |
| 1–10 | Windows Server | Boot the virtual DVD, choose Standard Evaluation with Desktop Experience, select the empty disk, watch installation and sign in with a simulated practice key. |
| 11–15 | Desktop | Connect to WEB01, find the prepared Beacon folder in File Explorer and launch Server Manager. |
| 16–30 | Install IIS | Add the web server role, inspect role services, verify the default site at `http://localhost/` and open IIS Manager with `inetmgr`. |
| 31–37 | Publish site | Name the site Beacon, set the folder to `C:\Sites\Beacon`, bind HTTP to `127.0.0.1` on a lab port and confirm that `index.html` is present. |
| 38–46 | Browser test | Test the selected address in Edge, inspect the document in Network, check Content-Type, request `missing.html`, trace the 404 to a physical path and verify recovery with `index.html`. |

The simulator models a private Windows Server 2022 lab. It prepares remote access, a network and example files after sign-in. No credentials, license acceptance, VM, DNS entries or disk changes are required. The screens model selected controls and role services. See Microsoft’s guides to [installing Windows Server](https://learn.microsoft.com/en-us/windows-server/get-started/install-windows-server), [adding IIS](https://learn.microsoft.com/en-us/windows-server/networking/core-network-guide/cncg/server-certs/install-the-web-server-web1), [creating an IIS site](https://learn.microsoft.com/en-us/iis/get-started/getting-started-with-iis/create-a-web-site) and [inspecting network activity in Edge](https://learn.microsoft.com/en-us/microsoft-edge/devtools/network/).

If your VPS already has Windows, select **Install IIS** to load a prepared checkpoint. Skipped screens earn no completion. Select **Publish site** to practice the binding directly. The browser checks unlock when you publish. For example, choosing port 9123 makes the test URL `http://127.0.0.1:9123/` inside the simulated browser. You can pick 1024–65535 in this lab. Changing the port clears the checks that depend on the previous address.

Open the server icon or the status bar under the screen to see the site list and successful exercise records, including the intentional 404. Each document record shows the application pool, worker ID and UTC log line. The report opens a practice copy of your site in **Browser Lab** and **IIS Manager**. Experiment there without changing your original setup or other Manager tasks. Use **Local preview** from the development server to test a practice copy in a separate real browser tab.

The setup percentage covers 46 screens. Completing screens 11–30 also credits the corresponding desktop steps in the 143-step guide. The other setup screens are additional practice with no extra XP. Progress export includes the completed screens, selected port and verified document timestamps. **Restart setup** clears only this walkthrough. Credit already earned in the guided course stays saved.

## Guided path from Ubuntu VPS to IIS

If you know Ubuntu hosting and are new to Windows, start by selecting **Connect** on WEB01. This is a simulated Windows Server 2022 desktop. You do not need Windows, a VM or login credentials. Select **Show me where** to highlight the next control. A mistaken click or command explains what to try next. Use **Next step** after each successful action.

| Stage | Steps | What you practice |
| --- | ---: | --- |
| 00 · Windows desktop | 20 | Open File Explorer, find the Beacon folder, install the web server role in Server Manager, verify localhost and launch IIS Manager with `inetmgr`. |
| 01 · PowerShell | 10 | Type or insert a Windows PowerShell 5.1 command and interpret its sample output. Compare Bash commands, paths, service names, permissions, HTTP requests and request logs. |
| 02 · First website | 36 | Trace a request, configure a website, select the right binding and work with application pools. |
| 03 · Secure hosting | 36 | Explore configuration inheritance, handlers, access control, certificates and HTTPS. |
| 04 · Production | 36 | Examine routing, logs, performance, web farms, deployment and recovery. |
| 05 · Final challenge | 5 | Migrate the Beacon shop from nginx. Make 15 decisions across five cases involving site routing, file access, static files, availability and rollback. |

Each of the 12 IIS modules has nine guided activities. Work through four lessons, perform a Manager task, inspect a browser request, solve a lab, answer a deep-dive scenario and take the module quiz. Each lesson compares Ubuntu and Windows and asks you to predict what happens in a worked example. In Browser Lab, **Try URL** runs the suggested request. Select the indicated stage or Inspector tab to verify it. Use **Show me** if you need help locating that control.

**View path** opens the six-stage map. Pick any stage or use **Resume guide** to find the earliest unfinished step. The step selector lets you revisit any desktop or PowerShell exercise. **Pause guide and browse freely** keeps your completions. To return, open the map again. While the guide is active, the header percentage measures all 143 steps. This includes the 72 core activities, which earn XP. Previously completed core activities and Manager tasks count automatically.

The desktop models selected role options, and the terminal recognizes only the exercise commands and selected aliases. It never runs shell input on your device. The setup examples follow Microsoft’s [Server Manager walkthrough](https://learn.microsoft.com/en-us/windows-server/administration/server-manager/add-remove-roles-features) and [PowerShell pipeline guide](https://learn.microsoft.com/en-us/powershell/scripting/learn/ps101/04-pipelines).

## How to use the course

1. Try **Course preview** to follow a browser request. Select a stage, drag the playback bar or change the speed. Switch on **Missing file** and expand **Inspect HTTP exchange** to compare a 200 with a 404. The clock measures the animation, independent of server response time.
2. Study a module in order or jump to a topic from **All modules**. Click underlined terms for definitions. Press Command K or Control K to search desktop actions, commands, Ubuntu comparisons, lessons, migration cases, glossary terms and Manager tasks.
3. Complete each two-question lesson check. You need both answers correct. Choose **See results** to finish an attempt. Each completed lesson earns 20 XP.
4. Open the module lab, experiment with the inputs, and run the checks. Each solved simulation earns 50 XP. For real server practice, the **Windows lab** tab has a separate optional exercise with expected observations.
5. Pass the module quiz by answering at least four of five questions correctly for another 50 XP. Open **Quizzes** to practice across modules or revisit missed questions. Correct retries remove those questions from the review list. Practice rounds award no extra XP.
6. In free browsing mode, look below **All modules** for optional deep dives. Explain each case before revealing its model answer. Use the guided path to answer a scenario question and earn step credit.

The 72 core activities include 48 lessons, 12 simulations and 12 quizzes. Completing them all earns 2,160 XP. The progress page tracks Manager tasks and Windows practice separately. XP measures course activity and has no certification value.

## Practice in IIS Manager

Select **Manager** for 12 guided tasks. Start with **Beacon → Content View → index.html → Browse**. Change the request path to `/lost.html` and select **Send** to see the response and a sample W3C log. On a small screen, switch between **Connections**, **Workspace** and **Actions** with the tabs above the console.

Use **Show me** to locate the next control or turn **Guidance** off to explore. Each task has its own simulated server, so you can try a different task and come back. **Reset practice** restores the current server and preserves credit. The console models selected IIS workflows. Some panes are read-only and the test browser never contacts a real host.

Every lesson includes an example screenshot. Open **Real screenshots** in Manager or expand a lesson image to browse 33 original Microsoft Learn captures. Use the arrow keys to change screenshots and +, − and 0 to zoom or fit. Some training dialogs also include a comparison image. Each screenshot links to its original article. Windows themes, feature names and installed modules vary across the examples. The [image catalog](src/course/screenshots.js) lists source pages and image URLs.

## Browser lab

Open **Browser** in the main menu or **Open browser** in Manager. Both use the same simulated server for the selected task. Each of the 12 tasks includes a browser experiment and example URLs below the trace. Use **Sites** to list the addresses you have configured. The built-in address bar never makes an external request.

1. Start with task 01 and enter `http://127.0.0.1:8088/`. Follow **Visit the moon** and **Read field guide**. Use **Back**, **Forward** and **Reload** to send new requests.
2. Select a stage in **Request flow** to pause it. **Timings** shows an illustrative timeline for each stage. The page responds immediately, then the trace plays in slow motion. Replaying a trace creates no new requests.
3. Try `/planet.glb`. In the initial setup this returns 404 with a MIME restriction. Use **Open MIME Types** in the inspector. Add `.glb` with the value `model/gltf-binary`. Open the browser again, then select **Compare** to see what changed.
4. Open **Headers**, **Logs** and **History** to inspect the exchange and retry previous addresses. **Compare** initially selects the previous visit to the same URL if available. You can select any earlier visit in the last 32 requests.
5. Use **Client** to change simulated name resolution, gzip support or Windows identity. The lab creates a local name record for each named binding. A real environment needs separately configured name resolution.

To build a new site, open task 02 in Manager. Choose **Sites → Add Website**. Use `C:\Sites\Beacon` for the sample website or a new folder followed by **Content View → Add sample files**. Use a free port and a host such as `gallery.test` to try named bindings in the built-in browser. Switch back to **Browser** and type the host and port. Changes to the selected task stay in the course tab.

The lab models selected GET requests and processing stages. It uses predefined pages, illustrative timings and simplified bindings, certificate checks and authentication. It does not run Windows, .NET or user-supplied code. See Microsoft's guides to [IIS architecture](https://learn.microsoft.com/en-us/iis/get-started/introduction-to-iis/introduction-to-iis-architecture), [site bindings](https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding) and [status codes](https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/http-status-code) for the underlying concepts.

### Optional real browser preview

Run `npm run dev` in the project and open its local URL. You can also use `npm run preview` after a build. The standalone HTML includes the browser simulator. Serving real pages on another port requires the project's local server.

1. In **Browser**, choose task 01, then **Local preview → Start local preview**. The optional listener uses HTTP on 127.0.0.1 and a configured port from 1024 through 65535. Use a blank host name, localhost or 127.0.0.1. If the port is occupied, change the binding to an unused port.
2. Open the displayed address in another tab. Leave the course open alongside it. Watch for **Local tab** in the simulator. Return to Manager, change the default document or stop the pool and reload the other tab. Each GET appears in the task history.
3. Select the live port button and choose **Stop preview** when finished. Leaving the task stops the preview. An idle listener also expires after 15 minutes without a request or configuration sync.

Local preview serves fixed teaching pages with real HTTP status codes. Binary resources have illustrated previews. It uses a restricted header set and keeps the sign-in challenge inside the simulator. If the simulated site is stopped, the companion returns its own 503 explanation while the trace shows where a connection would fail. Use the built-in browser for HTTPS, custom names, identity, and simulated headers. Nothing writes to IIS, system DNS, the hosts file or the Windows directories shown in the lab.

## Progress and portability

Course progress, completed guide steps and migration cases, Manager tasks, Windows practice checkboxes, bookmarks, review questions, display name and preferences are stored locally in the browser. Finish all three decisions in a case to save its completion. Unfinished answers and first-try scores reset on reload. Guided Manager settings and selected rows last for the tab session and are excluded from backups. The separate Windows Playground keeps its saved machine across sessions.

Use the astronaut profile menu to export a JSON backup and import it in another browser. Export before moving the HTML file, switching between the offline file and a web server, using another device or clearing browsing data. Browser restrictions on local files or private sessions may prevent persistence.

## Scope

This course focuses on Microsoft Internet Information Services 10 on Windows Server. Each lesson, supplementary reading and optional practical links to Microsoft documentation. IIS features and command availability vary by Windows edition, installed role services and extensions. Browser labs model a limited set of conditions. They make no system changes and send no requests to an IIS server.

The optional Windows tasks are intended for an isolated disposable lab VM with the listed prerequisites. Use a snapshot before following the Beacon site setup. The Windows commands and IIS Manager steps were not executed on a Windows host during development.

## Development

Use Node.js 22.17 or compatible and npm. The UI is built in React with Vite and uses local Plus Jakarta Sans and IBM Plex Mono font files. GSAP Observer tracks the reading fade and perspective. ScrollToPlugin drives wheel scrolling, section jumps and optional auto-scroll. Both ship with the offline file. Artwork credits and generation prompts are in [docs/artwork.md](docs/artwork.md).

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies |
| `npm run dev` | Serve the development app |
| `npm run build` | Produce the static site in `dist/` and rebuild `IIS Mastery.html` |
| `npm run verify` | Build both editions, run the automated tests and check the loading screen in local Chrome |
| `npm run test:reading` | Check text brightness and tilt, title timing, controls in perspective, wheel input, auto-scroll, jumps, keyboard controls, motion settings, phone and tall layouts, and course credit |
| `npm run test:launch` | Check startup and error recovery against the current web and offline builds |
| `npm test` | Validate course data, lab solutions and progress rules |
| `QA_CAPSTONE_URL=offline npm test` | Include all five migration cases in Chrome against the rebuilt standalone file |
| `npm run guide` | Exercise the desktop, PowerShell, guided transitions, request inspections, predictions, saved progress and responsive layouts in Chrome |
| `npm run setup` | Walk through all 46 setup screens and test checkpoints, binding changes, browser results, Manager handoff, reset and progress import |
| `npm run setup -- --mobile` | Repeat setup at phone width with hints and a five-digit port |
| `npm run test:hosting` | Walk all 24 steps on desktop and phone layouts and check Guide me targets, saved binding repairs, certificate selection, site names, the mini-map, motion, restart and resume |
| `npm run sandbox` | Test the guided hosting path, file drops, local previews, site publishing, HTTPS, file edits, error recovery, window management, progress isolation and phone layouts in Chrome |
| `npm run resources` | Collect garbage in Chrome and compare retained DOM, listeners, scheduled tasks and heap across 20 route cycles after warm-up |
| `npm run resources -- --extended` | Track browser resource counts every 20 cycles up to 80 |
| `npm run browser` | Test the rebuilt offline file with Playwright and an installed Google Chrome |
| `npm run manager` | Test all Manager tasks, gallery images, trace playback and mobile navigation in Chrome |
| `npm run flow` | Test offline browsing, configuration changes and a second Chrome tab. Run the dev server first or set BASE to its local URL. |
| `node qa/flow.mjs --offline` | Test just the built-in browser without a local server |
| `npm run preview` | Serve the production site locally |

## Production build

Run `npm ci` and `npm run build` before deployment. The web build splits course content, UI dependencies and simulator routes into cacheable files. A second build in memory embeds every route and course asset into the offline HTML.

For static hosting, copy the contents of `dist/` to a static web server. Routes use URL fragments. The root `index.html` is the Vite development entry point. The standalone HTML is the file to open directly.

Deploy the generated files together and keep older hashed assets available to open tabs during updates. Revalidate `index.html` and stable artwork paths when shipping a release. Serve the hashed files under `assets/` with long-lived caching. The optional separate-browser localhost preview in Browser Lab is only available through the local Vite server. The Playground remains self-contained on a static host.

Run `npm run preview` for a local check. Set `BASE` to that server’s URL, including its trailing slash, when running `npm run sandbox` to test the deployable build instead of the offline HTML.
