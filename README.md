# SuperOps.ai MCP Server

MCP server for Claude that provides tools to interact with the SuperOps.ai PSA/RMM platform using their GraphQL API.

## One-Click Deployment

[![Deploy to DO](https://www.deploytodo.com/do-btn-blue.svg)](https://cloud.digitalocean.com/apps/new?repo=https://github.com/wyre-technology/superops-mcp/tree/main)

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/wyre-technology/superops-mcp)

> **Operator note — GitHub Packages authentication.** This package is published
> to the `@wyre-technology` scope on **GitHub Packages**, which requires an
> authentication token on every install (GitHub Packages has no anonymous reads,
> even for public packages). Create a GitHub **Personal Access Token** with the
> `read:packages` scope and supply it to the cloud builder:
>
> - **Cloudflare Workers** — set a build variable named `NODE_AUTH_TOKEN` to your PAT.
> - **DigitalOcean App Platform** — set a **build-time** secret named `GITHUB_TOKEN` to your PAT.
>
> For local installs, run `export NODE_AUTH_TOKEN=$(gh auth token)` before `npm install`.

## Features

- **Decision Tree Architecture**: Navigate to domains (clients, tickets, assets, technicians) to see relevant tools
- **Lazy Loading**: Domain modules load on-demand for faster startup
- **Full CRUD Operations**: List, get, create, and update entities
- **GraphQL Support**: Use custom queries for advanced operations

## Installation

```bash
# The @wyre-technology scope lives on GitHub Packages and needs a token to install:
export NODE_AUTH_TOKEN=$(gh auth token)
npm install @wyre-technology/superops-mcp
```

## Configuration

Set the following environment variables:

```bash
export SUPEROPS_SUBDOMAIN="yourcompany"
export SUPEROPS_REGION="us"  # or "eu" for EU region
```

Configure `DISPATCHER_TOKEN`, `CF_ACCESS_CLIENT_ID`, and
`CF_ACCESS_CLIENT_SECRET` through runtime environment secrets/Worker secrets.
The producer token must be registered for source **superops-mcp**. The MCP sends
`POST https://superops-api-dispatcher.taskgroup.co.uk/graphql`; it has no direct
SuperOps transport or fallback. Upstream API credentials belong to the dispatcher.
`SUPEROPS_SUBDOMAIN` is retained only as the existing operation-owner identity;
keep its value in environment configuration, not source, and do not change it
during migration or existing owner-scoped operations will become inaccessible.
The Access pair is required for the currently protected dispatcher hostname.
No credentials were created or changed as part of this local migration.

### Dispatcher transport and recovery

Requests carry producer bearer authentication, `X-Source: superops-mcp`,
`Idempotency-Key`, and `Prefer: respond-async`. Both POST and polling GETs carry
the Access headers. Redirects and returned external status URLs are never followed.
202 and timeout receipts are polled at `/v1/requests/{requestId}` within the
existing execution/time budgets. Polls are Worker subrequests, not new upstream
SuperOps calls. Retry-After is never shortened to fit an invocation.

Durable triage derives mutation keys from the persisted operation/item and exact
payload hash. Accepted receipts are checkpointed in the existing owner-scoped
ledger; fresh continuation polls that receipt before the mutation adapter runs.
Pending work stays pending; failed/cancelled/uncertain receipts require reconciliation,
not blind resubmission. For durable triage, an `uncertain` receipt now enters the
existing bounded read-back routine instead of immediately terminalising the item.
Four successful delayed reads and a fresh pre-write check can authorise **one**
state-setting recovery for proven unapplied/missing fields. That checkpointed
recovery has its own deterministic idempotency key; pending receipts still use
only polling. Concurrent changes stop recovery, an already-applied target is not
repeated, and an ambiguous private-note creation is never replayed. Other eligible
tickets continue while the affected item waits. Existing retry ceilings remain.
An approved client assignment is still sent for a ticket with no client; a proven
existing client is preserved and omitted from redundant classification writes.
Other synchronous write tools do not gain a durable ledger: retain their returned
receipt/key on failure and reconcile rather than repeat with a new key.

Legacy gateway tenant headers cannot select or authorize the dispatcher's account.
Gateway mode fails closed when a dispatcher producer is configured, pending a
separately designed tenant-to-producer mapping. Use the authenticated env-mode
deployment or local stdio. Missing dispatcher secrets never enable direct calls.

## Usage with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "superops": {
      "command": "npx",
      "args": ["@wyre-technology/superops-mcp"],
      "env": {
        "SUPEROPS_SUBDOMAIN": "yourcompany",
        "SUPEROPS_REGION": "us"
      }
    }
  }
}
```

Provide dispatcher/Access credentials through your MCP client's secure secret/env
mechanism rather than committing it to this file.

## Cloudflare Worker Deployment Notes

### Direct ChatGPT sign-in: registration lifetime and recovery

ChatGPT reuses its dynamically registered OAuth client ID across reconnects.
Client registration metadata therefore has no automatic expiry. Access tokens
last one hour. A successful refresh resets the 90-day inactivity period for
the allowlisted user selected by `CHATGPT_EXTENDED_GRANT_EMAIL` on the single
`superops.read` scope. An existing valid grant switches on its next successful
refresh. Other users keep a fixed 30-day grant. A refresh never revives an
expired grant. Cloudflare Access, the staff allowlist, registered callbacks
and S256 PKCE still apply.
Existing KV registrations retain their old TTL until separately migrated: changing
the code does not resurrect a missing registration or remove existing KV expiry.

`oauth.authorize_rejected` records only a fixed reason and diagnostic ID, never
the authorization URL, identity, state, tokens, or provider error text.
`client_registration_missing` means the connection must obtain a fresh registration
or an administrator must restore its independently verified original registration.
Do not auto-register a supplied client ID, infer a missing client's authentication
method, or broaden its redirect allowlist. Verify the original client metadata or
the connector's current configuration before any repair. Keep private backups of
changed existing records outside Git. Never remove user grants as routine cleanup.

### Runtime configuration

- Worker name: `superops-mcp`
- MCP endpoint: `https://<your-mcp-host>/mcp`
- Health endpoint: `https://<your-mcp-host>/health`
- Required non-secret vars: `AUTH_MODE=env`, `SUPEROPS_REGION=us`, `LOG_LEVEL=warn`; provide the existing `SUPEROPS_SUBDOMAIN` identity through environment secrets.
- Production gate values: `MCP_ENABLED=true`, `ENABLE_WRITE_TOOLS=true`, `ENABLE_CUSTOM_MUTATION=false`, `CHATGPT_DIRECT_ALLOW_MUTATING_TOOLS=true`, `CHATGPT_DIRECT_ALLOW_SCRIPT_EXECUTION=false`. The two write gates expose standard ticket and alert mutation tools to the authenticated, allowlisted ChatGPT direct-MCP users. Arbitrary custom GraphQL mutations and script execution remain disabled.
- `wrangler.json` is the source of truth for non-secret Worker variables. Git-connected production builds synchronize those variables (`keep_vars=false`); add any intentional non-secret runtime variable there before deployment. Cloudflare secrets remain managed separately and are not stored in Git.
- Execution controls additionally include per-request timeout, CPU guard, continuation/retry/delay/scheduling ceilings, retention, and maximum operation lifetime. The exact committed values are in `wrangler.json` and are described in the continuation runbook.
- Required secrets: `DISPATCHER_TOKEN`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`, the existing `SUPEROPS_SUBDOMAIN` identity, plus existing OAuth/session secrets. SUPEROPS_PRIVATE_NOTE_ENCRYPTION_KEY remains required for approved private-note recovery and must stay distinct from SUPEROPS_INTERNAL_CONTINUATION_TOKEN.
- Never commit: API token values, OAuth access/refresh tokens, bearer tokens, Cloudflare service token values, client secrets, private keys, or full request headers
- Durable operation status uses `SUPEROPS_OPERATION_LEDGER`. Long rate-limit waits use the `SUPEROPS_CONTINUATION_WORKFLOW` binding; immediate delivery and Workflow wake delivery use the internal service binding/token. Both continuation flags default false. Durable Object alarms are cleanup-only: they enforce maximum operation lifetime and retention without performing SuperOps mutations. Do not reuse `OAUTH_KV` for operation state.

Safe local validation:

```bash
npm test
npm run build
```

Safe deployed smoke tools:

- `superops_status`
- `superops_test_connection`
- `superops_clients_list`
- `superops_tickets_list`
- `superops_alerts_list`
- `superops_assets_list`
- `superops_scripts_list`
- `superops_technicians_list`

Unreviewed synchronous write tools and custom mutation are blocked by default. The reviewed durable `superops_tickets_apply_triage_plan` remains available, as do read and operation-status tools. Direct ticket writes, alert writes, and `superops_custom_mutation` require an explicit reviewed override and retain only their conservative synchronous ambiguity contract. Saved script execution is separate and remains hidden/blocked unless `CHATGPT_DIRECT_ALLOW_SCRIPT_EXECUTION=true`.

`superops_custom_mutation` is the highest-risk tool because it accepts custom
GraphQL mutation text. Audit logs record only safe metadata for custom GraphQL:
operation type, operation name when parseable, and variable key names. Full
GraphQL bodies and variable values are not logged by default.

See [docs/execution-audit.md](docs/execution-audit.md) for the outbound-call inventory, risk assessment, root-cause analysis, and execution-limit migration plan.

See [docs/continuation-operations.md](docs/continuation-operations.md) for the continuation checkpoint model, feature-flag defaults, external validation, staging rollout, production enablement, and rollback safeguards.

Audit logs are structured JSON records emitted for MCP tool calls. They include
timestamp, request/correlation ID, tool name, user identity when available from
the auth layer, tool category, high-risk marker, success/failure, duration, and
a sanitised error summary on failure.

Emergency disable process:

- Set `MCP_ENABLED=false` to stop MCP tool execution.
- `ENABLE_WRITE_TOOLS=false` or `CHATGPT_DIRECT_ALLOW_MUTATING_TOOLS=false` blocks standard synchronous writes on the ChatGPT direct route; the reviewed durable apply-triage path remains available. The production values are currently `true` for both gates to permit standard ticket and alert writes. `ENABLE_CUSTOM_MUTATION=false` continues to block arbitrary GraphQL writes. Use `MCP_ENABLED=false` for an all-tool emergency stop.
- Set `ENABLE_CUSTOM_MUTATION=false` to block custom GraphQL mutations.
- Keep `CHATGPT_DIRECT_ALLOW_SCRIPT_EXECUTION=false` unless single-asset saved-script execution has been explicitly reviewed for exposure.
- Re-run the deployment pipeline after changing Worker vars, then verify `/health` and `superops_status`.

Token rotation plan:

1. Generate a replacement SuperOps API token in SuperOps.
2. Update the existing Cloudflare Worker secret value.
3. Redeploy or restart using the normal deployment process.
4. Run safe smoke tests.
5. Revoke the old SuperOps token.
6. Review audit logs for unexpected failed calls after rotation.

## Available Domains & Tools

### Navigation

- `superops_navigate` - Navigate to a domain
- `superops_back` - Return to main menu
- `superops_test_connection` - Test API connectivity
- `superops_operations_get` - Read durable status and compact results for one operation ID
- `superops_operations_results` - List recent durable operation results visible to the caller

Operation status is fail-closed and owner-scoped. Direct OAuth uses the authenticated OAuth user. Gateway mode derives a stable caller/tenant owner hash from the normalized SuperOps tenant and a fingerprint of the presented API credential; raw API/bearer tokens are never persisted or returned. Recent results come from a bounded owner-local Durable Object index and expose fixed-field redacted summaries only.

### Clients Domain

- `superops_clients_list` - List clients with filters
- `superops_clients_get` - Get client details
- `superops_clients_search` - Search clients by name/domain

### Tickets Domain

- `superops_tickets_list` - List tickets with filters
- `superops_tickets_recent` - List the most recently created tickets, optionally with conversations and notes
- `superops_tickets_query` - Read-only createdTime historical ticket query with automatic sequential pagination and completeness diagnostics
- `superops_tickets_created_between` - Convenience wrapper for tickets created in a half-open createdTime range
- `superops_tickets_report` - Read-only compact historical workload reports grouped by time, client, source, status, category, priority, request type, technician, or tech group
- `superops_tickets_get` - Get ticket details
- `superops_tickets_get_by_number` - Get ticket details by visible SuperOps ticket number/display ID
- `superops_tickets_get_safe_by_number` - Safely get ticket metadata and sanitized plain-text context by visible SuperOps ticket number/display ID
- `superops_tickets_triage_snapshot` - Read-only queue triage snapshot that freezes the initial candidate list and returns safe compact evidence for ChatGPT assessment
- `superops_tickets_conversation_list` - Read customer ticket conversations/replies, including attachment metadata where returned by SuperOps
- `superops_tickets_notes_list` - Read public/internal ticket notes, including attachment metadata where returned by SuperOps
- `superops_tickets_field_options` - Discover live SuperOps ticket option values for priority, impact, urgency, resolution code, cause, and subcategory
- `superops_tickets_create` - Create a new ticket
- `superops_tickets_resolve_full` - Resolve or fully classify a ticket by ticket number or internal ID, with client lookup, technician group lookup, validated display-name classification fields, optional note creation, and optional final verification
- `superops_tickets_apply_triage_plan` - Write/high-risk tool that applies an approved fixed-candidate triage plan with metadata validation, dry-run, note dedupe, controlled fallback, and verification
- `superops_tickets_update` - Update ticket status, assignment, impact, urgency, category, cause, subcategory, resolution code, or an explicit manual priority override. Tenant category values use the configured enum; other option values are resolved and validated from SuperOps ticket field metadata before mutation.
- `superops_tickets_add_note` - Add note to ticket
- `superops_tickets_log_time` - Log time on ticket

`superops_tickets_list` supports configured status display names such as
`New Calls`. Status filters are sent to SuperOps as a ticket-list condition so
queue listing is not limited to the first unfiltered page. `max` controls the
requested page size up to **100**, with `page` selecting the starting page. If extra
client, priority, or assignee filters are applied locally after the SuperOps
query, `totalCount` and `hasMore` are omitted rather than reporting unrelated
unfiltered counts. Normal ticket/client/asset/technician/alert lists now fetch
sequential pages automatically (including software and patches). The per-page cap
does not cap the total: 350 records use four requests returning 100/100/100/50.
Fields, filters, sorting and other variables are preserved on every page.

Pagination is bounded by execution budget, configured pagination depth, 5,000
records and a conservative 600,000-byte record payload allowance below the 1 MiB
MCP response cap. Partial results expose `complete:false`, `truncated:true`,
`recordsReturned`, `totalCount` when known, `truncationReason`, `nextPage` and
`continuation`. Inspect top-level/listInfo/readMetadata (historical tools use
`pagination`). Missing metadata, inconsistent counts, duplicate/stalled pages and
invalid page numbers never mean success. Stable IDs deduplicate overlapping pages.

To continue, invoke the same MCP tool with the same filters, sorting and `max`
(or alert `pageSize`) and set `page` to `nextPage`; the returned continuation also
retains exact GraphQL variables. Do not change the page size mid-scan. Historical
queries/reports retain fixed pageSize 100 and expose `nextPageOffset`: pass it as
`pageOffset` alongside `page`. This preserves unread records when a bound falls
inside a page. Merge query segments by stable ID before computing a full report;
partial aggregate reports describe only their returned segment. Live offset
pagination is not a transactional snapshot: changes to the upstream list can
require restarting the scan.

Intentionally bounded contracts remain: recent-N tickets, frozen triage snapshot
pages, saved-script/activity pages, exact-ID reconciliation and the one-record
connection probe. They do not widen into whole-queue reads. Script/activity pages
expose page/pageSize/hasMore/totalCount/nextPage and partial metadata. Custom GraphQL
preserves the caller's document; oversized page requests are rejected before I/O,
not rewritten. The stress probe also uses the dispatcher and compliant pages; it
measures dispatcher-paced admission/completion, not raw upstream burst capacity.
No oversized negative-test profile is enabled.

Ticket urgency and impact are writable. Priority can still be supplied manually
and will be validated against live SuperOps options. Prefer impact plus urgency
where SuperOps can calculate priority, but resolved-ticket workflows may require
the full classification set: priority, impact, category, subcategory, cause, and
resolutionCode. `superops_tickets_resolve_full` validates those fields before
adding notes or mutating the ticket, and can reuse existing ticket values only
when they are present and valid against live SuperOps options.

`No Action Needed` is a subcategory, not a resolutionCode. Use a valid
resolutionCode returned by SuperOps, such as `Permanent Fix` when available.

If a response reports `partialFailure`, a note was already created but the later
ticket update failed unexpectedly. Do not retry with the same note unless you
intentionally want a duplicate note.

Use `superops_tickets_get_by_number` for normal ticket lookup when raw ticket
content is acceptable, or when you explicitly need the unmodified SuperOps
conversation/note payloads. If `includeContent=true` is blocked by OpenAI safety
checks, or if you only need safe plain-text triage context, use
`superops_tickets_get_safe_by_number` instead.

Safe retrieval returns ticket metadata, requester/sender fields, sanitized
visible text from the existing conversation and note content paths, timestamps,
author names, public/internal flags, convenience latest-message fields, content
availability diagnostics, and attachment metadata only. It does not query
unsupported ticket description fields. It strips HTML, removes raw email headers
and MIME-like payloads, removes base64/data/cid embedded content, redacts
credentials, tokens, private keys, long hashes, passwords, passcodes and secrets,
and truncates long content. Attachment bodies are never returned by the safe
tool; `attachments` currently supports only `metadataOnly` and `none`.
`contentEvidenceState` is `meaningful` when any safe returned item has usable text,
even if an optional content channel failed; the failure remains visible in the
warnings/errors and `contentAvailability`, including `degraded: true`. It is
`unavailable` when no usable item exists and retrieval failed, and it never by
itself makes content verified for a write.

`superops_tickets_triage_snapshot` is the preferred read-only starting point for
New Calls triage. It lists the requested status/page once using the normal ticket
list path, freezes the returned ticket numbers and internal IDs, and then reads
safe compact evidence for each candidate. Phase 1 snapshots are stateless and are
not persisted, even if `storeBatch` is supplied. The tool never writes, resolves,
updates, notes, classifies, calls field options, or uses `superops_tickets_recent`.
It returns every original candidate, including tickets where content is empty,
blocked, unavailable, or metadata-only. Original ticket body content may come
from SuperOps conversation items with type `DESCRIPTION`; the tool does not query
`Ticket.description`, because that field is not available in the live schema.
Prefer this tool over manually listing New Calls and then issuing many individual
safe reads.

When SuperOps returns `hasMore: null`, the snapshot can still mark a page complete
only when a valid non-negative `totalCount` is reached by the current page position
plus the raw upstream row count, with no list failure or row truncation and no
explicit `hasMore: true`. A reduced execution-safe page can therefore be complete
while `budgetCapped` remains true; `truncated` and `budget_capped`/`truncated`
completeness states are not complete. If the list page remains rate-limited after
bounded client retries, the snapshot preserves the intentional top-level tool
error rather than returning a partial page that could be mistaken for a complete
candidate set.


### Historical ticket reporting

Use `superops_tickets_query`, `superops_tickets_created_between`, and
`superops_tickets_report` for historical ticket workload analysis. These tools
are read-only and createdTime-based in the first version. They do not use guessed
SuperOps date comparison operators: live probing confirmed `after`/`before` were
not reliable for ticket arrays and `greater_than` caused an internal server
error. Instead, the MCP requests confirmed `getTicketList` pages sorted by
`createdTime DESC`, with an effective page size of 100, then applies the
half-open range locally:

- `createdFrom` is inclusive.
- `createdTo` is exclusive.
- pages are fetched sequentially, never concurrently.
- records newer than `createdTo` are ignored.
- records in `createdFrom <= createdTime < createdTo` are included.
- paging stops after crossing the `createdFrom` lower boundary.
- tickets are deduplicated by `ticketId`.
- `pagination.complete` is false whenever `maxPages`, `maxRecords`, retry
  exhaustion, or a repeated-page loop prevents crossing the lower boundary.

Confirmed server-side reporting filters are intentionally narrow. `status` is
sent to SuperOps using the existing proven `is`/`in` condition logic. Filters for
priority, client, technician, source, request type, category, subcategory, and
tech group are applied locally after the createdTime range has been collected.
Responses include `filterExecution` so callers can see which filters were
`server` versus `local`.

Unsupported first-version inputs are rejected clearly: `updatedFrom`,
`updatedTo`, `resolvedFrom`, `resolvedTo`, `timeField` values other than
`createdTime`, closure-rate reports, arbitrary GraphQL conditions, arbitrary
operators, and raw GraphQL field selection. Resolution-time reporting remains a
planned capability requiring further safe API investigation.

Technician reporting means the current ticket technician at query time:
`currentAssigneeAtQueryTime`. It does not prove who originally received the
ticket because assignment-history support has not been confirmed.

Examples:

Tickets created today:

```json
{
  "createdFrom": "2026-07-16T00:00:00+01:00",
  "createdTo": "2026-07-17T00:00:00+01:00",
  "sortOrder": "ASC"
}
```

Today versus yesterday: call `superops_tickets_report` once for each local day
and compare the returned hourly `series` arrays.

```json
{
  "createdFrom": "2026-07-16T00:00:00+01:00",
  "createdTo": "2026-07-17T00:00:00+01:00",
  "timezone": "Europe/London",
  "interval": "hour"
}
```

Monday through Thursday up to the same local time: call the report tool with the
same local-time cutoff for each window, using `timezone: "Europe/London"`.

Hourly arrivals:

```json
{
  "createdFrom": "2026-07-16T00:00:00+01:00",
  "createdTo": "2026-07-17T00:00:00+01:00",
  "timezone": "Europe/London",
  "interval": "hour",
  "includeZeroBuckets": true
}
```

Client breakdown:

```json
{
  "createdFrom": "2026-07-01T00:00:00+01:00",
  "createdTo": "2026-07-08T00:00:00+01:00",
  "timezone": "Europe/London",
  "interval": "day",
  "groupBy": ["client"]
}
```

Source breakdown:

```json
{
  "createdFrom": "2026-07-01T00:00:00+01:00",
  "createdTo": "2026-07-08T00:00:00+01:00",
  "timezone": "Europe/London",
  "interval": "day",
  "groupBy": ["source"]
}
```

Rolling seven-day trends: request daily buckets over the full period and let the
caller calculate rolling averages only when `pagination.complete` is true.

```json
{
  "createdFrom": "2026-04-17T00:00:00+01:00",
  "createdTo": "2026-07-16T00:00:00+01:00",
  "timezone": "Europe/London",
  "interval": "day",
  "includeZeroBuckets": true
}
```

Busiest hour over 90 days:

```json
{
  "createdFrom": "2026-04-17T00:00:00+01:00",
  "createdTo": "2026-07-16T00:00:00+01:00",
  "timezone": "Europe/London",
  "interval": "hour"
}
```
### Recommended Ticket Triage Workflow

For ticket triage, start with `superops_tickets_triage_snapshot` for an explicitly
selected configured status queue and treat its `candidateTicketNumbers` list as
fixed. ChatGPT should assess only the safe
compact evidence returned by that snapshot when proposing a triage plan. Do not
write changes while assessing the snapshot.

Recommended flow:

1. Call `superops_tickets_triage_snapshot` for the exact configured status
   queue, for example `status: ["New Calls"]` or `status: ["Ticket on Hold"]`.
2. Follow `pagination.nextPage` until `hasMore` is false; the tool uses a stable execution-safe page size so no listed candidate is knowingly starved of safe reads.
3. Aggregate the page candidate lists into one fixed assessment set and analyse only the returned safe evidence.
4. Present a pre-write proposed action table for user approval.
5. After approval, submit the fixed candidates and approved actions to durable `superops_tickets_apply_triage_plan`.
6. Inspect the authoritative operation result until every fixed candidate is terminal, then report every outcome.

The pre-write approval table should include every proposed write or intentional
non-write. Suggested columns: ticket number, subject, client, evidence summary,
proposed action, fields or note to apply, and reason. Do not perform writes until
the user approves the table.

The final outcome table must include every ticket from the snapshot, even when no
change was made. Each ticket must have one final outcome from: `Resolved`,
`Moved`, `Updated`, `Left`, `Skipped`, `Blocked`, `Failed`, or
`Not Found`. Do not omit tickets because they were skipped, blocked, failed, not
found, or left unchanged.

If a separately reviewed synchronous write is used, report failures explicitly with
the ticket number, requested action, failure stage, and whether any partial write
occurred. If a ticket changed or disappeared after the snapshot, keep it in the
final table and mark it as `Blocked`, `Failed`, or `Not Found` as appropriate.

Suggested Custom GPT instruction:

```text
For ticket triage, call `superops_tickets_triage_snapshot` with the exact configured status queue requested by the user and follow every execution-safe page until `pagination.hasMore` is false. Treat the aggregated candidate lists as fixed. Do not write changes until a proposed action table has been presented and approved. Every ticket from the snapshot pages must appear in the final report with the required classification target and final outcome. Only `Resolved` and `Awaiting Engineer` may be proposed as status changes; a `leave` action retains its current status while applying classification. When the canonical snapshot proves that a ticket has no client, explicitly target `clientName: "TaskGroup"` and `clientId: "2993553194649526272"` and show that assignment in the approval table. Preserve every proven non-null client. If client retrieval is unavailable, skip rather than guessing.
```

### Scheduled New Calls Triage

The standing daily New Calls workflow uses the same public mutation with
`policyMode: "scheduled-new-calls-v1"`; it does not add or expose another write
tool. This mode is intended for a separately authorised scheduled ChatGPT task
and does not pause for a per-ticket approval table. Production rejects the whole
submission before operation creation or SuperOps access unless actions exactly
cover the fixed snapshot and every action has verified evidence, immutable New
Calls expectations, full classification, an allowed policy disposition, client
preservation or the exact TaskGroup fallback, and a structured private triage
note. It prohibits skips, public notes, technician/group assignment, unsafe
overrides, unsupported statuses, and stop-on-first-failure execution.

The exact scheduled task instruction is maintained in
[`docs/scheduled-new-calls-triage.md`](docs/scheduled-new-calls-triage.md). It
requires complete pagination/evidence recovery before mutation, deterministic
reuse of an accurate existing private triage summary for note dedupe, one full
submission, and durable follow-through or same-operation compact recovery until
terminal.

The isolated v7 contract adds the parallel
`policyMode: "scheduled-new-calls-v2"`. V2 keeps the same fixed-candidate and
durable write path, but requires bounded `historyAssessment` metadata for every
candidate. Its HTML note contains the required triage sections plus only the
history sections that are supported and relevant; unavailable, degraded,
unknown, no-match, and no-solution states do not create empty history sections.
The history connector is
outside this MCP boundary: v2 never calls Supabase or Ticket History and adds
no SuperOps history reads. It distinguishes recurrence, observed historical
solutions, post-solution recurrence, cross-client signals and emerging issue
signals, with explicit `unknown`/`degraded` states. Credible cross-client
signals require at least two verified clients. See
[`docs/scheduled-new-calls-v2-history.md`](docs/scheduled-new-calls-v2-history.md).
Switching the Agent policy back to v1 is the immediate rollback.

The targeted email trigger uses the additional
`policyMode: "email-new-calls-v2"`. It keeps the same v2 history, evidence,
stale-write, note-deduplication and durable continuation safeguards, but adds a
hard routing rule: any email ticket that needs a human reply, clarification,
investigation or follow-up must use `leave` and remain in `New Calls`, even when
the subject is technical. Only a conclusively no-action email may use
`resolve` and move to `Resolved`. The existing full-queue scheduled policies
retain their separate `engineer_review` routing behaviour.

### Approved Triage Plan Execution

`superops_tickets_apply_triage_plan` is a write/high-risk Phase 3 tool for
applying a fixed snapshot candidate set. In manual mode, use it only after the
Phase 2 pre-write table has been approved. The separately configured
`scheduled-new-calls-v1`, `scheduled-new-calls-v2`, and targeted
`email-new-calls-v2` modes use the standing
policy authorization above and
must satisfy its stricter production gate instead of pausing for per-ticket
approval. The tool requires
`expectedCandidateTicketNumbers` and returns a result for every
expected ticket even when no action is supplied. To resume an existing nonterminal
operation without reconstructing its approved payload, call the same tool with only
`batchId` and the exact ordered `expectedCandidateTicketNumbers`. Omit `actions` and
all override flags. The owner-scoped ledger remains authoritative for the stored
approved actions, flags, fingerprints, and encrypted private-note recovery content.
A different candidate order, any supplied override flag, wrong ownership, or a
terminal operation is rejected before SuperOps work begins.

Before writing each ticket, the tool re-reads metadata and validates the display
number, internal ticket ID, subject, client, status, and `updatedTime` where the
action supplied expected values. If `updatedTime` changed, the ticket is skipped
as `SkippedChangedSinceSnapshot` unless `allowWriteIfUpdatedTimeChanged=true` is
set. Mutating actions require `contentVerified=true` unless
`allowWriteWithoutVerifiedContent=true` is supplied.

Supported actions are `resolve`, `update`, `addNote`, `leave`, and `skip`.
`resolve` proposals require impact, urgency, category, subcategory, cause, and
resolution code. `update` and `leave` require impact, urgency, category, and
subcategory; cause is optional when known, and resolution code is prohibited.
`leave` is a classification-only write that retains the current status. Status
changes are closed to `Resolved` for resolve actions and `Awaiting Engineer` for
update actions; other target statuses are rejected before any SuperOps read or write.
When the canonical ticket has `client: null`, resolve, update, and leave actions are blocked before any field-option read, mutation-stage checkpoint, note check, or write unless both `clientName` and `clientId` are explicitly approved.

For a ticket already resolved by an approved plan that omitted a required client, do not replay the resolve action or amend its durable operation. Take a fresh safe snapshot and propose a separate `leave` action with the expected current `Resolved` status, the existing classification fields, and the explicit client name/ID. `leave` applies only the approved classification/client correction and retains `Resolved`; omit any already-created note.

`dryRun=true` performs validation and returns intended outcomes without writing.
When `dedupeNotes=true`, existing notes are checked before adding a note, and a
matching note is not duplicated. Resolve actions use the controlled resolve path;
if SuperOps returns an internal server error and fallback is explicitly allowed,
the tool re-reads metadata. It attempts one update fallback only when the intended
resolution is absent and `updatedTime` is unchanged. A visible resolution, changed
`updatedTime`, ambiguous read, or validation failure blocks fallback.

Update and resolve actions are always re-read before success is reported. Every writable requested target field must match the final state; otherwise the outcome is `Failed` with `failureStage: "verifyFinalState"` and `partialWrite: true`. Priority is derived from impact and urgency, so `superops_tickets_apply_triage_plan` does not publish priority as a writable target, does not send it in `UpdateTicketInput`, and ignores legacy `target.priority` for writes and independent verification while reporting it as a derived/read-only field. Private notes are added only after writable-field verification succeeds. Note dedupe trims text, collapses whitespace, and compares case-insensitively.

For direct human-client tickets that remain in New Calls, use an operational note: classify it, state that it remains for manual engineer reply, and direct the engineer to review the original request, confirm it, and reply before progressing. Rate limits are reported with `failureStage: "rateLimit"`;
the tool does not perform ad hoc repeated retries.

Every expected ticket gets exactly one final outcome: `Resolved`, `Updated`,
`Left`, `Skipped`, `Blocked`, `Failed`, `NoApprovedAction`, `NotFound`,
`SkippedChangedSinceSnapshot`, or `NotAttemptedExecutionStopped`. If the configured
execution budget stops the batch, the response includes `operation.complete=false`,
`continuationRequired=true`, every completed/skipped/failed/unattempted ticket result,
and a durable `operationId` when the operation ledger is available. This is an
observable incomplete state, not background success. A SuperOps triage continuation
adapter is implemented for pending apply-plan items and uses the same validation,
stale-data, note-deduplication, mutation and verification helpers as the synchronous
path. Automatic fresh-invocation scheduling is disabled by default and requires both continuation flags, the internal service binding/token, and the Workflow binding for long waits. Long Retry-After values use a durable Workflow sleep with compact identity only; Durable Object alarms are retention cleanup only. The resumed adapter must reclaim the item, re-read it, and revalidate identity/`updatedTime`. Update, resolution, and note lifecycles persist `WriteStarted`, `ResolutionWriteStarted`, or `NoteWriteStarted` before mutation and persist `FieldsUpdated`, `ResolutionWriteSucceeded`/`ResolutionVerified`, or `NoteAdded` immediately after reliable success. A created note ID is retained in the public operation record. Approved private-note body content needed for durable recovery is persisted only as encrypted AES-GCM recovery content keyed by SUPEROPS_PRIVATE_NOTE_ENCRYPTION_KEY; plaintext note bodies are excluded from operation status, compact results, diagnostics, logs, audit data, and errors. Ambiguity is verified rather than blindly retried. Use `superops_operations_get` to inspect the authoritative compact result. The audit record is high-risk write metadata only: batch ID,
candidate count, ticket numbers, action types, dry-run/verify flags, and fallback
allowance. It does not audit raw ticket content or full note bodies.

The [private GraphQL capture](docs/graphql-private-capture.md) records full
credential-redacted dispatcher requests/responses and receipt polls for seven
days, with Sam-only retrieval and explicit storage limits. It is separate from
ordinary content-free logs and adds no SuperOps calls.

Separately, the authorized triage diagnostic capture retains the exact Agent
request body, correlated SuperOps MCP tool arguments/results, and pre-apply plan
for seven days in protected stores. It is not part of the normal audit or
operation record; limits, retrieval authentication, and the hidden-platform
context boundary are documented in the [execution audit](docs/execution-audit.md#private-workspace-agent-request-capture).
Example safe retrieval call:

```json
{
  "ticketNumber": "55841",
  "includeDescription": true,
  "includeNotes": true,
  "includeConversations": true,
  "latestFirst": true,
  "maxItems": 20,
  "maxCharsPerItem": 4000,
  "maxTotalChars": 20000,
  "attachments": "metadataOnly"
}
```

### Assets Domain

- `superops_assets_list` - List assets/endpoints
- `superops_assets_get` - Get asset details
- `superops_assets_software` - Get software inventory
- `superops_assets_patches` - Get patch status

### Alerts Domain

- `superops_alerts_list` - List alerts with safe status filtering, pagination, sorting, and optional severity or asset filtering
- `superops_alerts_get` - Retrieve one alert by exact alert ID
- `superops_alerts_for_asset` - List alerts for a specific asset
- `superops_alerts_resolve` - Write action: resolve one or more alerts, with `dryRun` and optional verification
- `superops_alerts_create` - Write action: create a new alert for an asset, with `dryRun` and optional verification
- `superops_alerts_summary` - Summarise alerts by severity, client, policy, and policy type

Alert status filtering uses the SuperOps-safe condition form:

```json
{
  "attribute": "status",
  "operator": "is",
  "value": "Open"
}
```

Avoid raw custom GraphQL for standard alert work. The alert tools use the
dedicated SuperOps alert schema and deliberately avoid known-bad status
operators such as `EQUALS`, `IN`, and `IS_EMPTY`.

Example: list active alerts:

```json
{
  "activeOnly": true,
  "page": 1,
  "pageSize": 25,
  "sortBy": "createdTime",
  "sortOrder": "DESC"
}
```

Example: get an alert by ID:

```json
{
  "alertId": "ALERT_ID_HERE"
}
```

Example: list alerts for an asset:

```json
{
  "assetId": "ASSET_ID_HERE",
  "activeOnly": true,
  "page": 1,
  "pageSize": 25
}
```

Example: resolve alert dry run:

```json
{
  "alertIds": ["ALERT_ID_HERE"],
  "dryRun": true,
  "verify": false
}
```

Example: resolve alert for real:

```json
{
  "alertIds": ["ALERT_ID_HERE"],
  "dryRun": false,
  "verify": true
}
```

Example: create alert dry run:

```json
{
  "assetId": "ASSET_ID_HERE",
  "message": "Test alert message",
  "description": "Optional description",
  "severity": "High",
  "dryRun": true,
  "verify": false
}
```

Example: create alert for real:

```json
{
  "assetId": "ASSET_ID_HERE",
  "message": "Test alert message",
  "description": "Optional description",
  "severity": "High",
  "dryRun": false,
  "verify": true
}
```

Example: summarise active alerts:

```json
{
  "status": "Open",
  "pageSize": 100
}
```

### Technicians Domain

- `superops_technicians_list` - List technicians
- `superops_technicians_get` - Get technician details
- `superops_technicians_groups` - List technician groups

### Custom Domain

- `superops_custom_query` - Run custom GraphQL query
- `superops_custom_mutation` - Run custom GraphQL mutation

## Example Usage

```
User: What tools are available?
Claude: Use superops_navigate to select a domain...

