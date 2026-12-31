# Email triage trigger — Git deployment

## 31 December 2026 · Overlapping operations and validation failures

The previous trigger at 7caaf00 had module SHA-256
80bce60cf4f761e864dcf4f77bbd4129a1c5e82ba84fd588ea2f08f36c9107cc.

An Agent can report a successful handoff while the approved operation is
still finishing its private note or status change. The queue check excludes
the exact operation members before sizing a burst. The private query
observation freezes the remaining numbers, immutable IDs and creation
times. MCP returns only that agreed selection. A write lease also rejects
a claim on another operation's ticket. A query alone reserves no tickets.
The original operation can continue through its existing checkpoints.

On a mixed validation failure, the Agent can still prepare one fresh
proposal for the valid subset before any intent or apply. If it stops
instead, the coordinator can mark individual candidates for the existing
one-ticket queue review. This requires a complete matching query and
read-only preparation, a validated dry run per eligible identity, an
explicit unattempted outcome and a guarded first attempt with no intent,
write check, admission, operation or denial. The coordinator revokes the
original attempt and retains its failure and missing telemetry. Only the
matching candidate can pass that specific fence. Client failures, unknown
outcomes and overlapping incidents stay protected. Historical failures
without the private evidence are ineligible.

The existing queue review still requires an untouched, unassigned and
unanswered email, no notes, fresh checks and a single-use claim. It only
allows classification and a private note in New Calls. The normal policy
continues to govern the first pass. No new schedules or credentials are
needed. Both Workers can roll out separately. Older observations cannot
grant recovery.

The rolling 80-ticket test now also leaves earlier operations visible for
190 seconds after each handoff. These are scheduling simulations. The
MCP integration test drives the coordinator with synthetic query and
preparation results. Neither test measures production throughput.

## 30 December 2026 · Arrivals during a burst

The previous trigger at b02be82 had module SHA-256
a7c89e0bfd54ca06b970385ff1a8ac848f2d4da7d4de62d0dd7bbe442c9c2ff6.

The original 80-ticket test started with the entire list visible. When
notifications arrived during active runs, an overlapping lookback could
park part of an undispatched remainder for manual attention. That prevented
the next split. A later notification could also overtake an older window
while the older tickets were still being imported.

Mark a split remainder explicitly in the existing hold. Preserve overlapping
queued mail until that remainder gets its first turn. The flag survives a
restart only for an exact, unattempted interval. Normal retry, attention and
lease checks still apply. When finishing a run, reserve the next ordinary
window if it is waiting for ingestion and has priority. Keep its existing
deadline, cooldown, rate limits and any earlier deferred work.

The rolling arrival test uses synthetic tickets, advancing the clock through
notifications, alarms and successful callbacks. A separate offline replay
used the timing of 80 arrivals, with simulated visibility and successful
callbacks. In the first scenario the previous module selected 75 distinct
tickets and sent up to ten together. The updated module selected 80 once
each in 29 runs of up to three. All 19 timing variations selected 80 once
each. This measures dispatch coverage only. In the first scenario 37 tickets
waited longer than ten minutes for dispatch. A real run can still fail,
take longer or require protected manual review.

## 30 December 2026 · Busy queue checks

The previous trigger at 726bda3 had module SHA-256
1d74509cddbec8b467734f95010ad8d004b9a55860fe5be981a46ee2ba60f405.

Five queue or marker reads ran out of time despite eventual upstream success.
The binding allows 7.25 seconds for each single-submission 6.5 second read.
An unavailable or throttled listing still cannot supply counts, start queue
recovery or prove absence. Keep unexpired markers with their original check
times across that interruption. A later complete list must match identity,
creation, revision and untouched status before reuse. The usual live checks
remain mandatory before catch-up.

## 30 December 2026 · Mail bursts

The previous trigger at 839b233 had module SHA-256
b2322f3ca11e3f61cf2c2e71259e9c0f5493dc1be222beb98267c8368827a3c4.

The December burst produced up to 18 candidates per search. The evidence
reader could use its ordinary subrequest allowance on dispatcher receipts,
checkpoints and polls before a second or third ticket was complete. The
trigger now requests one immutable ID per evidence call, sequentially, and
keeps one combined preparation, reviewed apply and callback.

