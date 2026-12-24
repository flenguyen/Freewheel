# Mont-Royal scenery implementation

[Design](../specs/2026-12-24-mont-royal-scenery.md)

- [x] Audit the GP road, references and generic island planner.
- [x] Test and pass a route-local scenery field through the server.
- [x] Reconstruct the mountain relief and canopy from open data.
- [x] Place city blocks and landmarks from their mapped locations.
- [x] Build the road, streetlights, guardrails and belvédère.
- [x] Connect the route planner, check other worlds and verify source attribution.
- [x] Inspect matched ride views, test on Metal, run make check on the feature and combined branches and update the draft.

## Review on 24 December

Rebuilt streets, buildings, canopy and route offline and compared them byte
for byte. All previous lap fields match when the new scenery is removed.
Checked 17 matched pairs, a summer simulator ride and the winter cutting.
The [fork draft](https://github.com/flenguyen/Freewheel/pull/1) has the
comparisons. Both builds passed `make check`. The route branch at `b45a06a`
passed 6,248 tests and the combined build at `872644a` passed 6,279.

Chromium on Apple M4 Metal, High, dynamic resolution, 1459 × 869 drawn,
30 Hz. The standard three stretches took 14.5 ms median GPU time against
14.4 ms on `5697eea`. At `/bench.html?route=mont-royal&dynres&at=1056,1190`
the mapped crowd took 20.5 ms against 15.6 ms on the earlier ride.
Both final runs had 33.4 ms p95 and zero frames over 50 ms. The crowd
exceeds a 60 fps GPU budget on this setup. Check a 60 Hz display, mobile
devices and the grade feel on a physical trainer.