User: Navigate to tickets
Claude: [calls superops_navigate with domain: "tickets"]
Now in tickets domain. Available tools: superops_tickets_list, superops_tickets_get...

User: Show open high priority tickets
Claude: [calls superops_tickets_list with status: ["Open"], priority: ["High"]]
Here are the open high priority tickets...

User: Show tickets currently in New Calls
Claude: [calls superops_tickets_triage_snapshot with {
  "status": ["New Calls"],
  "max": 50,
  "page": 1,
  "safeRead": true,
  "includeNotes": true,
  "includeConversations": true,
  "includeAttachments": "metadataOnly",
  "maxContentCharsPerTicket": 3000,
  "maxItemsPerTicket": 8,
  "latestFirst": true
}]
Here is the fixed safe New Calls snapshot for triage...

Note: superops_tickets_recent is only a recent-ticket view. Do not use it as a
complete queue listing or triage source of truth for statuses such as New Calls.

User: Resolve spam ticket 57100
Claude: [calls superops_tickets_resolve_full with {
  "ticketNumber": "57100",
  "clientName": "Task Group",
  "status": "Resolved",
  "priority": "Very Low",
  "impact": "Low",
  "urgency": "Low",
  "category": "7. Sales call",
  "subcategory": "No Action Needed",
  "cause": "No Fault Found",
  "resolutionCode": "Permanent Fix",
  "techGroupName": "Level 1 Support",
  "note": "Resolving as unsolicited marketing/sales email rather than a genuine support request.",
  "suppressCloseNotification": true,
  "verify": true
}]
The ticket has been classified and resolved.

