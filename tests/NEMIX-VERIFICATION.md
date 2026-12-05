# Nemix viewport checkpoint
Base: 790fa1da5be7aba9df5d8f3db4dff6756a0ca17d. Verified with the real preview modules and Chromium 131 served locally. The live root and live /nemix-preview/ HTML separately matched main (3258265) byte for byte; the development branch was not deployed.

At 1280×800 and 390×844, the original fixed 3500-unit canvas showed no building polygons at the bottom, despite the simulation creating 14 facilities during the run. The same browser sequence (idle, 40 px wheel, bottom, back to top) on the repair showed:
- Idle: only N.Engine and 12 agents at both sizes; no automatic expansion.
- First 40 px: construction visible and five facilities allocated (one may be ahead of the visible frontier).
- Bottom: architecture in the viewport at both sizes. Upper parts can scroll normally out of view. Returning to the top retains construction. No page errors or horizontal overflow in these runs.
- The taller mobile whitespace and small architecture labels remain a composition/readability issue, not a fully blank viewport.
- Unit regression: `node --test tests/nemix-viewport.test.mjs`.

An independent 8,000-tick simulation with 27 incremental unlocks allocated all 28 facilities (27 operational; 19 workers and 360 repairs). The Living Mind exhibit was absent from that run, while the MyPod exhibit was constructed in state but was not rendered as usable navigation. Facility count alone is not an acceptance criterion. Next: trace why the adaptive planner selects storage over the missing research prerequisites in the Living Mind territory, then verify both built entrances as usable links. Do not deploy the preview as the root on this evidence.