With TRIAGE_BURST_SPLIT_ENABLED a complete queue check can divide a fresh
window at the first timestamp after up to three matches. Tickets with equal
timestamps stay together. One exact remainder is retained in the existing
durable queue before the first dispatch. The queue is read again on promotion.
Both intervals are half open and cannot expand into one another on an empty
result. Already dispatched work, operator targets and known retries stay fixed.
Missing inventory or a full hold queue preserves the normal bounded Agent
path. No extra concurrent Agent, schedule, status or permission is introduced.
The queue_check_split event records the observed count and prefix size.
An accepted start or evidence read alone cannot prove a completed ticket.

When more than nine older tickets exceed the three-note allowance, use the
next existing minute tick until the review catches up. Prioritise the second
absence check for unchanged revisions. Preserve the hour limit, three reads
per tick, original retry delays and separate unchecked count. A throttle or
read error prevents early recovery.

To stop new splits, disable TRIAGE_BURST_SPLIT_ENABLED through Git. Existing
held work retains its original intervals. Preserve coordinator storage and let
in-flight operations finish. Verify health, both inbox sweeps, callback
counts, operation results and actual notes independently.

## 27 December 2026 · Delayed mail and missed-ticket recovery

The previous trigger module at 0e4c59a had SHA-256
fe6d87d3e6bb601f82c9b00924a8c9098f4444a6b7078f1d03d65be2c391f829.
The current module digest is recorded below and in verify.mjs. Deploy MCP
cdb3c74 first. An older reader supplies neither the untouched flag nor
evidence of an empty note list, so it cannot admit a recovery.

The first search still starts one minute before notification. If the existing
two-minute follow-up is empty or all its matches are marked, the coordinator
also checks the older part of the same complete list. The limit is 30 minutes
before notification (TRIAGE_DELAYED_EMAIL_LOOKBACK_SECONDS). Only one
eligible ticket can be selected. The Agent receives the exact creation
millisecond and the one allowed display number. Ordinary fast search,
manual recovery, prior attempts and the two mailbox subscriptions retain
their existing boundaries.

The same maintenance pass checks the full email queue approximately every
five minutes. At ten minutes of age, a ticket can enter recovery even if its
notification never arrived. The oldest eligible ticket takes one turn when
the coordinator is idle. Fresh notifications take priority. Each review reads
at most three note lists. A partial review due solely to that limit can send
a freshly checked ticket for revalidation. Any failed read defers admission.
After two consecutive negative checks the result stays visible and can be
reused for up to an hour, as can a positive. A changed revision invalidates
the entry. A missing revision cannot be reused. Counts, the oldest check time
and the aggregate recovery state are in coordinator.queueReview.

Both routes require a unique timestamp, unchanged creation revision,
unassigned and unanswered EMAIL in New Calls, no notes of any kind, and
no known operation, conflicting hold or ambiguous coverage. A prior matching
candidate blocks recovery except for the verified validation case above.
The queue and notes must pass again at dispatch. The write lease
checks the observed singleton query and MCP proof of the same immutable ID,
the initial revision and a verified leave-only plan. Normal private note,
concurrency, client and operation guards still apply. No automatic resolution
or customer reply is permitted on this path. A saved operation can continue
through its own guarded checkpoints.

Each recovery claim is saved before the Agent request. A lost acknowledgement
cannot start a second Agent. The eligible age limit is 72 hours. A full
256-claim set, exhausted lease coverage, or older ticket requires review.
Claims age out after the creation window closes. A stopped check or an
accepted run is insufficient evidence of a note. Inspect the private summary
and the exact operation if one was handed off.

Set TRIAGE_QUEUE_RECOVERY_ENABLED to false through Git to stop new recovery
admissions while retaining the queue check, monitor and cache. Let accepted
work settle before reverting the lease changes. Validate both test suites,
the Miniflare maintenance test and the module digest before publishing.

## 24 December 2026 · Client checks during preparation

The previous module at 7d45ced had SHA-256
113e476370460bf67471a0c2be49fa12b2da6b268835d5d1f50635c02dba84a8.
The current digest is recorded below and checked in verify.mjs. The agent input
now spells out the exact frozen client name requirement for assigned tickets.
An omitted expectedClient can use the existing single correction allowance
only from the original evidence. Supplied values and timestamps stay frozen.

The private preparation observer accepts one of four fixed client issue codes
for an unavailable single-ticket preparation. No client value is accepted.
An issue stays tied to the ticket, invocation and attempt. A replacement
preparation invalidates the previous observation. No diagnostic grants a write.

