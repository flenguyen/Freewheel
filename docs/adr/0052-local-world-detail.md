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

## Implementation and fallback

High and Ultra set `worldDetail`. The `worlddetail` effect switch turns
the group off for a direct comparison. Low and Medium keep their previous
shaders and draw counts. Crossing the boundary stages the sky, sea,
terrain, roads and rivers with the other warm layers. The active layer
carries its own variant flag, so switching back while the next level is
still being built can discard a redundant replacement.

- Snap the focus in the two axes of the sun's camera. Check depth bias
  in metres, because an offset of 0.00012 across 3,990 m detached the
  rider by nearly half a metre. The revised map has a 6.4 cm depth
  offset and a 6 cm normal offset. A single instanced draw adds feathered
  marks at the wheels within 36 m, following slope without leaning.
- Use the existing grain texture in world metres. A rotated middle
  scale bends the finer sample to break up repeating patterns. Retain
  the standard lighting, shadows, road markings and fog. A wet film
  reflects a part of the horizon at a grazing angle where water pools.
  It cannot reflect nearby trees or vehicles. The Lambert lighting
  trial keeps the grain and omits this standard-material reflection.
- Reuse cloud density and ripple samples. Direct cloud lighting fades
  with overcast and disappears at night. Rain roughens the sea and
  breaks up glints. Frozen rivers keep their opaque ice.
- Give each real-time tree one shade derived from its position. Reuse
  that colour for the near parts, far hull and atlas quad. Cinematic
  gathers a different set of trees each frame and retains its own
  species materials.

Keep the existing antialiasing and scaling until a separate experiment
can show how temporal history behaves at spokes, moving riders, tree
silhouettes and camera cuts. Shadow cascades, depth impostors and
reflection probes also need their own cost and transition measurements.
