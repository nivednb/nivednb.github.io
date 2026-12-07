# Nemix | single-planet continuation, phase A/B

## Recoverable baseline

- Deployed root: `https://nivednb.github.io/?world=stretch8`.
- Verified live HTML against commit `7a6c1629d66d8341e073685e16c3f27c345f4dc2`.
- The same commit is pinned at `nemix-baseline-2026-12-07`.
- The root and `nemix-planet/` remain untouched. `/nemix-silk/` is an isolated
  public preview which shares those exact simulation, navigation, asset
  loading, stylesheet and warp modules. Only its entry, renderer and material
  interaction change. There is one planet; this is not a second demo scene.

## What was carried forward

- In Matter Lab V0.3, the brush changes XYZ velocity and material settles with
  damping and a spring. The baseline planetary release instead performed a
  transient post-projection displacement driven by the latest cursor sample.
  The preview transfers the Lab's momentum/recovery principle back into the
  actual world without integrating velocity on thousands of individual grains.
- The [Igloo case study by Abeto](https://www.awwwards.com/igloo-inc-case-study.html)
  supports retaining independent structure targets while applying regional
  motion. Nemix does not reproduce Igloo's simulation or particle count.
  [Curl-noise for procedural fluid flow](https://doi.org/10.1145/1276377.1276435)
  illustrates why compact spatially varying wind is useful; this preview
  uses analytic waves and small damped interaction regions, not a CFD solver.
  The existing swarm/visible deliveries (informed by
  [Swarm](https://califa.github.io/swarm-site/)) remain the source of construction.

## Phase B mechanism

Pointer rays deposit energy on actual depths: the near atmosphere/approach,
and on the surrounding filament or shell. A fixed-size set of eight damped
regions retain offset and velocity, merge nearby impulses and send out weaker
rings. The film and the built shapes use the same world-space transform
before projection, with less deformation for architectural surfaces and
agents. Navigation interrupts new brush input, not already-moving material.
Canvas uses the same displacement function and causal state as WebGL.

Desktop equivalents in the preview: mouse movement brushes, clicks select,
plain wheel browses, Alt+wheel zooms, Alt+drag orbits, Alt+Shift+drag rotates
perspective, and double-click resets. Touch behavior and the port links are
inherited and regression-tested.

## What remains

Validate how the same spatial field feels on physical iPhone SE, Tab S9 FE and
GTX 1050-class machines; viewport emulation is not a GPU benchmark. Keep the
preview isolated until comparison and device checks support promotion.
Further deep exploration should improve selectable viewpoints at actual
buildings while preserving the player's orientation and the living simulation.