The first validation retry is unchanged. If the agent then reports an empty
search, the existing delayed follow-up can use the private list in one further
case. Both attempts must be guarded assessments of the same original window.
The server must have observed a blocked client check and a matching first
callback with no write attempted. An empty complete queue in the delayed
window ends the search while keeping the original ticket failure visible.
Even one matching email goes to the ordinary agent. A pending read, an
unknown guard, a write or an intent rules out this shortcut.

## 24 December 2026 · Queue checks and retained retries

The reviewed production module at e24350f had SHA-256
1b0b96a11ac89bdce03947825a07d8f4ecb2502f46887dd6f67bc425a25b04ce.
The current digest is checked in verify.mjs and recorded below. MCP commit
4abebcf supplies the private TriageQueueReader binding. The same two Inboxes,
minute maintenance trigger, coordinator, Agent, query policy and apply guards
remain in use. No new public route or scheduled task was added.

With TRIAGE_QUEUE_CHECK_ENABLED, a new email window first gets a bounded
New Calls list through the private MCP. A matching email goes to the existing
Agent. A complete empty window gets one delayed read after two minutes to allow
for ingestion. The existing five-minute recovery lookback respects prior
holds. An undispatched window can include another minute plus the configured
grace only when there has been no intervening mail or conflicting work.
On a repeat, up to two private markers may rule out already triaged work.
An incomplete or unavailable response falls back to the Agent. An explicit
throttle delays the search and preserves the original batch. The service
cannot supply evidence or authorize a plan. Named replays, pending reads,
pending writes and ambiguous work never qualify for suppression. The usual retry
path requires a proven empty Agent snapshot. The additional client case above
checks for an empty window only after the normal retry has finished.
The Agent input clarifies reporter field names and indices without weakening
validation. A successful check has no Agent run or result callback.

The durable queue holds up to eight independent windows, ordered by due time.
Each keeps its exact scope, trigger, attempt and retry count. Normal fresh
work gets priority until a retry is a minute overdue. At capacity a current
retry stays pending while new mail waits. Existing holds retain their place.
Health reports reconciliationHoldCount. The queue_check_* events distinguish
deferred, empty, marked, match, unavailable and throttled decisions.

With TRIAGE_QUEUE_REVIEW_ENABLED, the same maintenance tick checks New Calls
about every five minutes, separately from dispatch. Email tickets at least
ten minutes old are checked for a private summary. Each pass requests at most
three notes, rotating unverified tickets and reusing positive checks only
for unchanged revisions for less than an hour. The private cache is limited
to one page and contains no note text. Health exposes aggregate queueReview
counts only. A partial or failed check cannot establish a clear queue.
The review cannot start an Agent or change a ticket. The Site gets individual
ticket details through the viewer's read-only SuperOps access.

Check npm test, npm run build and git diff --check before publishing via Git.
To disable either check, turn off its flag through Git. To roll back code,
allow all retained windows to drain first. Preserve the named service in
the MCP until the trigger release no longer references it.

## Earlier releases

23 December 2026, two support Inboxes. The live module before this change
matched the Git source at 2e66dea (SHA-256
6c19d7804be2d196dbc453027afaa230ba1a4b0a9f0d540998d76021f7715934).
The current reviewed digest is recorded below and checked by `verify.mjs`.
The original subscription and sweep cursor remain in place. The additional
`GRAPH_TASKGROUP_MAILBOX_UPN` uses a separate subscription and cursor in the
same coordinator. The existing minute cron maintains both, and reads only message
IDs and timestamps from each Inbox. A failed read never advances that Inbox's
cursor. The first Task Group sweep uses the normal two-minute overlap.
Each webhook must match the shared client state and an active subscription ID.
Removal and reauthorization events are handled for that subscription at the next
maintenance tick. Neither creates a ticket batch. Both mailboxes use the same
bounded EMAIL search, Agent, retry rules and write guards. No history is replayed.

`/health` exposes timing and error status under `coordinator.mailboxes.primary`
(CompuTask) and `secondary` (Task Group), without message or subscription IDs.
The original top-level coordinator sweep fields describe CompuTask. A failed
combined sweep can still include accepted mail for the healthy Inbox. A partial
page is flagged. No more than the configured limit is requested per Inbox.
Inspect both subscriptions and both fresh sweep timestamps after publishing.
The synthetic mailbox tests exercise migration, notification deduplication,
busy queues, denied reads, separate renewal and recovery, and disabled mode.

