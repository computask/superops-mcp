# Queue checks for automated email triage

The support trigger uses the named TriageQueueReader service in this Worker.
The default public handler exposes neither operation. The existing Dispatcher
carries all reads. In env mode, the service requires an enabled MCP and
configured producer. Each read has 6.5 seconds and one submission attempt.
The trigger allows 7.25 seconds for the private binding. A list and three
marker checks have a combined timeout of 29 seconds. A late receipt cannot
establish an empty queue. No new account, data store or credential is required.

The queue read asks for the first 100 New Calls records. It requires a complete
single page with a matching total, validates identity and status, and projects
only EMAIL IDs, numbers and timestamps. Missing fields, unexpected timestamps,
duplicate identities, a further page or a failed request cannot prove absence.
SuperOps can omit zero seconds from a timestamp on an exact minute. The
reader treats HH:mm as HH:mm:00 in UTC for both creation and revision checks.
It still rejects invalid calendar dates, times and unsupported offsets.
The individual marker read checks private TRIAGE SUMMARY headings using the
canonical text helper. No note text leaves this service. Normal private
GraphQL diagnostics retain the existing access and expiry controls.

These checks cannot grant approval, freeze candidates, start writes or settle
a pending operation. The Agent still obtains its own frozen query, rechecks
staff edits and notes, and submits an approved plan under the existing lease.
A disconnected operation-record GET may reopen its object stub once, with the
same operation identity and remaining execution budget. Storage overload,
access denial or an exhausted budget stop this path. An unavailable record
never counts as a successful negative lookup. The existing rate-limit rules
are separate. No mutation acquires an additional attempt.

Verify with npm test, npm run build, git diff --check and
node scripts/triage-queue-binding.checks.mjs. The last command runs local
workerd with an intercepted synthetic Dispatcher. Publish the MCP prerequisite
through Git first. Add the consumer binding only after that release is active.
Roll back the consumer before removing this named export.