User: Manually override ticket 57101 priority
Claude: [calls superops_tickets_update with {
  "ticketId": "ticket-57101",
  "priority": "High"
}]
The priority override has been validated and applied.
```

## Rate Limits

SuperOps.ai documents an upstream ceiling of **100 requests per minute**.
The existing shared dispatcher applies its own conservative limiter across producers.
The MCP distinguishes SuperOps upstream throttling from Cloudflare invocation-budget
exhaustion. Read calls retry only with bounded attempts and respected Retry-After or
exponential backoff delays. Write calls are not blindly retried by the central client;
a write path must prove idempotency or verify current state before adding safe retries.
The New Calls snapshot does not convert a failed list-page read or exhausted list-page
rate limit into an empty result: after those bounded retries, the existing top-level
tool error is preserved so the caller can retry without acting on an incomplete
candidate set.

## License

Apache-2.0

## Support

For issues and feature requests, please visit the [GitHub repository](https://github.com/wyre-technology/superops-mcp/issues).

### Deterministic continuation acceptance harness

Run `npm run test:continuation-harness` to execute only `src/continuation-mixed-fault-harness.test.ts`. The fixed seed is `0x5eed250`; it processes exactly 250 mocked tickets through the real apply-triage continuation adapter. Its required assertions are 250 expected and accounted items, zero duplicate successful updates/resolutions/private notes, zero invocations over each invocation's configured effective request budget, terminal/unaccounted/update/resolution/note-only/skip/retry/wait counters, and a durable wait longer than one request lifetime. It is a no-network test and is required evidence before enabling durable continuation outside staging.