20 October 2026 pre-write reassessment: `triage-prewrite-reassessment-v1`
allows at most two fresh assessments within one immutable ten-minute deadline
after a correlated provider `run_failed`. Eligibility requires a complete frozen
query, a server-observed ready preparation covering that set, and positive
assessment-only tracking across every attempt. Any intent, write check, operation
reference, pending read, unsafe callback, known denial or unknown work blocks it.
The old attempt is revoked before scheduling. The MCP retains the original
candidate-query receipt and uses a separate evidence checkpoint for each
assessment generation; retries inside a generation keep their exact receipts.
The Agent must re-read notes and ticket state, protect staff edits, rebuild a new
plan and obtain normal action review. Existing subset ledgers/continuations retain
precedence for work that already wrote. Legacy leases are not upgraded into proof.
`TRIAGE_PREWRITE_REASSESSMENT_ENABLED=false` disables this path. Health advertises
the effective flag, protocol, two-retry cap and fixed deadline. No historical
quarantine is automatically replayed, and no root cause is inferred from recovery.

18 October 2026 subset recovery: `triage-subset-operations-v1` separates the
parent trigger correlation from deterministic, disjoint approved child operations.
The private MCP binding registers candidate membership against the frozen query;
overlapping subsets and changed approved input remain rejected. Retry leases keep
the original candidate fence and operation references. Before returning evidence,
the coordinator independently reads the linked ledgers and identifies verified
completed tickets so they cannot receive another triage note. A missing callback
can recover verified subset progress and retry unfinished original candidates;
unsettled intent, denial, unknown operations and ambiguous writes remain fenced.
Protocol negotiation preserves compatibility during Git deployment ordering.
The MCP resumes frozen evidence from the original dispatcher receipts for at most
15 minutes. Apply and continuation retain fresh concurrency, dedupe and final
verification reads. No ticket bodies are added to coordinator or operation state.
The new `subset-checks.mjs` harness covers mixed subset completion and lost callbacks.

11 October 2026 prevention rollout: the start guard accepts an optional
preparation invocation ID and invalidates the preceding preparation outcome
before the new tool executes. The internal preparation observer accepts only
typed, content-free states for that exact invocation and the frozen query set.
Lost, late, conflicting or unavailable observations cannot replace a newer result.
After provider termination, a confirmed preparation validation failure with no
intent, operation, write check or ambiguity is reported using canonical enums,
even when the Agent callback is missing. The old attempt is revoked and the
original attention fence is retained. This reports failure; it creates no new
retry, approval, mutation or automatic construction-recovery path. Legacy MCP
calls remain compatible while the receiver is deployed before the MCP sender.

11 October 2026: generated run input checks each preparation action's immutable
ID and exposed schema before both permitted calls. Legacy schemas still require
the display number; current preparation can derive an omission by canonical ID
inside the fixed candidate set. Callback stage/reason enums are generated
from the Reporter contract; a preparation error uses coarse `validation` and
retains `plan_validation_failed` only in safe cause diagnostics. Required fields,
immutable identities, stale checks, approval and the one-correction limit remain.
Sam-only MCP construction recovery requires an inspected complete workflow with
only the three successful read actions, one or two schema-rejected preparation
calls and a schema-rejected callback. Independent complete captures, a guarded
completed single-ticket query, no intent/write/operation/ambiguity, an expired or
revoked old attempt and a fresh matching provider completion are mandatory.
The Reporter schema/parser also accept only the fourteen fixed `operationStore.*`
labels emitted by the MCP; arbitrary dotted names and content remain rejected.
Preview changes no state. Scheduling preserves the original attention fence and
exact time window, revokes the old attempt, and creates one fresh normally reviewed
ticket run. Every operator recovery type now participates in durable replay dedupe.
See `../../docs/triage-construction-failure-2026-10-11.md`.

