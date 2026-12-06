# Matter Lab V0.3

Continuation of the separate Nemix Matter Lab V0.2 experiment. The homepage, Living Mind, and MyPod do not load this experiment.

- The field, spring motion, and brush remain in shared XYZ state. Both renderers use the same camera and formation targets.
- WebGL is preferred. If initialization, linking, or the context fails, a new canvas draws a smaller particle count in software using the same perspective projection. The visible status names the renderer. `?renderer=canvas` makes the fallback reproducible.
- One finger brushes. Pinching zooms; moving two fingers together orbits. A motion pause and the system reduced-motion preference avoid autonomous movement at rest.
- `node --test tests/nemix-matter.test.mjs` verifies actual brush displacement and 3D formation math. With a local HTTP server and Playwright installed, run `node tests/nemix-matter.browser.cjs chromium` or `... webkit` to validate regular rendering, denied WebGL, the formation/release loop, and simulated two-pointer orbit.
- This is not yet a replacement for the live homepage. It does not have terrain or the city's construction, repair, and salvage systems. The integration question is whether the same material can become an existing Nemix landmark without breaking scroll navigation or reducing the foreground web experience to a graphics requirement.
