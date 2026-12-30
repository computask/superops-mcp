import { getClient, isGraphQLRateLimit, runWithCredentials, SuperOpsError } from "./client.js";
import { runtimeFlagsFromEnv } from "./audit.js";
import { triageLeaseCapability } from "./triage-run-lease.js";
import { runWithExecutionConfig, runWithExecutionContext } from "./execution.js";
import { canonicalizeNoteText } from "./utils/note-canonicalization.js";
import { buildTicketConditions, buildTicketSort, CREATED_TIME_REPORT_PAGE_SIZE } from "./domains/ticket-reporting.js";
import type { Env } from "./worker.js";

// This is only used by the private named Worker entrypoint. The server fixes
// the condition and projection. No arbitrary query, text or credential crosses
// the binding. This read neither mints an Agent lease nor freezes candidates.
const queueQuery = `query getTicketList($input: ListInfoInput!) {
  getTicketList(input: $input) {
    tickets { ticketId displayId createdTime updatedTime source status technician firstResponseTime }
    listInfo { page pageSize totalCount hasMore }
  }
}`;
const markerQuery = `query getTicketNoteList($input: TicketIdentifierInput!) {
  getTicketNoteList(input: $input) { privacyType content }
}`;
const headers = { "Cache-Control": "no-store" };
const unavailable = () => Response.json({ status: "unavailable" }, { status: 503, headers });
const id = (v: unknown): v is string => typeof v === "string" && /^[1-9]\d{0,23}$/.test(v);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

function milliseconds(v: unknown): number {
  if (typeof v !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,9})?)?Z?$/.test(v)) return NaN;
  // SuperOps also serializes exact minutes as HH:mm. Expand just that
  // form before the UTC calendar round trip, including for revision checks.
  const utc = v.endsWith("Z") ? v.slice(0, -1) : v;
  const stamp = utc.length === 16 ? utc + ":00" : utc;
  const n = Date.parse(stamp + "Z");
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 19) === stamp.slice(0, 19) ? n : NaN;
}

export function queueRows(value: unknown, guardedRecovery = false) {
  if (!record(value) || !record(value.listInfo) || !Array.isArray(value.tickets)) return;
  const { page, pageSize, totalCount, hasMore } = value.listInfo;
  if (page !== 1 || pageSize !== CREATED_TIME_REPORT_PAGE_SIZE || hasMore !== false ||
      totalCount !== value.tickets.length || value.tickets.length > pageSize) return;
  const ids = new Set<string>(), numbers = new Set<string>();
  const rows: { id: string; number: string; created: number; updated: number | null; untouched?: true }[] = [];
  for (const ticket of value.tickets) {
    if (!record(ticket) || ticket.status !== "New Calls" || typeof ticket.source !== "string" ||
        !/^[A-Z][A-Z0-9_]*$/.test(ticket.source)) return;
    const number = Number.isSafeInteger(ticket.displayId) ? String(ticket.displayId) : ticket.displayId;
    if (!id(ticket.ticketId) || !id(number) || ids.has(ticket.ticketId) || numbers.has(number)) return;
    ids.add(ticket.ticketId);
    numbers.add(number);
    if (ticket.source !== "EMAIL") continue;
    const created = milliseconds(ticket.createdTime);
    if (!Number.isFinite(created)) return;
    const updated = milliseconds(ticket.updatedTime);
    // Absent fields, reassignment, a response or any changed revision rule out
    // catch-up. Do not send technician identities or the response timestamp.
    const untouched = guardedRecovery && created === updated &&
      ticket.technician === null && ticket.firstResponseTime === null;
    rows.push({ id: ticket.ticketId, number, created, updated: Number.isFinite(updated) ? updated : null,
      ...(untouched ? { untouched: true as const } : {}) });
  }
  return rows;
}

export function queueMarker(value: unknown) {
  if (!Array.isArray(value)) return "unknown";
  let uncertain = false;
  for (const row of value) {
    if (record(row) && row.privacyType === "PUBLIC") continue;
    if (!record(row) || row.privacyType !== "PRIVATE" || typeof row.content !== "string") {
      uncertain = true;
      continue;
    }
    const text = canonicalizeNoteText(row.content)?.trim();
    if (text && /^TRIAGE SUMMARY(?:\s|$)/i.test(text)) return "present";
  }
  return uncertain ? "unknown" : "absent";
}

export async function readTriageQueue(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.origin !== "https://triage.internal" || url.search || request.method !== "GET" ||
      (url.pathname !== "/queue" && !/^\/marker\/[1-9]\d{0,23}$/.test(url.pathname))) {
    return new Response(null, { status: 404, headers });
  }
  if (env.AUTH_MODE !== "env" || !env.DISPATCHER_TOKEN || !env.SUPEROPS_SUBDOMAIN ||
      !runtimeFlagsFromEnv(env).mcpEnabled) return unavailable();
  const credentials = {
    apiToken: env.DISPATCHER_TOKEN, dispatcher: env, subdomain: env.SUPEROPS_SUBDOMAIN,
    region: env.SUPEROPS_REGION === "eu" ? "eu" as const : "us" as const,
  };
  try {
    return await runWithCredentials(credentials, () => runWithExecutionConfig({
      ...env, SUPEROPS_EXECUTION_MAX_READ_RETRY_ATTEMPTS: "1",
      SUPEROPS_EXECUTION_REQUEST_TIMEOUT_MS: "4500",
    }, () => runWithExecutionContext("triage_queue_check", async () => {
      const client = getClient();
      if (url.pathname === "/queue") {
        const result = await client.query<{getTicketList: unknown}>(queueQuery, { input: {
          page: 1, pageSize: CREATED_TIME_REPORT_PAGE_SIZE, sort: buildTicketSort(),
          condition: buildTicketConditions({ status: ["New Calls"] }),
        } });
        const guards = triageLeaseCapability(env);
        const rows = queueRows(result.getTicketList, guards.enforced && guards.startGuardEnforced);
        if (!rows) return unavailable();
        return Response.json({ status: "complete", rows }, { headers });
      }
      const ticketId = url.pathname.slice("/marker/".length);
      const result = await client.query<{getTicketNoteList: unknown}>(markerQuery, { input: { ticketId } });
      const marker = queueMarker(result.getTicketNoteList);
      if (marker === "unknown") return unavailable();
      const noNotes = Array.isArray(result.getTicketNoteList) && result.getTicketNoteList.length === 0;
      return Response.json({ status: "complete", marker, ...(noNotes ? { noNotes: true } : {}) }, { headers });
    })));
  } catch (error) {
    if (record(error) && (error.rateLimited === true || error.httpStatus === 429 || error.status === 429 ||
        (error instanceof SuperOpsError && isGraphQLRateLimit(error)))) {
      const requested = Number(error.retryAfter);
      const seconds = Number.isFinite(requested) && requested > 0 ? Math.min(86400, Math.ceil(requested)) : 60;
      return Response.json({ status: "rate_limited" }, { status: 429, headers: { ...headers, "Retry-After": String(seconds) } });
    }
    return unavailable();
  }
}