10 October 2026: startup recovery distinguishes `dispatch_failed` from generic
`run_failed`. Guarded untouched dispatch failures get two bounded attempts (30s,
60s) under the original ten-minute deadline. Each correlated MCP call persists
an independent work-start marker before execution. Generic failures need a
complete inspected workflow, Sam-only recovery preview, independent capture and
lease checks, and one exact-ticket run through normal action review. Legacy
accepted records without attempt numbers or URLs use the stored provider run
ID for a fresh lookup; the provider must return that exact ID and inspected
conversation before recovery. New records persist the attempt and URLs. Refused
Sam-only previews expose fixed prerequisite names without run IDs or content.
Read-only previews can inspect a failed run while unrelated work is active;
scheduling still requires an idle coordinator. Denials and
possible writes stay fenced. The paused monitor stays paused. See
`../../docs/triage-startup-recovery-plan-2026-10-10.md`.

9 October 2026: pending first-query recovery now receives independent,
content-free MCP observations. A missing callback can resume only the exact
read-only window after provider completion and old-lease revocation, before the
fixed deadline/retry cap, with no apply intent, write check or operation. The
Reporter schema/parser share the bounded internal journal-label/status contract.
Rejected callbacks retain fixed validation field paths only. Sam-only MCP admin
recovery of historical first-read-only runs preserves receipt identity and all
attention fences. See `../../docs/triage-pending-read-release-2026-10-09.md`.

8 October automatic-run validation: ticket 63883 completed through the original
durable operation, and a fresh read confirmed all four approved classification
fields and exactly one private triage note. A later overlap run reported that
verified existing-note skip as `completed` instead of `skipped`, so the strict
callback classifier scheduled unnecessary retries. The classifier now accepts
either label only with the same evidence-recovery tool, current note check,
verification-read counts, complete accounting and absence of failure/ambiguity.
Missing proof still cannot complete. The Agent prompt explicitly separates the
`ticketsCompleted` count from the `skipped` outcome and retains pending-read
diagnostics from every returned text block. Two actual-module regressions cover
the observed shape and the rejected missing-proof variants.

8 October 2026: the MCP records content-free exact-window query candidates and
associates the approved operation owner through its existing internal write-lease
check. The coordinator reads only that owner's correlated operation through the
existing `SUPEROPS_OPERATION_LEDGER` namespace. Verified durable completion can
recover a missing callback; an acknowledged scheduled continuation is a handoff,
not final ticket completion. Unseen/deferred candidates, unscheduled operations
and ambiguous writes cannot be converted into success or replayed. No public
internal endpoint, new namespace or migration is introduced.

An expired Agent cannot renew its write permission. An internal MCP continuation
may finish only a currently claimed item of the same approved, unrevoked,
unexpired operation; the original Agent deadline remains unchanged. Empty or
reversed created-time windows stop before dispatch. The additive callback status
`retryable_read_pending` resumes a server-owned durable read without asserting a
SuperOps throttle or setting the shared throttle gate. Refresh the Reporter's
action catalogue and publish the canonical Agent instructions with this release.
See `../../docs/triage-recovery-release-2026-10-08.md` for the eleven-issue record.

5 October 2026: accepted runs persist their original trigger URL and every
status-poll branch uses it. `WORKSPACE_AGENT_LEGACY_TRIGGER_URL` identifies the
old channel for accepted records written before URL persistence existed. Fresh
dispatches use `WORKSPACE_AGENT_TRIGGER_URL`; never remove the legacy fallback
until old accepted records have drained. Stored polling endpoints are restricted
to the exact HTTPS Workspace Agents route on api.chatgpt.com. No scopes, leases,
attention fences or mutation retry rules are reset during a channel cutover.

4 October 2026: terminal durable operations are classified independently of
callback failureStage. CompletedWithFailures/Failed/Cancelled are fenced even
when replaySafe is true; they cannot be repaired under the same operation ID.
Result and transport retries stop at the configured cap, including restored
retry state. Existing uncertain scopes and active leases remain protected.
The dispatch prompt requires contract 2026-10-04.1 and read-only preparation
before the diagnostic intent and one separately reviewed apply. Canonical Agent
instructions are in `../../agent/superops-triage-instructions.md`; Builder and
API-channel readback must be checked separately at release.

This is the canonical deployment folder for the existing support-triage-trigger
Worker. The initial JavaScript module is byte-for-byte production version
8bcfcc94-ec82-44db-8715-4c276817fc12, SHA-256
c902b1914961653c3567e0695a5f0c3badffa916c753055e93f8f170db4a8f4b.
It is a preserved compiled baseline, not a claim that the older local TypeScript
projects match production. no_bundle preserves that baseline at upload.

