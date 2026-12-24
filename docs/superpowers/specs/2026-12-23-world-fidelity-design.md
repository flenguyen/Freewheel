# Local world rendering — design

## Experience

Improve the depth and material cues a rider sees from the chase camera.
Compare public Ruhrside pictures and, where accessible, its playable build.
Treat reported implementation details as hypotheses. Keep OpenRadlr’s
local assets, Three.js WebGL renderer and ES module delivery.

## Constraints

Protect the existing lower tiers, resolution governor, worker, far scenery,
instancing, shader warm-up and resource disposal. Gate optional work at
construction or compile time so disabled effects add no render passes or
fragment work. Prefer reusing existing lighting, shadow and fog inputs
over a divergent pipeline. Keep the cheaper path available for comparison.

Rank light and contact shadows first, then road and terrain detail, aerial
perspective, vegetation, and finally water and weather. Include rider, bike
and verge findings from the UI audit. Record the comparison and decisions
in this spec and an ADR. Check shader compilation, representative fixed
views and quality switches. Only real GPU bench runs establish frame cost.
