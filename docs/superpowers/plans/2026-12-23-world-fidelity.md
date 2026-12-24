# Local world rendering implementation plan

[Design](../specs/2026-12-23-world-fidelity-design.md)

- [ ] Read ADRs 0034, 0035, 0036 and 0039 plus docs/performance-bench.md. Inspect renderer ownership and quality levels.
- [ ] Review public reference imagery and build availability, baseline shots and bench hardware. Add a gap analysis and ADR.
- [ ] Write failing tests for tier selection and light/shadow changes. Implement and inspect same-camera captures.
- [ ] Test and implement road, ground and rider details, then atmosphere and vegetation. Check lower tiers and warmed variants.
- [ ] Evaluate water and weather against the budget. Check browser compilation, disposal and representative scenes. Record deferrals.
- [ ] Run make check, inspect before and after views, record device bench protocol, review main...HEAD and publish the fork draft.
