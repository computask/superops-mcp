# SuperOps MCP Execution Safety Verification

## Receipt polling during dispatcher congestion — 30 December 2026

One automatic evidence invocation used 38 subrequests on a single ticket.
Its initial lookup took eight seconds. Two subsequent reads were still
queued at handoff and their receipts confirmed success over 25 seconds
after submission. Such long waits still require durable continuation.

For journalled automatic evidence reads only, keep the first check at the
ordinary interval. When a GET still says queued, space the next checks by
two seconds within the configured delay and remaining time. Preserve longer
upstream retry instructions, the last normal check near the deadline, the
original receipt, all checkpoints and the existing request limits. Running
requests, throttles, manual tools, other searches and writes keep their
previous timing.

## Automated email evidence during a burst — 30 December 2026

The private API agent, email trigger and evidence tool now specify one
immutable ticket ID per evidence call, in the frozen query order. Preserve the
same trigger and attempt. The combined eligibility, action review and result
accounting still cover the original window. The connector continues to accept
up to ten IDs for other workflows. The scheduled full-queue policy is separate.

An isolated replay used 80 synthetic IDs in 27 windows, with three upstream
reads per ticket. When every read needed one receipt poll, grouping the IDs
into trios returned 54 complete results and 26 budget stops on the first pass.
Calling the same tool separately for each ID returned all 80 on the first pass
with 19 subrequests per call. Three polls per read used 31 subrequests and
also returned all 80. Each successful scenario had 240 unique upstream reads
without resubmission. The simulated transport had no wall-clock queue delay.
These figures measure evidence retrieval only. They cannot establish live
latency, agent behaviour or a successful ticket update.

The journal regression exercises one three-ticket window and three polls
per read. Run `node scripts/check-triage-contract.mjs` to check the three
instruction sources. Verify the published private agent separately and
compare its enabled API channel with the trigger URL. Never replay an old
window to test a new instruction.

## Private notes and staged closure — 30 December 2026

If the execution budget ran out after submitting a private note, one recovery
path compared the ticket with its eventual resolved status. At that point
only the classification and note should have been present. The corrected
path checks the original ticket identity, the verified classification, the
pre-close baseline and the exact private note. It settles the receipt and
continues from `NoteVerified` with the ordinary pre-close concurrency check,
notification suppression and final verification. An absent note is never
resubmitted. A staff change or a missing baseline blocks the close.

A later read or close failure keeps its own outcome. A settled earlier step
cannot turn that failure into a generic ambiguous write. Tests cover an
interrupted note, a missing note, changed fields, a staff status change, a
rejected close and a failed final note read.

## Longer continuation chains — 30 December 2026

Two separate operations encountered a gateway failure on their seventh
Workflow delivery. One then exhausted its creation attempts for the next
Workflow with no matching instance. The logs did not establish a provider
error code for the underlying cause. A different Workflow rejected a
sub-second sleep as already past, then recovered through the stall watchdog.

Every fourth continuation in a delivered triage chain now uses the ledger's
existing alarm to start the next Workflow from an independent invocation.
The alarm hands off the same operation, owner, schedule identity and eligibility
time. It neither calls SuperOps nor counts as a watchdog retry. A short
future sleep gets two seconds of registration headroom. Already-due work
continues immediately. Longer waits remain in the Workflow.

Synthetic checks cover duplicate requests and alarms, concurrent cancellation
and delivery, active leases, long waits, unacknowledged creation, registration
failure and preservation of the private note checkpoint. The original bounded
creation attempts, operation lifetime, watchdog, verification and reconciliation
rules still apply.

## Gateway errors during staged reads — 30 December 2026

An intermittent gateway error before the dispatcher acknowledged a read
could exhaust all short retries within the same invocation. A classification
could then remain applied without its private note or final status.

For automatic operation reads with a durable journal, a matching key and no
receipt, transient gateway errors now yield to the existing continuation. The
delay respects Retry-After and the recovery window is bounded by the original
read creation time. Recovery reuses the saved read key and body and requires
fresh evidence before continuing. Existing receipt handling, stale checks,
mutation safeguards and the terminal reconciliation process remain in force.
Synthetic tests cover the time bound, read identity, fresh verification,
write exclusions and resumption from the note deduplication checkpoint.

## Pre-write reassessment — 20 October 2026

A terminal Workspace Agent failure after successful preparation can now schedule
a bounded fresh assessment when the independent coordinator proves that no
attempt reached intent, a write check or an operation. The original attempt is
revoked first. There are at most two assessments under the original ten-minute
deadline; the existing retry cap also applies. Unknown/legacy activity, pending
reads, denied actions and ambiguous writes remain quarantined.

The original complete query stays frozen. A private start-check grant gives each
assessment a distinct evidence checkpoint, so current ticket state and notes are
read again while pending reads and delivered evidence within that assessment
remain recoverable by their original receipts. Plans are rebuilt and reviewed;
existing stale checks protect staff edits and mutation/verification safeguards are
unchanged. Already-started writes continue through their original durable ledger.
No customer content is added to coordinator state or routine logs. Synthetic
regressions cover the exact prepared-then-failed sequence, atomic old-attempt
fencing, two-retry/deadline limits, racing writes, fresh evidence, original query
identity and every unsafe eligibility exclusion. Deployment and ticket recovery
must be verified separately; local checks alone do not establish either.

## Partial batch evidence and operation identity — 18 October 2026

