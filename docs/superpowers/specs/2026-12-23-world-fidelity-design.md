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

## Review protocol

Repeat each comparison with the tab in front, other captures paused and
the device cool. From main and the detailed branch, open
`/bench.html?route=rolling-hills&dynres`. Run Levels three times. Set
both selectors to the same level each time, first Medium, then High,
then Ultra if supported. A single Medium-to-Ultra sweep can stop early
on a 30 Hz display. Save the report and JSON from each run. Compare
drawn size as well as p95 frame time, stutters, CPU, GPU and ready time.
On the combined checkout repeat High with
`/bench.html?route=mont-royal&dynres`. This route uses a separate world.

To isolate the added detail from other changes, open
`/bench.html?route=rolling-hills&only=worlddetail` on the branch and
run Effects at High. That compares the normal level, the same level
without the new effects, then the reduced-pixel reference. If a specific
layer looks expensive, run Scenery at High on the same route. Compare
with the governor off for Effects and Scenery, and leave it on for
the Levels checks above.

For image review, use the same rider, lens, route distance, time and
weather. Review the downhill at 1,560 m and the woods at 6,200 m on
Rolling Hills. Look for shadows detached from wheels, self-shadowing
on the road, visible grid lines and abrupt transitions between trees
and their pictures. Repeat in rain, at sunset and on winter verges.
Cross Medium and High in both directions and look for a blank scene or
stale lighting. Review the shoreline on Cape Loop and the rivers in
the valley separately.

## Local results

Apple M4, headed Chromium 159 with ANGLE Metal, 10 cores and 16 GB,
1512×900 CSS pixels at 2×. The display reported 30 Hz. The same
`rolling-hills` Levels run at 1.2, 3.9 and 6.2 km with dynamic
resolution enabled ran on main immediately before each feature run.
Other captures were paused. Columns use main → branch. Times are ms.

| Level | Drawn pixels, both | Median GPU | Median CPU | Frame p95 | Draw calls | Frames >50 ms |
| --- | --- | --- | --- | --- | --- | --- |
| Medium | 1058×630 | 11.4 → 10.6 | 3.3 → 3.4 | 35.4 → 35.3 | 328 → 328 | 0 → 0 |
| High | 1459×869 | 13.9 → 13.9 | 3.4 → 3.6 | 35.2 → 35.2 | 396 → 397 | 0 → 0 |
| Ultra | 1684×1002 | 23.7 → 23.8 | 3.8 → 4.1 | 35.3 → 35.3 | 487 → 488 | 0 → 0 |

The single extra draw batches all visible tyre contacts. Medium keeps
the same shader paths. Treat small timing differences as run-to-run
variation. All six medians were 33.3 ms per frame. These runs do not
establish 60 fps. Ultra alone exceeded 16.7 ms of GPU time in both
builds. Measure phone and tablet performance on those devices.

A separate fixed-position check used the same headed browser and
viewport. It held the rider at 1,560 m on Rolling Hills, High in daylight,
through the bench's own scene builder and GPU timer. After warm-up and
90 settling frames, 300 frames per version gave the same 35.3 ms p90,
a 0.65 resolution scale and zero stutters. Median GPU time was 12.96 ms
on main and 12.99 ms with the changes.

Live captures with shader checking enabled also covered the Lambert
trial, ice, rain, dusk, night, coastline, river, and the High → Medium →
Low → High → Ultra transition. Intermittent Chromium program-handle
warnings were seen on the original and changed branches. An instrumented
High ride observed 251 successful link checks and no context loss.
No shader compile errors were seen. The cause of the transient warnings
remains unconfirmed.
