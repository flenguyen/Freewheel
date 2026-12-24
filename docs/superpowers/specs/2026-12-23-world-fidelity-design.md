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

## Gap analysis

The [Codrops gallery](https://tympanus.net/codrops/discover/ruhrside/)
shows a sustained contact shadow under the car, uninterrupted pavement
texture through the viaduct and warm, successively lighter distances by
the promenade. The [play page](https://ruhrside.com/play/) responded.
Pictures establish the visual targets. Bundle techniques in the brief
remain hypotheses about another product.

| Cue or technique | What the local renderer does | Priority and decision |
| --- | --- | --- |
| Sun and contact | A single directional shadow map follows the focus. High uses a 4096 map with 35 cm normal offset. The rider blob mostly serves the fallback path. | First, stabilize the projection in the light’s axes and pin wheels to the road. Another cascade would draw casters again. |
| Road | Standard material, shared lighting hooks, visibly stepped strip colours and a repeating asphalt map shared with shoulders. Rain changes the whole surface together. | Second, continuous variation in world metres and more legible edges. Limit wet highlights to plausible patches. Keep markings separate. |
| Ground | Land-use grids, triplanar grain and grass shading already supply near detail. | Reuse samples and shade the transition to the verge. Preserve the worker and far ground. |
| Atmosphere | Directional sky, procedural clouds, cloud shadows and height fog. Distance can merge into a flat band. | Third, grade haze and light toward the sun without a new full-screen pass. |
| Vegetation | Batched near cards and live-lit impostors with a dithered transition. Far cards lack reconstructed depth and stay beyond the shadow box. | Fourth, vary near canopy and verge tone. Leave the atlas and caster count alone. |
| Water and weather | Sea waves, depth, Fresnel and foam, moving rivers, ice, winter banks, rain and wet roads. | Fifth, refine existing edges and wetness. Avoid per-frame reflection probes. |
| Frame delivery | Existing local worker, staged warm-up, far panorama option, MSAA, bloom, AO, depth of field, rays, adaptive target and final stretch. | Retain the governor and current resolve. Temporal reconstruction needs history rejection on moving riders and view changes. No new binaries or streams. |

Baseline on Apple M4 Metal, headed Chromium at 1512×900 and scale 2,
30 Hz, Rolling Hills, Levels separately at High and Ultra with
`?route=rolling-hills&dynres`. Median GPU times were 14.4 and 24.4 ms.
Both runs had 33.4 ms p95 with no stutter. The display cap limits what
this says about 60 Hz. Compare GPU time and the actual rendered area too.