The automatic trigger remains the parent correlation key. Each disjoint approved
candidate subset receives a deterministic child operation ID, registered through
the private coordinator write guard before operation creation. Membership is
checked against the original query, owner and earlier subsets; the existing
exact-approved-input hash still rejects changes to an existing child. Linked
operation state supplies verified completion independently of the Agent callback.
Unknown, failed, denied and ambiguous work does not grant another write.

Frozen evidence recovery reuses successful dispatcher receipt IDs across fresh
invocations within a fixed 15-minute bound. It stores only existing receipt
metadata, never ticket bodies. Already delivered successful receipts need no
repeat terminal checkpoint write. Other tools and strict fresh verification
retain their original read behavior, so stale timestamps, dedupe and final
verification remain authoritative. The four-ticket real-client/ledger harness
checks forward progress under the unchanged 45/8 budget and one submission per
read payload. Node coordinator tests cover disjoint subsets, lost callbacks,
overlap/ownership rejection, and denial/ambiguity fences.

## Verified-checkpoint budget progress — 8 October 2026

A resumed staged resolve used to repeat classification and private-note reads
after their durable verification checkpoints. With the production 45-call
budget and 8-call reserve, receipt bookkeeping could exhaust every invocation
before the next mutation, leaving the item at the same stage indefinitely.

Recovery now validates already-verified classification against the fresh ticket
read at invocation entry, resumes past a verified private-note checkpoint, and
uses a successful same-invocation dedupe read as note visibility evidence.
The separate pre-close concurrency read and final ticket/private-note verification
remain mandatory. Unverified and ambiguous writes retain their existing recovery
paths; no mutation is replayed by this change.

The deterministic harness reproduces the previous loop with cold field metadata,
three additional queued-read bookkeeping calls, and a 45/8 budget on every wake.
It covers both a verified-note checkpoint and the full classification/note/close
workflow, plus changed classification and a missing final private note.

## Original-receipt mutation reconciliation — 7 October 2026

The [current reconciliation contract](mutation-reconciliation.md) supersedes
earlier controlled-recovery guidance. Unchanged or partial reads cannot authorize
another mutation. Dispatcher status/verification calls consume the execution
budget but submit no SuperOps GraphQL. Existing verification reads supply the
owned receipt evidence; the dispatcher evaluates it without additional upstream
calls. Settlement does not fabricate a mutation response or rewrite attempts.

## Private GraphQL exchange capture — 27 September 2026

The authorized [private capture](graphql-private-capture.md) observes the existing
dispatcher transport without additional upstream requests or changed mutation
semantics. One reserved internal binding request stores a bounded invocation
batch in separate daily objects, not operation records or ordinary logs. Exact
queries, variables and returned bodies (including all returned GraphQL errors)
are credential-redacted, Sam-only and expire after seven days. Polls preserve
receipt IDs for correlation with the dispatcher's private upstream attempt
store. Missing upstream error text is not inferred from a safe receipt.

## Agent/report/apply boundary timing — 27 September 2026

Content-free `triage.tool_timing` events now bracket the existing pre-apply
report and correlated MCP handlers. The private Tail Worker projects them into
`triage_tool_timing` with run/attempt/call IDs and bounded ticket numbers.
MCP response-ready is recorded after private capture settles; the older
execution-finished event precedes that capture. Neither proves Agent receipt.
This adds no SuperOps requests or Agent round trips and does not change any
mutation safeguards. See [timing semantics and SQL](triage-tool-timing.md).

## Overlapping email windows — 24 September 2026

Ticket 62890's updateTicket receipt `2f62fd34-3b2c-42f8-b4d3-f822e28710cd`,
upstream attempt 6375, completed at 09:31:24.389Z with HTTP 200 and GraphQL
error `Internal Server Error(s) while executing query`. No path or extensions
were provided. This is not a rate-limit classification and does not prove
whether the mutation partially applied. Its uncertain receipt remains held;
no automatic mutation replay is authorized by the queue repair.

62891 was created at 09:30:06Z, after the failed scope ended at 09:29:45.946Z.
Its queued lookback nevertheless began at 09:29:12.964Z, so whole-window parking
discarded its chance to dispatch. The trigger now splits an undispatched safe
suffix from the held prefix and records both boundaries. Legacy parked backlog
remains held. Tests reproduce those exact times and preserve the active-run
gate, frozen scopes, persistence, recovery fencing and flag-based rollback.
At live inspection 09:54:45Z, 62891 was already Awaiting Customer Reply, with an
engineer reply at 09:43:26.602Z; it was therefore not modified by this repair.

This is trigger-only queue handling. SuperOps transport, mutation classification,
operation checkpoints, write verification and the dispatcher are unchanged.

## Failure correlation — 24 September 2026

The private tail collector previously discarded `dispatcherRequestId` and
`dispatcherState`, although MCP attempt events emitted them. Migration
`0002_dispatcher_correlation.sql` retains those fields plus the safe dispatcher
error code in `superops_api_calls`. Existing rows are preserved; missing old
receipt IDs cannot be reconstructed from this table alone.

`triage_mcp_invocations` independently records triage tool completion, safe error
codes, invocation/trace IDs, duration, and submission counts, including failures
before any dispatcher submission. Its `success` means the MCP result is not
`isError`; it does not prove that every ticket was triaged. Inspect per-item
failure codes, the operation ledger, and final verified state as well. An Agent
that never calls the MCP cannot generate an MCP invocation row.

