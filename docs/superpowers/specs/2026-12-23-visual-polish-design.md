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
