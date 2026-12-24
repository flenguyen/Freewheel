# 0052 — Add road-level detail within the existing quality levels

## Context

The chase camera makes a gap under a tyre, a repeated road texture and
flat lighting at the verge particularly conspicuous. Rendering another
shadow cascade or maintaining a history buffer would charge the entire
scene for improvements in a small area. On the M4 the existing Ultra
preset already exceeds a 16.7 ms GPU budget at the measured size.

## Decision

Keep the single sun map. Use the direction of light to stabilize its
projection and place contact shading at the riders’ wheels. Put surface
detail in the existing material hook chain. Keep the shared coordinate
system in metres across road joins and chunks. Use existing environment
inputs and textures in preference to extra passes or external resources.

Gate new work on High and Ultra at layer construction. A quality change
that crosses that boundary must warm the matching materials and retire
their predecessors. Leave Low and Medium shader work, the resolution
governor, impostor bake and panorama paths in place.

## Consequences

Live quality changes, including preloading from the menu, need tests in
both directions. Program variants need distinct cache keys and tracked
disposal. A local benchmark can reject a costly change on this Mac.
It cannot establish the phone or tablet budget. Repeat the documented
Levels runs on those devices before enabling expensive effects more widely.