Join API rows by `invocation_id`, then use `dispatcher_request_id` with the
existing authenticated dispatcher `/v1/requests/{id}/diagnostics` endpoint.
The dispatcher owns exact upstream attempt times, responses and retry history.
MCP submissions and status polls are NOT physical upstream attempt counts.
Only extract safe status/classification/timing fields from dispatcher diagnostics;
never copy its raw response bodies or headers into reports or this database.

Transport diagnostics preserve accepted header receipts even if body reading
fails. They distinguish `pending`, caller `request_timeout`, and the dispatcher's
terminal error classification. Missing upstream HTTP status stays null; it is
not fabricated as HTTP 502. Accepted/ambiguous mutations are never resubmitted.

Trigger input now requires a specific observed reason for `apply_not_attempted`,
or `reason_unavailable` when unknown. It requires telemetry from the failed tool,
not an unrelated last successful tool. This is reporting guidance, not permission
to bypass validation, missing evidence, risk gates or tool denials.

Both audit tables use bounded, existing 30-day/250,000-row retention. Apply the
additive D1 migration before the Git-connected collector deployment. Revert code
through Git for rollback; leave additive columns/table in place. No dispatcher
runtime or credentials change is required for this correlation repair.

Observed evidence: for ticket 62870's first attempt, getFields receipt
`7b1f5a16-d26b-443a-a488-815fb64c2c49` succeeded upstream in 154 ms, on one
HTTP-200 attempt. Its subsequent `apply_not_attempted` callback does not prove
a rate limit. Later attempts reported pending/timeout conditions, which require
their own receipt-level diagnostics. These instrumentation changes do not
retrospectively establish the Agent's unrecorded reason for skipping apply.

Subsequent read-only inspection of the first Agent conversation established the
missing reason: it initially planned `leave`, queried classification options,
then considered `resolve` without having requested `cause` and `resolutionCode`.
It refused to guess these values and returned `apply_not_attempted`. The trigger
input now requires selecting the evidence-supported disposition before spending
the one options lookup, including missing closure fields when resolve is under
consideration. Leave actions do not need closure-only fields. Required option
validation, the one-lookup bound, and no-write-on-missing-evidence remain intact.
This fixes a prompt planning defect; future automated success still needs live
verification and cannot be inferred from the successful read-only smoke test.

The fourth attempt's retained callback receipt
`46a9cc55-3014-47e4-9b59-055e3522999c` provided a second confirmed cause:
the dispatcher made five getFields attempts from 07:43:05.237Z to
07:43:45.871Z, each HTTP 200 with GraphQL classification RATE_LIMITED. The
old MCP discarded that classification while the receipt was `retry_wait` and
reported generic DispatcherPending/network_error. Pending/deadline exits now
preserve the last observed upstream classification, status and retry delay.
This lets the existing rate-limit path distinguish throttling from a transport
failure without changing dispatcher retries or re-POSTing the accepted request.

## Dispatcher uncertainty and durable triage recovery — 27 September 2026

The generic continuation receipt gate previously replaced the triage adapter's
`AmbiguousWritePending` outcome with terminal `AmbiguousWriteUnresolved` whenever
the dispatcher returned `uncertain`. This prevented the existing bounded
reconciliation/recovery path from running after an internal-server-error receipt.

The triage adapter now explicitly opts into receipt reconciliation only at known
possible-write checkpoints (or verified state), with immutable ticket identity.
Pending receipt waits preserve the physical mutation stage. Fresh continuations
poll pending receipts first and pass the refreshed item to the adapter; generic
adapters and failed/cancelled receipts remain conservative. No new mutation is
authorised merely by the dispatcher error.

The existing four-successful-read window, 15-second delayed continuations,
baseline/identity/concurrent-edit checks, immediate pre-recovery read, missing-only
input construction and one-recovery-per-mutation checkpoint remain authoritative.
Only after that recovery checkpoint does the state-setting request receive a
deterministic recovery discriminator in its dispatcher idempotency key. Ordinary
keys are unchanged, so old receipts remain recoverable; a recovery attempt does
not simply retrieve the original uncertain result. A second ambiguous result gets
bounded read-only reconciliation, never a third write. Private-note ambiguity
still prohibits replay. Unrelated eligible items proceed during the wait.

`src/triage-dispatcher-recovery.test.ts` drives the real client, dispatcher, triage
adapter and continuation against synthetic network responses. It covers the
original error pattern, applied-but-uncertain results, queued-to-uncertain recovery,
recovery exhaustion, concurrent edits, private-note non-replay, progress of another
ticket, and approved client assignment when initially unassigned. It uses no live
SuperOps traffic or customer fixtures.

## Dispatcher/pagination migration — 23 September 2026

The older inventory below describes logical reads/writes, not current physical
upstream attempts. `src/dispatcher.ts` is now the sole outbound SuperOps transport,
including the probe: POST `/graphql`, producer authentication, paired Access
headers where required, `X-Source: superops-mcp`, and idempotency. No client or
probe direct-call fallback exists. Polling GETs count as `dispatcherPoll` Worker
subrequests; the dispatcher owns upstream retry and account-rate limiting.
SuperOps' documented upstream ceiling is 100 requests/minute.

