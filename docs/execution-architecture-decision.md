# ADR: Execution Budget, Rate Limits and Operation Ledger

Date: 2026-07-18
Status: implemented for durable apply-triage execution; automatic continuation is disabled by default

## Context

Cloudflare invocation limits are not reset by sleeping inside one Worker invocation. A multi-ticket write can therefore mutate SuperOps and terminate before returning a complete result. SuperOps HTTP 429 and GraphQL throttling are separate upstream conditions. Every retry still consumes Worker time and subrequests.

Official Cloudflare references used for this decision:

- Workflows Workers API: https://developers.cloudflare.com/workflows/build/workers-api/
- Workflows get-started guide: https://developers.cloudflare.com/workflows/get-started/guide/
- Durable Objects overview: https://developers.cloudflare.com/durable-objects/
- Durable Object storage API: https://developers.cloudflare.com/durable-objects/api/storage-api/
- Durable Object alarms: https://developers.cloudflare.com/durable-objects/api/alarms/
- Wrangler configuration: https://developers.cloudflare.com/workers/wrangler/configuration/

## Options considered

| Option | Decision | Reason |
| --- | --- | --- |
| SQLite-backed Durable Object | Selected for the authoritative ledger | Strong per-operation state, owner checks, leases, compact status reads, and no reuse of OAuth KV. |
| Cloudflare Workflows | Selected for delayed continuation | The pinned Wrangler `4.111.0` schema and runtime types support Workflow bindings, `WorkflowEntrypoint`, instance creation, and durable `step.sleepUntil`. |
| Durable Object alarms | Retention, stalled operation recovery and bounded Workflow creation | The ledger can schedule the next Workflow from its own alarm on long delivery chains. Workflows still handle long waits and call the guarded delivery service. |
| Service binding | Selected for immediate fresh-invocation and Workflow delivery | It calls the guarded internal continuation route; it is not an operation authority. |
| Queues, KV, D1, R2 | Rejected for this scope | They add weaker locking or unnecessary operational surface for the current per-operation ledger. |

## Decision

Use `SuperOpsOperationLedger`, a SQLite-backed Durable Object, as the authoritative state for `superops_tickets_apply_triage_plan`. Use `SuperOpsContinuationWorkflow` for waits that must outlive a request. The Workflow persists only compact operation identity, sleeps until the durable eligibility time, records wake telemetry, and calls the guarded internal continuation route. The resumed adapter must claim the persisted item, re-read SuperOps state, and reconcile the checkpoint before any new mutation.

The ledger rejects records over 500 items or 512 KiB, malformed record/item shapes, duplicate expected IDs, unexpected item-state keys, excessive compact results, and prohibited customer-content keys. It stores operation/owner hashes, expected item IDs, mutation type, reliable-response and observed-result state, canonical target hashes, normalized note fingerprints, created note IDs, leases, stages, retry metadata, fallback state, compact redacted results, and scheduling/wake telemetry. It never stores note bodies, ticket descriptions, conversation/message bodies, attachment bodies, credentials, tokens, or sensitive headers.

For a `validateClient` failure, the compact result additionally records the bounded approved client-name value when the apply request supplied it, its existing stable fingerprint, the fresh ticket client name/fingerprint, and whether an explicitly supplied target client ID was present. This is failure-only diagnostic metadata; it does not change the validation decision or authorize a write. The record explicitly states that this guard compares client names/hashes, not client IDs. Legacy operation results that retained only `expectedClientHash` reconstruct and expose the hash comparison through `superops_operations_get`, without inventing the missing approved name. These fields inherit the operation's existing owner scope and terminal-record retention.

`superops_operations_get` and `superops_operations_results` are read-only and owner-scoped. New Durable Object records are partitioned by owner hash, and each owner instance maintains an idempotent compact recent-operation index capped at 50 entries; the public recent list returns at most 20 fixed-field redacted summaries. Missing, expired, deleted, malformed, or wrong-owner records are excluded. Existing operation-derived records remain readable by ID for compatibility. There is no public resume or cancel tool.

Direct OAuth ownership remains the stable hash of the authenticated OAuth user. Gateway ownership is derived at the Worker boundary from the normalized SuperOps tenant context plus a non-reversible fingerprint of the presented API credential; raw credentials and bearer values are never placed in the audit context, ledger, index, or public result. Owner-scoped tools fail closed when the Worker has neither a direct OAuth user nor a complete authenticated gateway/env identity. Internal continuation remains separately authenticated by `SUPEROPS_INTERNAL_CONTINUATION_TOKEN` and uses the owner hash already persisted with the operation.

## Checkpoint and idempotency rules

An operation containing every fixed candidate and an initial item state is durable before the first SuperOps read or write. Each claimed item follows the applicable lifecycle:

- Update: `Validated` -> `WriteNotStarted` -> `WriteStarted` -> `FieldsUpdated` -> `Verifying` -> terminal.
- Resolution: `Validated` -> `ResolutionValidated` -> `ResolutionWriteStarted` -> `ResolutionWriteSucceeded` -> `ResolutionVerified` -> optional note stages -> `Verifying` -> terminal.
- Private note: `NoteChecked` -> `NoteWriteStarted` -> `NoteAdded` -> `Verifying` -> terminal.

