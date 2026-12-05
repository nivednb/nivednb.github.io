# Nemix viewport checkpoint
Base: 790fa1da5be7aba9df5d8f3db4dff6756a0ca17d. Verified with the real preview modules and Chromium 131 served locally. The live root and live /nemix-preview/ HTML separately matched main (3258265) byte for byte; the development branch was not deployed.

At 1280×800 and 390×844, the original fixed 3500-unit canvas showed no building polygons at the bottom, despite the simulation creating 14 facilities during the run. The same browser sequence (idle, 40 px wheel, bottom, back to top) on the repair showed:
- Idle: only N.Engine and 12 agents at both sizes; no automatic expansion.
- First 40 px: construction visible and five facilities allocated (one may be ahead of the visible frontier).
- Bottom: architecture in the viewport at both sizes. Upper parts can scroll normally out of view. Returning to the top retains construction. No page errors or horizontal overflow in these runs.
- The taller mobile whitespace and small architecture labels remain a composition/readability issue, not a fully blank viewport.
- Unit regression: `node --test tests/nemix-viewport.test.mjs`.

An independent 8,000-tick simulation with 27 incremental unlocks allocated all 28 facilities (27 operational; 19 workers and 360 repairs). The Living Mind exhibit was absent from that run, while the MyPod exhibit was constructed in state but was not rendered as usable navigation. Facility count alone is not an acceptance criterion. Next: trace why the adaptive planner selects storage over the missing research prerequisites in the Living Mind territory, then verify both built entrances as usable links. Do not deploy the preview as the root on this evidence.

## Usable world checkpoint: December 5, 2026

- The relay planner formerly demanded its advertised three-slot output capacity from a prerequisite that supplies two slots. It now asks for one input slot. Existing routes can satisfy nearby prerequisites, and each district proposes its minimum distinctive services through the same construction-delivery model. Build batching and bounded local crews keep the opening responsive.
- Genesis uses a static SVG derived from the first-pose petal meshes of the existing Living Mind Lotus GLB (`scripts/make-nemix-lotus-emblem.py`; NumPy and SciPy are offline authoring dependencies only). No model, animation loader, image CDN or web fonts are fetched by the homepage.
- Both links come from completed, builder-attributed exhibits. Their terminals are mounted beside district landmarks and persist as the city grows. Their service buttons request actual in-simulation repairs, not a separate canned animation. Workers remain visible during dispatch; static architecture is rebuilt only on construction changes.
- Unit and integration: `node --test tests/nemix-*.test.mjs`, 7 tests. Four scroll schedules reached 28 operational facilities, both exhibits with builder provenance, resident crews, and maintenance. Chromium 131 browser harness exercised desktop wheel and a mobile touch swipe, no initial construction, both completed links via simulated navigation requests, backward persistence, no clipping/overflow of the signs, a successful maintenance drill and reduced-motion idle behavior. Run `python -m http.server 8768` from the repository root, then `CHROMIUM_PATH=/path/to/chromium python tests/nemix-world-browser.py`. Playwright may also use its own installed Chromium.
- The browser runs measured about 17 ms at the 95th percentile between frame callbacks in the test environment. This is not a real-device benchmark. The preview loads roughly 150 KB of runtime source and assets (about 49 KB when individually gzip-compressed). Yuka graph code is tree-shaken from the checked-in library; reproduce using esbuild 0.25.0 with a temporary entry exporting Graph, Node, Edge and Dijkstra from `yuka.mjs`, with browser ESM, bundle and minify. The unchanged original and MIT license stay in the repository.
- Visual limits: at phone widths the whole city reads as a compact map. Build units and repair drills are real state transitions, but roads do not yet have a dedicated installation animation. This is a playable preview, not authorization to replace the public root.

### Worker-laid infrastructure follow-up

A commissioned road now advances through the actual waypoints traversed by its first loaded builder, rather than appearing fully formed after delivery. Verified a partially installed road was visible in Chromium on desktop and phone layouts. All 27 roads finished with builder attribution under each of the four integration schedules. Roads and project links persist without releasing more construction on a backward scroll. The route layer has stable SVG nodes and adds no downloaded assets.

### iPhone SE-sized WebKit regression and fix

At 375×667 and 375×550, the original preview painted empty SVG station casings in Linux WebKit 26.5: transformed HTML inside SVG foreignObject had dimensions but did not paint or receive hits. Chromium at 375×667 and 800×1100 did not reproduce it. Move only the station controls to real HTML positioned at the same projected landmarks; SVG casings and simulation attribution remain unchanged. After the fix, actual simulated touch taps issued requests to both project paths at both WebKit viewports and both Chromium viewports. No horizontal overflow or page errors. This is engine emulation, not a physical iPhone test.

### One short scroll, visible assembly, same site at both addresses

The pre-fix live homepage (1cb514b) still blocked navigation after a 24 px scroll in 375×667 WebKit. At the same scroll position the preview showed MyPod but did not authorize Living Mind. The revised launch budget releases the first district foundations after a small scroll, and later expansion still requires scrolling. The regular homepage and the preview use identical HTML and the same cache-versioned scripts.

The site starts with N.Engine, the queue of twelve founders and a scroll cue. No visible owner name, project links, roads or districts exist at rest. Each visible installation now consumes a real delivery event, uses the delivering worker's identity to carry the rendered part and do an installation stroke, then installs that part in the permanent scene. The foundation team installs an owner plaque and writes Nived NB letter by letter. Flight queues cannot visually install a later unit before its earlier dependency. Project shells, signage and route activation wait for their own worker tasks. The existing maintenance and supply simulation continues at idle, and scheduled repairs can drive visible worker operations.

Run `node --test tests/nemix-*.test.mjs` for the integrated model. Run a server from the root at port 8772 and `python tests/nemix-assembly-browser.py webkit` or `CHROMIUM_PATH=/path/to/chromium python tests/nemix-assembly-browser.py chromium`. The latter accepts `NEMIX_QA_BASE` for a deployment. The acceptance check observes the first partial name, both real link requests after just one short scroll, backward persistence, further development and maintenance restoration.