Accepted/timeout receipts are polled without re-POSTing. Durable triage checkpoints
content-free receipts in its owner-scoped ledger and derives mutation keys from
the persisted operation/item and exact payload. Fresh continuation polls pending
receipts before invoking the mutation adapter. Failed/cancelled/uncertain receipts
retain possible-write truth and require reconciliation. No credentials, request
payloads, note bodies or customer content are added to ledger metadata.
After verified terminal success only, the item can discard its no-longer-needed
recovery receipt; terminal checkpoints still prevent replay and receipt IDs stay
in dispatcher/audit diagnostics. Pending, ambiguous, partial or unverified items
retain their receipts. This keeps large operations within the unchanged 512-KiB
ledger ceiling. The 250-item harness includes dispatcher receipt headers.

Normal lists use sequential pages <=100, stable-ID dedupe, and page/signature/count
validation. Default bounds are 5,000 records and 600,000 record-payload bytes,
plus existing execution and pagination-depth limits. Partial results include
complete:false, truncated:true, recordsReturned, totalCount when known, a reason,
nextPage, and continuation variables. Frozen snapshots, recent-N, script/activity
one-page tools, exact-ID reconciliation and the connection probe remain bounded.
Historical scans retain fixed pageSize 100 and now accept page/pageOffset for
lossless mid-page continuation. Missing hasMore or an empty page is not proof of
completion. Partial aggregate reports cover only their returned segment.

The existing `superops_api_calls` table distinguishes dispatcher submissions by
endpoint_host and `/graphql`; these are NOT exact upstream physical-call counts.
Use the dispatcher's attempt ledger for upstream quota evidence. Neither receipt
polls nor operation checkpoints consume SuperOps upstream quota.

The read-only `superops_operations_dispatcher_diagnostics` tool accepts either
an owner-visible durable operation ID (and follows only receipt IDs persisted
on that caller-owned operation) or up to 20 exact, validated dispatcher receipt
UUIDs for calls that are not operation-ledger-backed. It uses the existing
dispatcher/Access bindings to make authenticated read-only
`GET /v1/requests/{id}/diagnostics` calls. It returns bounded status, attempt
timing, HTTP status, and allowlisted error codes only; request/response bodies,
headers, idempotency keys, and free-text error messages are omitted. This tool is
excluded from the targeted email Agent catalogue. It never resubmits a request
or changes an operation's replay-safety state.

