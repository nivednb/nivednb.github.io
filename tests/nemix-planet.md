# Nemix as particle matter

- Creator Dennis Wormgoor's [procedural planet](https://denniswoo1993.artstation.com/projects/1431G2) is a real example of a combined world with terrain, 3D cities and volumetric clouds. Its [publisher listing](https://superhivemarket.com/products/large-scale-procedural-planet-with-3d-cities-and-vegetation) describes a Blender Cycles scene and possible texture baking, not a live particle model for the browser. The buildings in the [GeneSys demo](https://assetstore.unity.com/packages/3d/environments/genesys-procedural-planet-engine-438698) are separate example assets. Neither asset was purchased or imported.
- One geodesic 3D world from polar engine to orbit. Geometry anchors are persistent across the continuous camera move; terrain, weather and all built features are drawn as moving points, not meshes with a particle overlay. The wave displaces XYZ in real time. The existing city simulation supplies the jobs, routes, structures, town inhabitants and project signs. No buildings are present before scroll authorizes construction.
- One finger stirs the field. Page scroll stays native; deliberate two-finger pinch and pan move the view. A reduced-motion setting disables wave animation and camera easing without preventing access. A lower-count Canvas fallback does its own projection of the same XYZ world and works if WebGL is unavailable.
- The previous isometric homepage remains at /nemix-2d-archive/ and /nemix-preview/. No changes to the Living Mind or MyPod destination pages.

## Orbit: light leaves the basin

The two outer relays are unbuilt until their respective scroll frontiers have
been reached. The original simulation's local depots allocate stock and lease
real available residents (one job at a time). A courier lights a great-circle
route as it flies it; the receiving relay only gets its next module on that
courier's arrival and assembly. After commissioning, crews return with service
deliveries as the beacon runs low, even if scroll stays still. Settled relays are batched alongside
the old geometry and use the exact same wave shader or software projection.
There are no decorative ships, new screens or simulation backends.

## Return legs

Once commissioned, the Lookout packs a route survey and the Lantern converts
its separately budgeted spare stock into a repair kit. Neither affects the
basin before the same courier returns to its depot. A received survey temporarily
reduces travel time for new dispatches on either route; a received kit supplies
protective coats consumed by the ordinary wear loop at the Lantern's depot.
The bright return trails carry that specific cargo, and the receiving depot
emits a world-space particle wave on arrival.

## Surveyed frontier

The map contains survey cells, not pre-positioned buildings. Existing depots
and then commissioned colonies choose unoccupied cells using surface slope,
elevation, local material yield, trip distance and separation. Two founding
teams come from the original basin; a new colony can seed two residents.
Resident couriers take real local material to build descendants and maintain
existing colonies. Local fabrication depends on usable charge and the chosen
site. Scrolling authorizes a larger frontier; settlement follows on its own
and can reach fourteen colonies, including land outside the initial view.
Nor does scrolling back revoke a permit.

The interplanetary medium is a separate set of points in the same XYZ scene.
It crosses the viewport, moves in coherent bands, shares the brush interaction,
and is occluded where viewed through the planet. Canvas renders a smaller
sample of the same volume. There is still just one planet.

## The crossing

A short first scroll brings the viewpoint through fixed 3D sheets of particle
mist and settles at the basin; continuing to scroll draws the view out to orbit.
Dust crosses the camera's near plane, and its optical wake peaks during travel.
This never moves the document, and a fast fling, backing up, or a reduced-motion
preference can skip the entrance. The colony state, portal hit targets and
distant particle field keep the same rules as before.

## Depth-speed warp

The shot's camera path is unchanged. Nemix moves actual polar dust through
three overlapping depth bands, with roughly 10× axial speed between the
distant grains and the nearest. The pattern accelerates with zoom and
reverses with pullback, including manual zoom. The trail is a projection of
the grain's earlier 3D position, not a row of identical radial lines. Near
plane and wrap fades retain the sense of an open tunnel. The same field and
velocity constants drive WebGL and Canvas, with reduced-motion suppressing
the transport.

## Asset blueprints and gesture-driven travel

[Kenney Space Kit 1.0](https://opengameart.org/content/space-kit), license
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), supplies
`satelliteDishLarge.obj`, `buildingOpen.obj`, and `stationLarge.obj`.
The original archive license was checked. To rebuild, run
`python scripts/bake-nemix.py space-kit-1.0.zip`. Only the three baked surface
buffers (21,528 bytes total), not the source archive, are fetched by the visitor.
The observatory and workshop landmarks and the remote relay module use those
points. Other existing shapes retain their native blueprints and are also the
fallback for network failure. The simulation owns when any part is installed.
Genesis traces a particle ring from the real cumulative bytes, without a minimum display time.

There is no timed dive. Physical scroll sets the target on a logarithmic
distance path. Pinch works on a logarithmic zoom scale, while a two-finger pan
and twist control orientation. A second finger immediately cancels brush
input; inertia can be interrupted with a new gesture. Colony state persists
across navigation and does not depend on camera distance.

## Variable acceleration and near-field stretch

The motion study used the original chat's Fly inward / Fly outward demo for
pacing and Josh Puckett's Wormhole for the depth cue. Large movements now
build speed for longer; short moves still follow a quicker response, and a
change in direction temporarily uses faster damping. The shape itself is
deformed before projection: nearby sheets stretch along the direction of
travel and expand sideways by a different amount. The same transform is used
for the heads and their previous positions, and affects neither distant
particles nor the built structures. It is not a screen zoom or a trail-only
effect. Both render paths follow the same depth envelope.
