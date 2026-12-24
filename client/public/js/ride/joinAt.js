/** Select the linked course once, leaving the rider free to change cards before joining. */
export function joinRouteId(search, savedId, invite = null) {
  return invite?.routeId ?? (new URLSearchParams(search).get("route")?.trim() || savedId);
}

/**
 * Where to join the route, from `?at=<metres>`: a distance along the road, so a
 * screenshot can be taken at a chosen spot without riding there first. Returns
 * `null` when the address does not ask for one, or asks for something unusable.
 */
export function joinAtMetres(search, routeId) {
  const params = new URLSearchParams(search);
  const target = params.get("route")?.trim();
  // A missing course or a manual change must not apply this distance to another ride.
  if (target && target !== routeId) return null;
  const param = params.get("at");
  if (param === null || param.trim() === "") return null;
  const metres = Number(param);
  return Number.isFinite(metres) && metres >= 0 ? metres : null;
}