Private Workspace Agent capture, 26 September 2026: each dispatched prompt's
exact JSON request body (excluding Authorization) and each accepted
`triage_apply_intent_report` payload are stored in a separate SQLite table in
the existing coordinator DO, never in `/history` or ordinary logs. Both expire
after seven days; trigger capture is bounded to 256 KiB per record and 256 MiB
total. Retrieve one exact run with the bearer-protected
`/admin/agent-capture?triggerId=...&attempt=...` endpoint, or use the equally
bounded `batchSequence` lookup when public dispatch history provides the batch
number but intentionally omits the opaque trigger UUID. Sequence lookup remains
behind the distinct capture-read bearer token and returns at most one matching
run; missing or ambiguous matches fail closed. Provision the distinct
`TRIAGE_CAPTURE_READ_TOKEN` as a Worker secret outside Git before deployment;
capture remains off until that secret exists, and `/health` reports only its
enabled boolean. Do not reuse the history-reset or replay token. The MCP-side captures of each
correlated SuperOps tool call and returned result are stored separately by the
SO MCP and retrieved through its Sam-only Cloudflare Access admin route.

The pre-apply report is logging only and does not approve or bypass tool review.
Missing/corrupt/over-limit captures are marked incomplete or returned as
bounded failure metadata. This captures only the integration-visible request
and tool traffic; it cannot expose hidden OpenAI system context or internal
auto-review rationale.

Protected capture lookup, 26 September 2026: the same bearer-protected route
also accepts one numeric `batchSequence` plus `attempt` when the opaque trigger
UUID is absent from public history. The Durable Object performs a bounded,
parameterized lookup across unexpired capture and capture-failure rows; it
returns a result only for exactly one matching trigger and fails closed for
missing or ambiguous matches. Public `/history` remains unchanged and does not
expose trigger UUIDs or capture contents.

Reviewed reconciliation, 24 September 2026: the recorded-callback retry-drain
branch now proceeds after a terminal run instead of fabricating a missing
callback. Terminal retry runs also bypass stale-run recovery, because their
callback already selected the safe recovery path. The awaiting-result watchdog,
ambiguous-write protections, active-run exclusion and immutable window remain.
Current module SHA-256:
f4f3fcd7a4c2b1326e81fcef6ac1e22e7b93b6929d4aa7bf6f03d9b9d3641ed8.
`recovery-checks.mjs` exercises the actual module with synthetic storage/Agent
responses; no production test endpoint is introduced. Revert this reviewed
commit through Git for rollback. Existing attention records are not cleared.

Empty-query ingestion handoff, 21 October 2026: when the existing one-shot
empty-result recovery authorises a wider email creation window, the new attempt
must collect its own candidate snapshot instead of inheriting the old empty
list. This requires a completed, server-observed empty query and no possible
write, preparation, unsettled intent, pending receipt or operation in any prior
attempt. The original lease and recovery deadlines remain intact. Exact scope
checks still apply, and the new query freezes its candidates before any subset
can be authorised. Normal retries, named-ticket replays and runs with possible
writes keep their existing snapshots. Deployment does not reopen historical
quarantines or replay old writes.

Confirmed failed-read recovery, 11 October 2026: a terminal read callback now
uses the MCP's private exact-receipt observation and enforced start/write guards
to renew only eligible failed reads before preparation or possible writes. Two
recovery attempts retain their original deadline and scope; persistent faults
stop with attention. Failed queries do not trigger empty-window widening.
Historical 401 recovery is Sam-only, independently corroborates all retained
read attempts and schedules one exact ticket through normal review. Generic
provider run_failed still requires inspected startup proof; it is not inferred
from empty captures. See ../../docs/triage-read-failure-recovery.md.

Timing instrumentation, 27 September 2026: the existing pre-apply report emits
content-free `received` and `response_ready` markers to the private Tail Worker.
These bracket report persistence without another Agent tool roundtrip or
SuperOps call. Response-ready means the server is returning a response, not
proof the Agent received it. No capture payload, note or credential is logged.
See `../../docs/triage-tool-timing.md` for correlation and limitations.

Intent-receipt correction, 27 September 2026: the five-email run recorded intent,
then submitted another intent report and stopped without a correlated apply
invocation. The conversation described a missing operation result, but the
underlying review reason was not visible. The reporter now explicitly returns
a diagnostic-only receipt, never an operation result or authorization. The
trigger instructions distinguish the two calls and prohibit re-reporting merely
to obtain an operation ID. This does not establish whether any earlier apply
ran; actual missing/ambiguous results and observed denials still stop replay.
Specific bounded capture failure codes are retained in timing diagnostics.
No extra SuperOps call, queue reset, capture overwrite or safety override is
introduced. Existing queue-isolation regressions retain the failed scope while
proving that later disjoint notifications dispatch.