`WriteStarted`, `ResolutionWriteStarted`, and `NoteWriteStarted` are acknowledged durably before the outbound mutation. A reliable accepted response is checkpointed immediately as `FieldsUpdated`, `ResolutionWriteSucceeded`, or `NoteAdded`; a created note ID is stored with `NoteAdded`. If acknowledgement or response delivery is uncertain after mutation start, the item remains possible-write/ambiguous and is reconciled by read-back. It is never blindly replayed. A reliable response that conclusively proves non-acceptance is checkpointed as `Rejected` with `writeAttempted=true` and `writeMayHaveSucceeded=false` before any continuation is scheduled. For update, resolution, and status mutations, a later invocation re-reads and revalidates before the single bounded recovery retry. Timeout, network, HTTP 5xx, and lost-response failures remain ambiguous and are never replayed merely because an immediate read still shows the old state. Private-note writes have no approved automatic recovery retry: the continuation performs bounded exact private-note fingerprint reads, completes only when the note is observed, and otherwise terminates with `humanReconciliationRequired=true`. A note dedupe read that is rate limited remains a safe pre-write retry; a rate limit or transport failure after `createTicketNote` has started remains an ambiguous write and never authorizes a second note submission.

Approved private-note bodies are encrypted with AES-GCM under key material derived only from the dedicated SUPEROPS_PRIVATE_NOTE_ENCRYPTION_KEY Cloudflare secret and are atomically persisted outside the public operation record. The encryption key must be configured when durable private-note recovery is enabled and must remain distinct from SUPEROPS_INTERNAL_CONTINUATION_TOKEN, which is reserved for internal continuation authentication and service calls. Recovery requires the matching owner, item, and canonical note fingerprint. Public notes are never eligible for recovery, and note plaintext is excluded from operation status, compact results, diagnostics, logs, audit data, and errors.

Terminal items cannot reopen. `writeAttempted` and `writeMayHaveSucceeded` cannot move backwards. Claims require the correct owner and lease ID; expired leases can be reclaimed, while stale claim tokens cannot commit. The default item lease is 180 seconds, while configured request timeout, CPU guard, and invocation duration are 10, 20, and 25 seconds respectively, proving bounded processing beneath the lease.

Resolution fallback or retry is permitted only after a reliable response conclusively proves non-acceptance and stale checks still pass. After a timeout, network failure, HTTP 5xx, or lost response, the adapter reads current state first: a visible target completes without replay, changed `updatedTime` produces a stale outcome, and an unchanged or inconclusive state remains unresolved ambiguity. An unchanged immediate read alone never authorises a second mutation.

## Budget and retry policy

Normal work stops before `subrequestBudget - safetyMargin`; reserved margin is available for authoritative ledger persistence. The client applies a real timeout to every SuperOps request. Timed-out reads may retry within central attempt/duration limits; writes are never centrally retried.

Durable continuation enforces maximum item count per invocation, continuation count, durable retry attempts, total durable retry duration, and single durable wait. It persists first-throttled time, parsed/capped/applied delay, the measured delay observed at the next attempt, accumulated retry duration, next eligibility, and scheduling outcome. Exhaustion is terminal `RateLimitExceeded`. Configured budget exhaustion, platform subrequest-limit signatures, CPU-limit signatures, request timeout, SuperOps throttling, network failure, scheduling failure, and malformed ledger state have distinct stable classes.

## Scheduling and retention

Immediate continuation uses the self service binding only when enabled. Long waits use the Workflow binding and deterministic schedule identity. Workflow creation retries use bounded exponential backoff with a 500 ms cap; exhausted scheduling or Workflow wake delivery terminalizes every unfinished item while retaining possible-write truth. Duplicate or stale deliveries cannot bypass the owner/lease/checkpoint adapter.

`expiresAt` controls terminal-record retention and is restarted for the configured retention duration when an active operation first becomes terminal. Durable Object alarms delete expired terminal records independently of reads and reschedule retained terminal expiry. Non-terminal or ambiguous records are not deleted merely because a read did not occur or the creation-time window elapsed. `maxOperationLifetimeAt` prevents indefinite new work and terminalizes unfinished items without erasing ambiguity evidence.

## Scope consequences

Durable apply-triage is the primary production write path. Direct ticket and alert mutations have conservative synchronous response contracts but no resumable ledger and remain blocked by default. Opaque custom mutation is bounded, non-resumable, and blocked by default. Read tools, durable apply-triage, and operation status remain available under the normal tool policy.

Whole-MCP durable adapters, public resume/cancel tools, and historical assignment/resolution reporting are not implemented.

## Provisioning and rollback

`wrangler.json` pins the project to Wrangler `4.111.0`, declares the Durable Object, self service binding, and `SUPEROPS_CONTINUATION_WORKFLOW`, and keeps both continuation flags false. No production resources were provisioned by this repair.

Deployment is a separately approved resource-changing action. Rollback must first set both continuation flags false. Pending Workflow instances may still deliver, so retain the Worker internal route, service binding, token, Workflow class, and ledger until all pending operations are terminal or explicitly investigated. Do not remove the Durable Object binding or delete records while ambiguity/partial-write evidence remains within retention. Alarms are cleanup-only: they enforce maximum operation lifetime and expire retained terminal records, but never perform SuperOps mutations.