The initial 23 September read-only Worker secret-name preflight found no
`DISPATCHER_TOKEN`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET` or
`SUPEROPS_SUBDOMAIN` secret, so the first push was held. Subsequent explicit
authorization covered provisioning: all four bindings are now installed, the
existing owner value was preserved, and the dedicated MCP producer/Access
identity authenticates. All four previous dispatcher producers still authenticate.
A read-only pageSize-1 connection probe through the committed transport succeeded
at 19:06 UTC in 1.3 seconds with a durable succeeded receipt. This is transport
proof, not end-to-end mutation or agent proof. Git remains the only code deployment
path; verify the active Cloudflare version separately from push success.
Arbitrary-tenant legacy
gateway routing fails closed. The probe measures dispatcher-paced traffic, not
unthrottled upstream burst capacity; no oversized negative-test profile is enabled.

The first Git-connected rollout exposed a Worker-only transport defect: workerd
rejects `redirect:"error"` before sending the request, although Node accepts it.
The transport now uses `redirect:"manual"` and rejects every 3xx response without
following it, logging its Location, or resubmitting. Regression coverage includes
the actual bundled dispatcher in workerd with outbound traffic mocked, plus POST
and receipt-poll redirect rejection. This preserves credential isolation and
ambiguous-mutation protection.

Initial local validation: `npm test` passed 636 tests (zero failures); `npm run typecheck`,
`npm run lint`, `npm run build`, and `git diff --check` passed. The synthetic test
report is `diagnostics/dispatcher-local-tests.json`. The live read-only transport
check above followed that validation. Workers/Durable Objects guidance informed bounded I/O and durable
receipt checkpointing; passing mocked tests is not evidence of live cutover.

Verification date: 2026-07-18. Final conformance repair cycle 1.

## Root cause and repaired boundary

The original multi-ticket failure was consistent with exhausting a Cloudflare invocation subrequest budget after some SuperOps mutations. Sleeping in that invocation cannot reset its limits. Upstream HTTP 429/GraphQL throttling is separate and may require a wait longer than one request lifetime.

The repaired production path makes the complete fixed-candidate operation durable before the first SuperOps call, stops before unsafe units of work, checkpoints mutation start before every write, checkpoints reliable success immediately, and resumes only from the authoritative item stage under an owner-scoped lease. Possible successful writes are read back and are never blindly replayed.

## Implementation status

| Requirement | Production implementation | Direct evidence |
| --- | --- | --- |
| Configured subrequest/time/CPU guard | `src/execution.ts` separates configured budget, request timeout, cooperative CPU guard, and recognized Cloudflare hard-limit classes. | `src/execution.test.ts`, continuation tests |
| Real request timeout and bounded reads | Every `SuperOpsClient` request uses `AbortController`; timeout is a retryable read-network class within attempt/duration ceilings. Writes remain one attempt. | `src/client.test.ts` |
| Complete durable operation before work | Public apply-triage persists all expected items and zero/initial results before it enters the real adapter; store failure returns no-write truth. | ticket store-failure and first-checkpoint tests |
| Mutation checkpoints | Update, resolution, and note use acknowledged start/success stages; created note ID is checkpointed before later work. | ticket and mixed-fault tests |
| Ambiguity and fallback | Possible-write state is monotonic. Accepted lost responses are reconciled by read-back without replay. Retry or fallback requires a durable, conclusive non-acceptance checkpoint; an unchanged read after a timeout, network failure, HTTP 5xx, or lost response is not proof of rejection. | accepted-resolution-lost-response, conclusive-rejection restart, and ambiguity tests |
| Durable wait and Workflow accounting | The Workflow binding uses `step.sleepUntil`. Ledger alarms handle retention, stalled wakes and periodic Workflow creation. Every Workflow delivery creates a fresh execution-accounting context. Store, SuperOps, verification, scheduling and `createBatch` calls use the central accounting path. | workflow, execution, client, and operation-store tests |
| Retry ceilings | Continuation, durable attempt/duration/single-wait, scheduling, request, and lifetime ceilings terminalize honestly. | continuation and store tests |
| Terminal retention | The configured retention duration restarts when an active operation first becomes terminal; creation-time expiry never erases newly terminal evidence. | memory and Durable Object operation-store tests |
| Ledger safety | 500-item and 512-KiB limits, exact item coverage, shape/timestamp validation, forbidden-content scan, redacted compact results. | operation-store tests |
| Production tool policy | Standard ticket/alert writes require both `ENABLE_WRITE_TOOLS` and `CHATGPT_DIRECT_ALLOW_MUTATING_TOOLS`; the approved production configuration enables these for authenticated, allowlisted direct-MCP users. Custom mutation and script execution remain disabled. Guards precede credential/client initialization. | audit/worker tests and `wrangler.json` |
| Fixed-seed acceptance harness | Exactly 250 items pass through public apply-triage and the real resume adapter with mocked SuperOps transport only. The checkpoint matrix terminates before and after every update, resolution, and private-note checkpoint, restarts through the production adapter, tests duplicate delivery under an active lease, and proves successful mutations are not repeated. | `src/continuation-mixed-fault-harness.test.ts` |

## Outbound call inventory

All MCP SuperOps traffic is submitted to the dispatcher `/graphql` endpoint, never directly to either regional SuperOps endpoint. A logical read may need a POST and bounded receipt polls. Pre-acceptance read failures retain the configured retry ceiling (three by default); accepted receipts are recovered, not re-enqueued. Upstream attempt counts come from the dispatcher's ledger. Writes are submitted once with idempotency and durable receipt recovery where supported.

| Tool or runtime operation | Normal calls | Worst-case bound / rule | Resumable |
| --- | ---: | --- | --- |
| Status/navigation | 0 | 0 | N/A |
| `superops_test_connection` | 1 read | 3 attempts | No |
| Operation get/list | 1 DO fetch | 1 per call | N/A |
| Client list/search; asset list/software/patches; technician list | sequential reads | pages <=100; execution/page/record/byte bounds | Caller page continuation |
| Client/asset/technician get; technician groups | 1 read | existing retrieval/response bounds | No |
| Alert list/for-asset/summary | sequential reads | pages <=100; for-asset schema fallback remains bounded | Caller page continuation |
| Alert get | 1 read | exact lookup plus at most 11 fallback pages; each read within retry bound | No |
| Alert create | 1 write + optional verification | one write; verification lookup bounded as alert get | No |
| Alert resolve | 1 write + optional per-alert verification | one batch write; each requested verification bounded as alert get | No |
| Custom query | 1 read | query document 64 KiB, variables 128 KiB, response 1 MiB, read retry bound; caller query shape is otherwise opaque | No |
| Custom mutation | 1 write | one attempt; same request/response size bounds; ambiguous response is non-resumable | No |
| Ticket list | sequential reads | pages <=100; execution/page/record/byte bounds | Caller page continuation |
| Ticket get/conversation/notes/fields | 1 read | existing retrieval/response bounds | No |
| Ticket get by number | 2 reads | 6 total attempts | No |
| Ticket safe get | 2 base reads | at most 4 logical reads, each within retry bound | No |
| Ticket recent | 1 list | plus at most 2 content reads for each of at most 10 tickets | No |
| Triage snapshot | 1 list | plus at most 2 safe-content reads per bounded candidate | No |
| Historical query/created-between/report | sequential pages | `maxPages`, `maxRecords`, byte/execution bounds; never concurrent | Caller page/pageOffset continuation |
| Direct ticket create/note/log-time | 1 write | one attempt | No |
| Direct ticket update | validation read + write | at most 2 logical calls; one write | No |
| Direct resolve-full | lookup/read/metadata/note/update/verify | bounded synchronous path; a note followed by failed update reports partial write and is never blindly repeated | No |
| Durable apply-triage | per-item validation/dedupe/write/verification | one Worker invocation can consume at most 45 counted outbound calls; normal work stops before 37 and reserves 8 for ledger persistence. It also stops at 25 items. No item starts unless its estimated first-attempt unit fits, and every mutation hook rechecks capacity for its start/accepted checkpoints, outbound write, required read-back, and final ledger commit. | Yes |
| Immediate continuation delivery | 1 self service-binding fetch | one delivery attempt by the scheduler; route rechecks token and ledger | Yes |
| Schedule long wait | 1 Workflow `createBatch` | deterministic identity, at most 8 creation attempts with exponential backoff capped at 500 ms | Yes |
| Workflow wake attempt | 3 DO calls + 1 service fetch before success accounting | repeated service failure: at most 8 Workflow step attempts (32 internal calls); successful attempt adds 3 DO calls, for at most 35 internal calls across the step | Yes |
| Operation ledger alarm | DO storage and bounded Workflow creation | Expires retained terminal records, enforces lifetimes and hands off due scheduling or watchdog work. Only the Workflow can deliver to the continuation service. | N/A |

The maximum normal counted calls in an MCP invocation are therefore 37 with the committed 45/8 configuration. The dedicated harness uses 37 for its initial invocation and 12 for each deliberately constrained continuation invocation, and checks each invocation against its own effective budget.

## Redacted per-attempt API telemetry

The shared client now emits one `superops.api_call` JSON log event for every
outbound attempt, including retries, and one `superops.api_retry` event when a
retry is actually scheduled. These events are emitted from the SO MCP
execution layer, where the real GraphQL operation and upstream response are
known; the trigger Worker cannot provide this detail.

The events contain only bounded operational metadata: invocation and
execution-trace IDs, tool name, request purpose, GraphQL operation type/name,
safe ticket item key when available, SuperOps endpoint host, attempt number,
HTTP status, stable outcome/error class, GraphQL error code when it is a
token-shaped provider code, rate-limit and `Retry-After` presence, retry
cause/delay, response-data presence, and duration. Query documents, variables,
request headers, response bodies, note text, customer content, API keys, and
other credentials are never included. Endpoint values are reduced to the
hostname before they enter the execution record or log.

`SUPEROPS_EXECUTION_CALL_AUDIT_ENABLED` controls these events and defaults to
enabled; setting it to `false` is the immediate rollback switch. Wrangler
observability is configured to persist Worker logs in Cloudflare's private
observability platform. To watch the events live from the authenticated
deployment, use:

```powershell
npx wrangler tail superops-mcp --format json --search "superops.api_call"
npx wrangler tail superops-mcp --format json --search "rate_limited"
```

The private `superops-api-call-log` Tail Worker additionally persists start and
finish metadata in D1, one row per actual SuperOps attempt, including retries
and failures. It runs after the producing invocation, without a synchronous
database write or additional SuperOps call in the triage path. The table and
per-minute/ticket views have bounded retention; see [API call table](api-call-table.md)
for access, completeness limitations, SQL queries and rollback.

## Private Workspace Agent request capture

The separately authorized triage diagnostic capture is intentionally not part
of `superops.api_call`, ordinary audit events, operation results, or
`triage_dispatch_history`. For correlated runs it retains, in dedicated private
Durable Object storage:

- The exact JSON request body sent by the trigger Worker to the Workspace Agent
  API. The Authorization header and access token are never stored.
- Each `superops_*` MCP tool's exact argument object and the final MCP result
  returned to the Agent, after the MCP's existing credential sanitization and
  one-MiB result-size bound.
- The exact structured `applyArguments` submitted to
  `triage_apply_intent_report` immediately before the Agent attempts
  `superops_tickets_apply_triage_plan`. This is diagnostic evidence only; it
  does not approve or bypass auto-review or any MCP safety gate.

Both capture stores expire records after seven days and expose them only through
their separate administrator routes: the trigger's
`/admin/agent-capture?triggerId=...&attempt=...` requires the distinct
`TRIAGE_CAPTURE_READ_TOKEN`; the SO MCP's
`/admin/triage-agent-captures?triggerId=...&attempt=...` requires a Cloudflare
Access identity of `sam@computask.co.uk`. Capture-size/record bounds and failed
capture receipts are reported separately so a partial capture is not represented
as complete. Trigger-side Agent captures remain disabled until the distinct read
token is configured outside Git; `/health` exposes only the boolean
`triageAgentCaptureEnabled`. Never put the token value in source or
request-body diagnostics.

MCP-side retention is capped at 200 records and 32 MiB per Trigger ID, with a
1.5 MiB per-record limit; trigger-side capture has its own 10,000-row,
256 MiB-total, 256 KiB-per-record bounds. Limit and credential-marker rejections
produce safe failure receipts and mark the relevant capture incomplete.

This records the prompt and tool traffic available at the integration boundary;
it cannot expose hidden OpenAI system/developer context, private reasoning, or
the internal rationale for an auto-review denial. Those remain platform-side.

## Mutation classification

- Durable: `superops_tickets_apply_triage_plan`. Primary production write path; mutation type, target hash, note fingerprint/ID, response observation, fallback, checkpoint, and verification state are authoritative.
- Safe synchronous ticket and alert mutations are enabled on the ChatGPT direct route only when both `ENABLE_WRITE_TOOLS` and `CHATGPT_DIRECT_ALLOW_MUTATING_TOOLS` are true. Production currently enables these standard writes for authenticated, allowlisted users. Successful/rejected/ambiguous returns expose `writeAttempted`, `writeMayHaveSucceeded`, reliable-response state, replay safety, and classification. They are not automatically replayed. Arbitrary custom GraphQL mutations remain blocked by `ENABLE_CUSTOM_MUTATION=false`.
- Opaque and blocked by default: `superops_custom_mutation`. It is bounded but cannot derive a canonical verification target.
- Read-only: standard reads and operation-status tools. They remain available.

## Rate-limit and execution taxonomy

The client distinguishes HTTP 429, reset headers, structured GraphQL throttling, HTTP 5xx, authentication/validation GraphQL rejection, malformed response, network failure, and request timeout. Continuation additionally distinguishes configured subrequest stop, platform subrequest signature, configured execution timeout, cooperative CPU guard/platform CPU signature, rate-limit exhaustion, scheduling failure, Workflow delivery failure, operation-store failure, malformed stored operation, stale data, verification mismatch, and ambiguous write.

Durable rate state records attempt count, first-throttled time, parsed/capped/applied/actual delay, accumulated retry duration/elapsed time, next eligibility, whether another invocation is required, and final result. A conclusive throttle marks the mutation response rejected and may be retried later. An inconclusive possible write remains ambiguous and is reconciled instead. Exhaustion becomes terminal `RateLimitExceeded`.

## Durable record and checkpoint inventory

The public operation record contains no note body or customer message content. The approved request snapshot stores fixed candidates, action type, canonical target hashes, expected metadata hashes, and note fingerprints. Approved private-note body content needed for durable recovery is persisted separately as AES-GCM encrypted recovery content keyed by SUPEROPS_PRIVATE_NOTE_ENCRYPTION_KEY, and plaintext is excluded from operation status, compact results, diagnostics, logs, audit data, and errors. A later process that lacks recoverable private-note content fails safely before write unless the persisted note stage can be reconciled from its fingerprint/created note identity.

Required stages:

- Update: `Validated`, `WriteNotStarted`, `WriteStarted`, `FieldsUpdated`, `Verifying`, terminal.
- Resolution: `ResolutionValidated`, `ResolutionWriteStarted`, `ResolutionWriteSucceeded`, `ResolutionVerified`, optional note stages, `Verifying`, terminal.
- Note: `NoteChecked`, `NoteWriteStarted`, `NoteAdded`, `Verifying`, terminal.

The store rejects broad transition weakening. Terminal stages cannot reopen; write truth cannot regress. Exhausted durable Workflow scheduling, unavailable immediate delivery, and exhausted Workflow wake delivery terminalize unfinished items without erasing possible-write truth. An initial store failure stops before every SuperOps call and returns explicit no-write truth. Cleanup alarms independently terminalize operations that exceed their maximum lifetime and never call SuperOps.

## Fixed-seed mixed-fault harness

Seed `0x5eed250` creates exactly 250 expected items and drives the public apply entrypoint plus `resumeApplyTriageOperation`, mocking only the SuperOps transport. It injects reliable HTTP and GraphQL throttles, accepted update/resolution/note with lost responses, ambiguous 5xx/network failures, stale changes during a long wait, validation failure, no-action and explicit skip, wrong owner, duplicate wake, expired-lease reclaim, stale lease token, checkpoint acknowledgement loss, scheduling failure, malformed record, and constrained fresh budgets.

Mandatory counters include expected, accounted, terminal, unaccounted, updated, resolved, note-only, skipped, completed, failed, stale, validation failure, ambiguity, partial write, rate reschedules, retries, continuation invocations, durable waits, maximum durable wait, maximum calls per invocation, over-budget invocations, duplicate writes by type, scheduling/store failures, and malformed records. Assertions require 250 expected/accounted/terminal, unaccounted zero, duplicate update/resolution/private note zero, no invocation over its effective budget, and a durable wait longer than 25 seconds.

A second real-adapter crash matrix covers 28 deterministic before/after checkpoint failures spanning every update, resolution, and private-note boundary. It uses the public apply entrypoint with mocked SuperOps transport, verifies the last acknowledged durable stage, and asserts that each scenario performs at most one outbound mutation.

## Configuration and external validation

`package.json` and the lockfile pin Wrangler `4.111.0`. `wrangler.json` declares the Workflow/DO/service bindings and is the source of truth for non-secret production variables; `keep_vars=false` makes Git-connected builds apply the committed variable set, while Cloudflare-managed secrets remain separate. Production enables the standard direct-MCP ticket/alert write gates; arbitrary custom mutation and script execution remain disabled. Verify the active Cloudflare version and runtime variables separately from Git push success.

Before any staging change, run in an unrestricted environment:

```powershell
npm ci
npm test
npm run test:continuation-harness
npm run build
npm run typecheck
npm run lint
git diff --check
npx wrangler deploy --dry-run --config wrangler.json
```

Exact approved staging/production resource-changing commands and pending-Workflow rollback rules are in `docs/continuation-operations.md`. No commit, push, deployment, provisioning, secret creation, or live SuperOps mutation was performed in this repair cycle.

### Exact per-tool call and response matrix

Counts below are logical operations. `P` means the number of fetched pages. The legacy numeric retry column is a client-side pre-acceptance estimate, NOT a current physical upstream quota bound: dispatcher receipt polls and upstream retries are separate. A write marked `W` is one idempotent submission, never blind replay. Durable apply-triage is the only resumable write path.

| Tool | Calls before read retries | Pagination/fallback | Verification | Worst-case committed SuperOps attempts | Output bound |
| --- | --- | --- | --- | --- | --- |
| `superops_clients_list` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_clients_get` | 1R | none | same read is retrieval | 3 | MCP serialized response cap 1 MiB |
| `superops_clients_search` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_assets_list` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_assets_get` | 1R | none | same read is retrieval | 3 | MCP serialized response cap 1 MiB |
| `superops_assets_software` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_assets_patches` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_technicians_list` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_technicians_get` | P reads | sequential pages <=100; missing match reports whether scan was incomplete | same read is retrieval | dispatcher/execution bounds | MCP serialized response cap 1 MiB |
| `superops_technicians_groups` | 1R | one requested page | none | 3 | MCP serialized response cap 1 MiB |
| `superops_alerts_list` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_alerts_for_asset` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_alerts_get` | 1R exact-condition lookup plus up to 10 fallback pages | fallback stops when found or `hasMore=false` | same read is retrieval | 33 | MCP serialized response cap 1 MiB |
| `superops_alerts_summary` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | aggregate only | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | aggregate counts plus 10 compact samples, MCP cap |
| `superops_alerts_create` | 1W plus optional alert lookup | lookup uses alert-get path when `verify` is not false | returns verification or accepted-followup failure | 34 | one alert plus compact verification, MCP cap |
| `superops_alerts_resolve` | 1W plus optional lookup per requested alert ID | each lookup uses alert-get path | per-alert verification or skipped reason | `1 + 33 * ids` | compact per-ID verification, MCP cap |
| `superops_custom_query` | 1R | caller-defined query, bounded only by input/response bytes | none | 3 | custom response cap 1 MiB plus MCP cap |
| `superops_custom_mutation` | 1W | none | explicitly not possible for opaque mutation | 1 | custom response cap 1 MiB plus MCP cap |
| `superops_tickets_list` | P logical reads (one per fetched page) | sequential pages <=100; explicit bounded continuation | none | bounded dispatcher submissions/polls, plus upstream retries owned by dispatcher | MCP serialized response cap 1 MiB |
| `superops_tickets_recent` | 1R plus up to 2R per included content ticket | recent page is capped; content tickets capped at 10 | content retrieval only | 63 | per-content char/item caps plus MCP cap |
| `superops_tickets_query`, `superops_tickets_created_between`, `superops_tickets_report` | sequential R pages | bounded by `maxPages`, `maxRecords`, and execution budget | aggregate/report only | `3 * fetchedPages` | max records/pages plus MCP cap |
| `superops_tickets_get` | 1R | none | same read is retrieval | 3 | MCP serialized response cap 1 MiB |
| `superops_tickets_get_by_number` | up to 2R | display lookup then internal read | same read is retrieval | 6 | MCP serialized response cap 1 MiB |
| `superops_tickets_get_safe_by_number` | up to 4R | metadata plus optional conversations/notes | safe content retrieval | 12 | per-item and total char caps plus MCP cap |
| `superops_tickets_field_options` | 1R | selected field list | metadata validation | 3 | MCP serialized response cap 1 MiB |
| `superops_tickets_conversation_list` | 1R | bounded by SuperOps response and MCP cap | none | 3 | MCP serialized response cap 1 MiB |
| `superops_tickets_notes_list` | 1R | bounded by SuperOps response and MCP cap | none | 3 | MCP serialized response cap 1 MiB |
| `superops_tickets_triage_snapshot` | 1R list plus up to 2R per candidate | candidate count and per-ticket content caps | read-only evidence | `3 * (1 + 2 * candidates)` | per-ticket content caps plus MCP cap |
| `superops_tickets_create` | 1W plus optional 1R read-back when response has ticket ID | none | ticket read-back when `verify` is not false | 4 | created ticket plus compact verification, MCP cap |
| `superops_tickets_update` | 0-1R metadata option lookup plus 1W plus optional 1R read-back | option lookup only for validated dynamic fields | scalar field read-back when `verify` is not false | 7 | update result plus compact verification, MCP cap |
| `superops_tickets_resolve_full` | lookup/metadata/options reads, optional 1W note, 1W update, optional ticket/notes verification reads | no pagination beyond lookup helpers | final state and optional note ID verification unless `verify=false` | bounded by selected fields; at most two writes | compact result, exact write count, MCP cap |
| `superops_tickets_add_note` | 1W plus optional 1R notes read-back | none | returned note ID checked when `verify` is not false | 4 | note ID/privacy metadata only, MCP cap |
| `superops_tickets_log_time` | 1W | none | no bounded worklog read-back exists; response states this | 1 | worklog mutation result plus non-verification reason, MCP cap |
| `superops_tickets_apply_triage_plan` | durable per-item units | stops before unsafe unit; resumes by ledger | mandatory read-back/dedupe/stale verification according to action | max 37 counted SuperOps calls per default invocation | compact results for every expected item plus MCP cap |

### Retry telemetry fields

Read retry diagnostics now include `source`, `retryAfterSupplied`, `suppliedDelayMs`, `parsedDelayMs`, `cappedDelayMs`, `actualDelayMs`, `attempt`, endpoint, GraphQL operation type/name, invocation ID, operation ID, and item key when present. Durable rate-limit state records the same delay taxonomy plus attempts, first-throttled time, scheduled time, actual observed wait from the prior schedule, total retry duration, elapsed time, continuation flag, mutation operation name, endpoint marker, write truth, and final result.

### Synchronous mutation contract

Every synchronous write response, including rejected and ambiguous failures, reports write-attempt truth, `writeMayHaveSucceeded`, reliable-response state, replay safety, classification, final outcome, verification state, partial-write truth, and write count. Direct ticket and alert writes perform read-back verification where a bounded final-state target exists and do not report clean success when that verification fails or is inconclusive. `superops_tickets_log_time` and `superops_custom_mutation` explicitly report why verification is not locally derivable.

### Repository milestone evidence

This document records the current repair-cycle implementation and gate commands, but it is not historical proof that every earlier milestone was separately reviewed, materially committed, and continued. That proof can only come from repository history and external CI/audit records. This repair cycle therefore documents the limitation rather than overstating progress-note evidence as historical proof.