Queue isolation, 27 September 2026: a needs-attention scope is no longer
represented as a fake queued notification, and scope-less lifecycle recovery
cannot set a global queue fence. Legacy attention-only sentinels are cleared
on the next coordinator intake/alarm even when a stale reason label exists but
no notification window/scope does; the underlying failed scope stays durable.
Disjoint email work is promoted ahead of delayed retry windows; exact
overlapping prefixes stay fenced, and eligible suffixes may proceed. A retry
whose Agent run is still active continues to hold the single-run lease until
terminal status is confirmed. One automatic reconciliation retry is retained;
if that slot is already occupied, additional failed scopes become
needs-attention records rather than blocking fresh work or being merged into a
wider replay. Provider-wide rate-limit Retry-After gates remain respected.

Live-test prompt correction, 27 September 2026: targeted input now distinguishes
explicit null classification from omitted/unknown data so the Agent need not
repeat a successful canonical read merely to confirm null. The bounded options
lookup, frozen updatedTime and mandatory MCP pre-write stale check remain.
Meaningful technical test cases use evidence-based technical classification,
not a historical General Admin test special case. Agent Builder edits and
independent verification are recorded in the accompanying test-correction doc.

Overlapping attention windows, 24 September 2026: an undispatched email window
can now retain its protected prefix and release only the suffix after every
overlapping attention fence. This addresses the 62890/62891 failure sequence:
an uncertain update for the earlier ticket must not swallow the later ticket's
window just because its lookback overlaps. The original upper bound and due time
are retained (normal dispatch-time end clamping still applies). The existing
single-run gate, rate-limit gate, stale checks and mutation safeguards remain.
Accepted/frozen scopes are never automatically clipped or replayed. Empty-result
recovery cannot widen a released suffix back into a hold.

Operator-controlled single-ticket replay, 25 September 2026: `POST /admin/replay`
is a separate, bearer-token-protected recovery path for one ticket from a
recorded `orphan_recovered` event whose Agent run is confirmed `failed` and
whose result callback is missing. The caller must provide the exact
`sourceEventId`, one display `ticketNumber`, and `confirmNoMcpCalls: true` after
checking MCP/dispatcher logs. The Worker requires no active Agent, no
rate-limit or reconciliation hold, the exact matching attention fence, and
either no queued work or a queue explicitly blocked by attention. An explicitly
blocked queue is preserved untouched while the one-ticket replay runs. The
Worker records the replay request, preserves every attention fence, rejects a
duplicate request for that event/ticket, and constrains the Agent prompt and
candidate application to that ticket only. A later failure remains fenced; it
is not automatically replayed. Replays never widen the original time window,
clear history, or bypass stale checks, deduplication, verification, or write
safeguards.

Configure the distinct `TRIAGE_REPLAY_ADMIN_TOKEN` as a Worker secret outside
Git before using this endpoint. Do not reuse `TRIAGE_HISTORY_RESET_TOKEN` or
commit the replay token. The history reset credential remains limited to its
existing reset route.

`TRIAGE_ATTENTION_TAIL_ISOLATION_ENABLED=true` enables this behavior; set it false
and push through Git to restore whole-window parking. No state migration or
hold clearing is needed. Old aggregated parked windows remain conservative
fences: their gaps and already-parked tickets are NOT automatically released.
For a new time-bounded email window, opaque legacy/full-queue fences no longer
block every later ticket: the Worker uses the durable original notification
window as the quarantine boundary and releases only a strictly later suffix.
If no exact time-bounded fence exists, the incident timestamp is the fallback
cutoff; if that timestamp is missing, the current queue-evaluation time is used.
Fully covered windows remain parked, and prefixes before the final known fence
remain held for reconciliation. This prevents one ambiguous ticket from
starving unrelated later email while never replaying its frozen scope.
History records `attention_prefix_parked` and `attention_tail_released` with
their exact half-open scopes. Original arrival events remain in history; when
a fence ends after the original arrival, the released window starts at that
fence boundary, not at a newly received email.

