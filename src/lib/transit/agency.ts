/** Identify BKK consistently from either route IDs or agency metadata. */
export function isBkkRoute(route: {
  id?: string | null;
  gtfsId?: string | null;
  agency?: { id?: string | null; gtfsId?: string | null; name?: string | null } | null;
} | null | undefined): boolean {
  if (!route) return false;
  const agency = `${route.agency?.name ?? ''} ${route.agency?.id ?? ''} ${route.agency?.gtfsId ?? ''}`;
  return (
    /(^|[^a-z])bkk([^a-z]|$)|budapesti k[oö]zleked[eé]si k[oö]zpont/i.test(agency) ||
    /^BKK[:_]/i.test(route.gtfsId ?? route.id ?? '')
  );
}

/** Identify BKK and BudapestGO-supported regional bus/coach (Volanbusz) routes. */
export function isBudapestGoSupportedRoute(route: {
  id?: string | null;
  gtfsId?: string | null;
  mode?: string | null;
  agency?: { id?: string | null; gtfsId?: string | null; name?: string | null } | null;
} | null | undefined): boolean {
  if (!route) return false;
  if (isBkkRoute(route)) return true;
  const agency = `${route.agency?.name ?? ''} ${route.agency?.id ?? ''} ${route.agency?.gtfsId ?? ''}`;
  if (
    route.mode === 'BUS' ||
    route.mode === 'COACH' ||
    route.mode === 'RAIL_REPLACEMENT_BUS'
  ) {
    return true;
  }
  return (
    /vol[aá]n|m[aá]v\s*szem[eé]lysz[aá]ll/i.test(agency) ||
    /^(VOLAN|EMMA)[:_]/i.test(route.gtfsId ?? route.id ?? '')
  );
}
