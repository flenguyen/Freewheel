# Ride displays and menus — design

## Experience

Make the most important values readable at a glance while riding. Keep the
road clear and controls reachable, even on a small display. Preserve
OpenRadlr’s artwork, typography, palette, semantic controls and terminology.
Use public race HUD pictures only for comparative layout research.

## Method

Audit before editing. Compare the start, route, device, profile, overlay,
dialog and summary flows with the HUD, including map, profile, banners,
rider list and instrument groups. Rank observed gaps by visibility and
interference with riding. Route scene findings to the renderer branch.
Use the shared menu kit for all menu changes. Keep HUD layout separate.
Prefer tabular digits, stable slots, responsive grouping and motion that
respects reduced motion. Preserve localized formatting and keyboard focus.

Verify with the live server at 390×844, 1180×820, 1440×900 and ultrawide,
including German and bright scenery. Inspect matching before and after
captures. Cover behaviour in plain Node tests with injected dependencies.

## Ranked audit of the baseline

The live server and the built-in shot lists supplied the start, route,
settings, profile and winter chase views. Compared the four ride layouts
with [the published route profile example](https://zwiftinsider.com/update-1-80-0-137546/).
That example puts a contrasting route trace over the world, keeps
effort and pace together, and leaves the rider visible between the
progress display and nearby riders. Keep our four layouts and orange
gauge. Check those same sight lines against both snow and summer sky.

1. **Sight line.** On 1180×820 and 390×844, two achievements together
   create a large yellow pill across the road. A separator can get its
   own line. Give notices a bounded width, readable wrapping and an
   entrance that respects reduced motion. Keep critical instructions first.
2. **Effort and navigation.** At 390 px the cockpit drops its upcoming
   climb and profile, and small Broadcast loses the map and nearby list.
   The dark route trace almost disappears even at 1180 px. Make the
   trace and rider marker distinct, keep a compact progress cue and
   align signed gaps and power columns. Carry speed units and the
   direction of the grade through each layout.
3. **Inactive states.** Race shows three empty cells and a full-width
   empty rail outside a race. Training shows skip, stop and an empty chart
   outside a workout. Reclaim that space without removing active controls.
4. **Choosing a ride.** At 1440×900 the busy start screen cuts a row
   of pairing choices at the fixed action area. The selected route’s
   description falls directly on pale sky. Phone tabs clip the event
   count and the heading competes with seasonal and suggested rides.
   Prioritize the selected route, group facts and improve scroll cues.
5. **Shared controls and summaries.** Device diagnostics and profile
   hints fade into dark panels. Input heights on the rider card differ
   from the kit. Align text, numeric columns, focus, press and selected
   states across sheets, profile, finish and device settings. Verify the
   dialog footer separately from the scrollable content.
6. **Scene handoff.** On winter Rolling Hills, pale verges blend into
   the road, short repeating bands run across it and the rear wheel
   appears above a detached blur. Summer also shows the weak contact.
   Handle those in the renderer. Preserve original art and fonts.

The screenshots and external references stay outside the source tree.

## Review findings

The first pass still cut a row of pairing choices at 1440×900. Moving
the optional buddy below the devices puts all four modes and the first
connection action in reach. Changing a live count or the selected route
now keeps the same buttons mounted. The route title and statistics sit
together over a dark panel so they remain readable over sea or snow.

A real timed race and a workout with simulated power exposed other
constraints. Keep the race timeline and group rows in an active race,
and keep the complete workout chart and controls during intervals.
Select the closest riders before ordering the short Broadcast list by
road position. Keep the local rider on a tied start. German at 390×844
exposed cropped workout controls, and 667×375 showed a collision with
the lane buttons. Check both orientations and the 1440 px breakpoint
where Broadcast moves up beside the ride controls.

The review used the Rust server and local browser captures. The menu
list was also replayed in the map view for rapid comparison at 1440×900,
1180×820 and 390×844, with selected 2560×1080 views. Test people,
workout history and power are simulated. Pairing here covers the visible
choices and settings. Connecting a trainer, real touch targets and glare
on a mounted screen still need a device check.
