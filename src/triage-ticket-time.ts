/** Canonical SuperOps timestamps used by both private queue and query observations. */
export function triageTicketTime(v: unknown): number {
  if (typeof v !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,9})?)?Z?$/.test(v)) return NaN;
  // SuperOps also serializes exact minutes as HH:mm. Expand just that
  // form before the UTC calendar round trip, including for revision checks.
  const utc = v.endsWith("Z") ? v.slice(0, -1) : v;
  const stamp = utc.length === 16 ? utc + ":00" : utc;
  const n = Date.parse(stamp + "Z");
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 19) === stamp.slice(0, 19) ? n : NaN;
}