Failure diagnostics guidance now distinguishes an observed reason for not
attempting apply from the generic `apply_not_attempted` outcome. Failed-tool
telemetry must be reported instead of the last successful call; unknown reasons
remain explicitly unknown. This does not authorize any safety-gate override.
The one options lookup must cover required closure fields when an evidence-
supported resolve is under consideration, before spending that lookup on other
missing classifications. Leave actions do not require closure-only fields.

The five-email test exposed a second defect: the one-second maximum debounce
gave later coalesced notifications less than their configured ingestion grace.
Fast mode now coalesces for at most 30 seconds, plus 15 seconds ingestion grace.
An isolated notification still dispatches after 16 seconds. Notifications too
late for that bounded deadline go into the existing next-window queue; they
cannot indefinitely postpone the first batch or widen a frozen run. This is a
bounded ingestion allowance, not a guarantee against arbitrary upstream delays.
Regression tests include the exact final-arrival timing, sustained arrivals,
and notifications received during a frozen run.

The callback parser and published tool schema now accept the MCP's bounded
dispatcher telemetry: dispatcherPoll, provider, timing, host-only endpoint,
receipt ID/state, separate dispatcher/upstream HTTP statuses, and structured
attempt diagnostics including GraphQL codes and field paths. Diagnostic
retrieval failures are reported as their own bounded category. Unknown keys,
headers, bodies, URLs, and malformed values remain rejected. Dispatcher polls
are transport coordination, not additional SuperOps calls; receipt-level
upstream accounting remains authoritative. Refresh Triage Result Reporter v2
in ChatGPT after this Git deployment so its cached schema includes the additive
fields.

Safety/access denials (risk_gate, unacceptable_risk, apply_rejected,
permission_denied, access_denied) are terminal even when read-only telemetry
exists. Their exact scope is retained for human reconciliation; it is not
automatically replayed or widened. Persisted retries from an older version are
fenced after their accepted run drains. Disjoint new email windows can proceed.
Regression tests cover each denial, active-run draining, stored retry migration,
attention persistence and a subsequent unrelated email. No risk gate or mutation
safeguard is weakened.

Cloudflare Git build uses computask/superops-mcp, main, root /:

The existing Worker was connected to this repository on 23 September 2026,
reusing the existing superops-mcp build token. No new token or permissions were
created. The first post-connection push starts the Git-managed restart.

- Build: npm --prefix workers/support-triage-trigger test && npm --prefix workers/support-triage-trigger run build
- Deployment: commit and push to main; the existing Cloudflare Git-connected
  production build publishes the change. Do not deploy this Worker with Wrangler.
- Preview builds disabled: no second live mailbox consumer.
- Only change this folder for trigger-only updates. The root MCP configuration
  still targets superops-mcp and never this Worker.

All existing non-secret settings are declared explicitly. The enable flag is
true for the authorized restart; set it false in Git and push for a controlled
pause. Revert a reviewed commit through Git for rollback, never restore an older
unverified local folder. Secret values are inherited from the existing Worker.
The same Durable Object, namespace, migration and state are retained. Source
backups do not back up its live SQLite database.

The one-minute cron maintains Graph subscriptions and bounded fallback discovery.
New-mail Graph notifications remain the primary trigger. The queue review is
read-only. This Worker consumes no email bodies and sends no requests directly
to SuperOps. The MCP remains the mutation authority.

Automatic run expiry now uses independent MCP-enforced write leases. Before
releasing an expired run, the coordinator requires a live write-guard capability
handshake, persists revocation, and retains the exact old EMAIL scope for
reconciliation. It promotes only disjoint queued work and never replays an
accepted mutation. See ../../docs/triage-run-expiry.md for the authenticated
preview/recovery control, deployment ordering and rollback requirements.

Reviewed delay repair, 11 October 2026: before starting a recovery Agent, the
coordinator checks the original pending read through the existing private MCP
ledger binding. Pending/unavailable receipts wait under their original deadline
without spending another Agent attempt; only a validated succeeded receipt
releases that wait. A server-observed completed query rejects an older zero-work
pending callback with a correction for the same attempt. That rejection does
not renew the attempt deadline or authorize a mutation. Later evidence failures
remain reportable and durable operations retain precedence. See
`../../docs/triage-delay-repair-2026-10-11.md` for measured budget regressions,
deployment verification and limits. No configuration, Agent identity, namespace
or shared dispatcher cooldown changes are part of this release.
