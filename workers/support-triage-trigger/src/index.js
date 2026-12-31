var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/config.ts
var DEFAULT_DEBOUNCE_SECONDS = 45;
var DEFAULT_MAX_DEBOUNCE_SECONDS = 120;
var DEFAULT_COOLDOWN_SECONDS = 120;
var DEFAULT_FAST_DEBOUNCE_SECONDS = 10;
var DEFAULT_FAST_MAX_DEBOUNCE_SECONDS = 30;
var DEFAULT_FAST_COOLDOWN_SECONDS = 5;
var DEFAULT_FAST_INGESTION_GRACE_SECONDS = 15;
var DEFAULT_FAST_NEW_EMAIL_LOOKBACK_SECONDS = 60;
var DEFAULT_NEW_EMAIL_LOOKBACK_SECONDS = 300;
var DEFAULT_RESULT_WATCHDOG_SECONDS = 30 * 60;
var DEFAULT_RESULT_POLL_DUE_GATING_ENABLED = true;
var DEFAULT_AGENT_TIMING_TELEMETRY_ENABLED = true;
var DEFAULT_STALE_RUN_RECOVERY_ENABLED = true;
var DEFAULT_RECONCILIATION_ELIGIBILITY_SEPARATION_ENABLED = false;
var DEFAULT_ACCEPTED_RUN_MAX_AGE_SECONDS = 60 * 60;
var DEFAULT_RESULT_MAX_RETRIES = 6;
var DEFAULT_RESULT_MAX_RETRY_AFTER_SECONDS = 24 * 60 * 60;
var DEFAULT_GRAPH_SWEEP_ENABLED = false;
var DEFAULT_GRAPH_SWEEP_LOOKBACK_SECONDS = 15 * 60;
var DEFAULT_GRAPH_SWEEP_MAX_MESSAGES = 100;
var DEFAULT_SUBSCRIPTION_LIFETIME_MINUTES = 45;
var DEFAULT_SUBSCRIPTION_RENEWAL_LEAD_MINUTES = 15;
var DEFAULT_HISTORY_RETENTION_DAYS = 30;
var DEFAULT_HISTORY_MAX_ROWS = 5e4;
var TRIAGE_AGENT_CAPTURE_PREFIX = "triage-agent-capture:";
var TRIAGE_AGENT_CAPTURE_RETENTION_MS = 7 * 24 * 60 * 60 * 1e3;
var TRIAGE_AGENT_CAPTURE_MAX_RECORDS = 1e4;
var TRIAGE_AGENT_CAPTURE_MAX_RECORD_BYTES = 256 * 1024;
var TRIAGE_AGENT_CAPTURE_MAX_TOTAL_BYTES = 256 * 1024 * 1024;
var TRIAGE_AGENT_CAPTURE_CHUNK_CHARS = 16e3;
var TRIAGE_AGENT_CAPTURE_MAX_FAILURE_RECORDS = 1e4;
var TRIAGE_AGENT_CAPTURE_KINDS = /* @__PURE__ */ new Set(["agent_input", "apply_intent"]);
function get(env, key) {
  const value = env[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : void 0;
}
__name(get, "get");
function parseBoolean(value, fallback) {
  if (!value) return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}
__name(parseBoolean, "parseBoolean");
function parsePositiveSeconds(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}
__name(parsePositiveSeconds, "parsePositiveSeconds");
function parsePositiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
__name(parsePositiveInteger, "parsePositiveInteger");
function parseScopeMode(value) {
  if (value === "new-email-tickets" || value === "full-new-calls") return value;
  return "full-new-calls";
}
__name(parseScopeMode, "parseScopeMode");
function loadConfig(env) {
  const scopeMode = parseScopeMode(get(env, "TRIAGE_TRIGGER_SCOPE_MODE"));
  const fastTargetedModeEnabled = scopeMode === "new-email-tickets" && parseBoolean(get(env, "TRIAGE_FAST_TARGETED_MODE_ENABLED"), false);
  const debounceSeconds = parsePositiveSeconds(
    get(env, "TRIAGE_TRIGGER_DEBOUNCE_SECONDS"),
    DEFAULT_DEBOUNCE_SECONDS
  );
  const maxDebounceSeconds = Math.max(
    debounceSeconds,
    parsePositiveSeconds(
      get(env, "TRIAGE_TRIGGER_MAX_DEBOUNCE_SECONDS"),
      DEFAULT_MAX_DEBOUNCE_SECONDS
    )
  );
  const fastDebounceSeconds = parsePositiveSeconds(
    get(env, "TRIAGE_FAST_DEBOUNCE_SECONDS"),
    DEFAULT_FAST_DEBOUNCE_SECONDS
  );
  const fastMaxDebounceSeconds = Math.max(
    fastDebounceSeconds,
    parsePositiveSeconds(
      get(env, "TRIAGE_FAST_MAX_DEBOUNCE_SECONDS"),
      DEFAULT_FAST_MAX_DEBOUNCE_SECONDS
    )
  );
  const cooldownSeconds = parsePositiveSeconds(
    get(env, "WORKSPACE_AGENT_TRIGGER_COOLDOWN_SECONDS"),
    DEFAULT_COOLDOWN_SECONDS
  );
  const fastCooldownSeconds = parsePositiveSeconds(
    get(env, "TRIAGE_FAST_COOLDOWN_SECONDS"),
    DEFAULT_FAST_COOLDOWN_SECONDS
  );
  const fastIngestionGraceSeconds = parsePositiveSeconds(
    get(env, "TRIAGE_FAST_INGESTION_GRACE_SECONDS"),
    DEFAULT_FAST_INGESTION_GRACE_SECONDS
  );
  const fastNewEmailLookbackSeconds = parsePositiveSeconds(
    get(env, "TRIAGE_FAST_NEW_EMAIL_LOOKBACK_SECONDS"),
    DEFAULT_FAST_NEW_EMAIL_LOOKBACK_SECONDS
  );
  const historyRetentionDays = Math.min(
    365,
    parsePositiveInteger(
      get(env, "TRIAGE_HISTORY_RETENTION_DAYS"),
      DEFAULT_HISTORY_RETENTION_DAYS
    )
  );
  const historyMaxRows = Math.min(
    1e5,
    parsePositiveInteger(
      get(env, "TRIAGE_HISTORY_MAX_ROWS"),
      DEFAULT_HISTORY_MAX_ROWS
    )
  );
  return {
    enabled: parseBoolean(get(env, "AUTOMATED_TRIAGE_TRIGGER_ENABLED"), false),
    scopeMode,
    fastTargetedModeEnabled,
    newEmailLookbackMs: parsePositiveSeconds(
      get(env, "TRIAGE_NEW_EMAIL_LOOKBACK_SECONDS"),
      DEFAULT_NEW_EMAIL_LOOKBACK_SECONDS
    ) * 1e3,
    fastNewEmailLookbackMs: fastNewEmailLookbackSeconds * 1e3,
    debounceMs: (fastTargetedModeEnabled ? fastDebounceSeconds : debounceSeconds) * 1e3,
    maxDebounceMs: (fastTargetedModeEnabled ? fastMaxDebounceSeconds : maxDebounceSeconds) * 1e3,
    cooldownMs: (fastTargetedModeEnabled ? fastCooldownSeconds : cooldownSeconds) * 1e3,
    fastIngestionGraceMs: fastIngestionGraceSeconds * 1e3,
    resultCallbackEnabled: parseBoolean(get(env, "TRIAGE_RESULT_CALLBACK_ENABLED"), false),
    resultWatchdogMs: parsePositiveSeconds(
      get(env, "TRIAGE_RESULT_WATCHDOG_SECONDS"),
      DEFAULT_RESULT_WATCHDOG_SECONDS
    ) * 1e3,
    resultPollDueGatingEnabled: parseBoolean(
      get(env, "TRIAGE_RESULT_POLL_DUE_GATING_ENABLED"),
      DEFAULT_RESULT_POLL_DUE_GATING_ENABLED
    ),
    agentTimingTelemetryEnabled: parseBoolean(
      get(env, "TRIAGE_AGENT_TIMING_TELEMETRY_ENABLED"),
      DEFAULT_AGENT_TIMING_TELEMETRY_ENABLED
    ),
    staleRunRecoveryEnabled: parseBoolean(
      get(env, "TRIAGE_STALE_RUN_RECOVERY_ENABLED"),
      DEFAULT_STALE_RUN_RECOVERY_ENABLED
    ),
    reconciliationEligibilitySeparationEnabled: parseBoolean(
      get(env, "TRIAGE_RECONCILIATION_ELIGIBILITY_SEPARATION_ENABLED"),
      DEFAULT_RECONCILIATION_ELIGIBILITY_SEPARATION_ENABLED
    ),
    attentionTailIsolationEnabled: parseBoolean(get(env, "TRIAGE_ATTENTION_TAIL_ISOLATION_ENABLED"), false),
    runLeaseExpiryEnabled: get(env, "TRIAGE_RUN_LEASE_EXPIRY_ENABLED") === "true",
    startupRecoveryEnabled: get(env, "TRIAGE_STARTUP_RECOVERY_ENABLED") === "true",
    prewriteReassessmentEnabled: get(env, "TRIAGE_PREWRITE_REASSESSMENT_ENABLED") === "true",
    runLeaseGuardService: env.TRIAGE_WRITE_GUARD_SERVICE,
    queueReader: env.TRIAGE_QUEUE_READER,
    queueCheckEnabled: get(env, "TRIAGE_QUEUE_CHECK_ENABLED") === "true",
    burstLimit: get(env, "TRIAGE_BURST_SPLIT_ENABLED") === "true" ? 3 : 0,
    queueReviewEnabled: get(env, "TRIAGE_QUEUE_REVIEW_ENABLED") === "true",
    queueRecoveryEnabled: get(env, "TRIAGE_QUEUE_RECOVERY_ENABLED") === "true",
    delayedEmailLookbackMs: Math.min(1800, parsePositiveSeconds(get(env, "TRIAGE_DELAYED_EMAIL_LOOKBACK_SECONDS"), 1800)) * 1000,
    acceptedRunMaxAgeMs: parsePositiveSeconds(
      get(env, "TRIAGE_ACCEPTED_RUN_MAX_AGE_SECONDS"),
      DEFAULT_ACCEPTED_RUN_MAX_AGE_SECONDS
    ) * 1e3,
    resultMaxRetries: parsePositiveInteger(
      get(env, "TRIAGE_RESULT_MAX_RETRIES"),
      DEFAULT_RESULT_MAX_RETRIES
    ),
    configurationRetryExitEnabled: parseBoolean(get(env, "TRIAGE_CONFIGURATION_RETRY_EXIT_ENABLED"), false),
    resultMaxRetryAfterMs: parsePositiveSeconds(
      get(env, "TRIAGE_RESULT_MAX_RETRY_AFTER_SECONDS"),
      DEFAULT_RESULT_MAX_RETRY_AFTER_SECONDS
    ) * 1e3,
    graphSweepEnabled: parseBoolean(
      get(env, "TRIAGE_GRAPH_SWEEP_ENABLED"),
      DEFAULT_GRAPH_SWEEP_ENABLED
    ),
    graphSweepLookbackMs: parsePositiveSeconds(
      get(env, "TRIAGE_GRAPH_SWEEP_LOOKBACK_SECONDS"),
      DEFAULT_GRAPH_SWEEP_LOOKBACK_SECONDS
    ) * 1e3,
    graphSweepMaxMessages: parsePositiveInteger(
      get(env, "TRIAGE_GRAPH_SWEEP_MAX_MESSAGES"),
      DEFAULT_GRAPH_SWEEP_MAX_MESSAGES
    ),
    subscriptionLifetimeMs: parsePositiveSeconds(
      get(env, "GRAPH_SUBSCRIPTION_LIFETIME_MINUTES"),
      DEFAULT_SUBSCRIPTION_LIFETIME_MINUTES
    ) * 60 * 1e3,
    subscriptionRenewalLeadMs: parsePositiveSeconds(
      get(env, "GRAPH_SUBSCRIPTION_RENEWAL_LEAD_MINUTES"),
      DEFAULT_SUBSCRIPTION_RENEWAL_LEAD_MINUTES
    ) * 60 * 1e3,
    historyRetentionDays,
    historyMaxRows,
    graphTenantId: get(env, "GRAPH_TENANT_ID"),
    graphClientId: get(env, "GRAPH_CLIENT_ID"),
    graphClientSecret: get(env, "GRAPH_CLIENT_SECRET"),
    graphSupportMailboxUpn: get(env, "GRAPH_SUPPORT_MAILBOX_UPN"),
    graphTaskGroupMailboxUpn: get(env, "GRAPH_TASKGROUP_MAILBOX_UPN"),
    graphWebhookClientState: get(env, "GRAPH_WEBHOOK_CLIENT_STATE"),
    graphNotificationUrl: get(env, "GRAPH_NOTIFICATION_URL"),
    graphLifecycleNotificationUrl: get(env, "GRAPH_LIFECYCLE_NOTIFICATION_URL") ?? get(env, "GRAPH_NOTIFICATION_URL"),
    graphApiBaseUrl: get(env, "GRAPH_API_BASE_URL") ?? "https://graph.microsoft.com/v1.0",
    workspaceAgentTriggerUrl: get(env, "WORKSPACE_AGENT_TRIGGER_URL"),
    workspaceAgentLegacyTriggerUrl: get(env, "WORKSPACE_AGENT_LEGACY_TRIGGER_URL"),
    workspaceAgentAccessToken: get(env, "WORKSPACE_AGENT_ACCESS_TOKEN"),
    historyResetToken: get(env, "TRIAGE_HISTORY_RESET_TOKEN"),
    replayAdminToken: get(env, "TRIAGE_REPLAY_ADMIN_TOKEN"),
    triageCaptureReadToken: get(env, "TRIAGE_CAPTURE_READ_TOKEN"),
    operationLedger: env.SUPEROPS_OPERATION_LEDGER
  };
}
__name(loadConfig, "loadConfig");
function missingGraphConfiguration(config) {
  const missing = [];
  if (!config.graphTenantId) missing.push("GRAPH_TENANT_ID");
  if (!config.graphClientId) missing.push("GRAPH_CLIENT_ID");
  if (!config.graphClientSecret) missing.push("GRAPH_CLIENT_SECRET");
  if (!config.graphSupportMailboxUpn) missing.push("GRAPH_SUPPORT_MAILBOX_UPN");
  if (!config.graphWebhookClientState) missing.push("GRAPH_WEBHOOK_CLIENT_STATE");
  if (!config.graphNotificationUrl) missing.push("GRAPH_NOTIFICATION_URL");
  return missing;
}
__name(missingGraphConfiguration, "missingGraphConfiguration");
function missingAgentConfiguration(config) {
  const missing = [];
  if (!config.workspaceAgentTriggerUrl) missing.push("WORKSPACE_AGENT_TRIGGER_URL");
  if (!config.workspaceAgentAccessToken) missing.push("WORKSPACE_AGENT_ACCESS_TOKEN");
  return missing;
}
__name(missingAgentConfiguration, "missingAgentConfiguration");

// src/worker-fetch.ts
function boundWorkerFetch(input, init) {
  return globalThis.fetch(input, init);
}
__name(boundWorkerFetch, "boundWorkerFetch");

// src/graph.ts
var GraphApiError = class extends Error {
  constructor(operation, status, metadata = {}) {
    super(`Microsoft Graph ${operation} failed with status ${status}`);
    this.operation = operation;
    this.status = status;
    this.metadata = metadata;
    this.name = "GraphApiError";
  }
  operation;
  status;
  metadata;
  static {
    __name(this, "GraphApiError");
  }
};
var GraphConfigurationError = class extends Error {
  constructor(missing) {
    super("Microsoft Graph configuration is incomplete");
    this.missing = missing;
    this.name = "GraphConfigurationError";
  }
  missing;
  static {
    __name(this, "GraphConfigurationError");
  }
};
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
__name(isRecord, "isRecord");
function safeField(value, maxLength) {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength ? value : void 0;
}
__name(safeField, "safeField");
function safeMessage(value) {
  if (typeof value !== "string") return void 0;
  let normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length === 0) return void 0;
  normalized = normalized.replace(/Bearer\s+\S+/gi, "Bearer [redacted]").replace(/((?:token|secret|password|api[_-]?key|authorization|cookie)\s*[:=]\s*)\S+/gi, "$1[redacted]").replace(/https?:\/\/\S+/gi, "[redacted-url]").replace(/[A-Za-z]:\\[^\s)\"']+/g, "[redacted-path]").replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]");
  return normalized.length > 512 ? `${normalized.slice(0, 512)}...` : normalized;
}
__name(safeMessage, "safeMessage");
async function readSafeErrorMetadata(response) {
  let body;
  try {
    body = await response.clone().json();
  } catch {
    return {};
  }
  if (!isRecord(body)) return {};
  const nestedError = isRecord(body.error) ? body.error : body;
  return {
    errorType: safeField(nestedError.type ?? nestedError.error_type, 128),
    errorCode: safeField(nestedError.code ?? nestedError.error_code, 128),
    requestId: safeField(body.request_id ?? body.requestId ?? nestedError.request_id, 128),
    errorMessage: safeMessage(nestedError.message ?? body.message)
  };
}
__name(readSafeErrorMetadata, "readSafeErrorMetadata");
function asSubscription(value) {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.expirationDateTime !== "string") {
    throw new Error("Microsoft Graph returned an invalid subscription record");
  }
  return {
    id: value.id,
    resource: typeof value.resource === "string" ? value.resource : "",
    expirationDateTime: value.expirationDateTime
  };
}
__name(asSubscription, "asSubscription");
function graphResourceForMailbox(upn) {
  return `/users/${encodeURIComponent(upn)}/mailFolders('inbox')/messages`;
}
__name(graphResourceForMailbox, "graphResourceForMailbox");
function hasTaskGroupInbox(config) {
  return Boolean(config.graphTaskGroupMailboxUpn && config.graphSupportMailboxUpn &&
    config.graphTaskGroupMailboxUpn.toLowerCase() !== config.graphSupportMailboxUpn.toLowerCase());
}
// Keep the original subscription and cursor in place in supportdesk-global.
// Only Graph discovery has a mailbox dimension. Dispatch remains a single queue.
function graphInboxes(state, config) {
  const inboxes = [{ inbox: state, upn: config.graphSupportMailboxUpn }];
  if (hasTaskGroupInbox(config)) inboxes.push({ inbox: state.taskGroupInbox, upn: config.graphTaskGroupMailboxUpn });
  return inboxes;
}
var GraphSubscriptionManager = class {
  constructor(config, fetcher = boundWorkerFetch, logger2) {
    this.config = config;
    // One stalled Graph call must not hold both Inboxes and the queue indefinitely.
    this.fetcher = hasTaskGroupInbox(config) ?
      (input, init) => fetcher(input, { ...init, signal: AbortSignal.timeout(8000) }) : fetcher;
    this.logger = logger2;
  }
  config;
  fetcher;
  logger;
  static {
    __name(this, "GraphSubscriptionManager");
  }
  async ensure(existing, now, force = false, upn = this.config.graphSupportMailboxUpn) {
    this.assertConfigured();
    if (!force && existing && this.expiresAfterRenewalWindow(existing, now)) {
      return existing;
    }
    const token = await this.getAccessToken();
    if (existing) {
      const existingExpiry = Date.parse(existing.expirationDateTime);
      const existingExpired = !Number.isFinite(existingExpiry) || existingExpiry <= now;
      try {
        return await this.renew(existing, token, now);
      } catch (error) {
        const errorMessage = error instanceof GraphApiError ? error.metadata.errorMessage?.toLowerCase() ?? "" : "";
        const canRecreate = error instanceof GraphApiError && (error.status === 404 || error.status === 410 || error.status === 400 && (existingExpired || errorMessage.includes("about to expire")));
        if (!canRecreate) {
          throw error;
        }
        this.logger?.warn("graph_subscription_unusable_recreating", {
          status: error instanceof GraphApiError ? error.status : null,
          expired: existingExpired
        });
        if (!existingExpired && errorMessage.includes("about to expire")) {
          return this.replace(existing, token, now, upn);
        }
      }
    }
    return this.create(token, now, upn);
  }
  async recoverLifecycle(existing, event, now) {
    this.assertConfigured();
    if (event === "missed") return existing;
    const token = await this.getAccessToken();
    if (event === "subscriptionRemoved" || !existing) return this.create(token, now);
    const response = await this.fetcher(
      `${this.apiBase()}/subscriptions/${encodeURIComponent(existing.id)}/reauthorize`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      }
    );
    if (!response.ok && response.status !== 204) {
      throw new GraphApiError(
        "reauthorize subscription",
        response.status,
        await readSafeErrorMetadata(response)
      );
    }
    return existing;
  }
  /**
   * Return a metadata-only safety sweep for recently received Inbox mail.
   *
   * Graph notifications are the fast path, but Microsoft Graph recommends a
   * resynchronisation mechanism for missed notifications. This call never
   * requests message bodies, previews, subjects, senders, or attachments. It
   * turns each message id into the same safe created signal consumed by the
   * coordinator; notification/resource deduplication prevents a sweep from
   * creating a second batch for a message already delivered by Graph.
   */
  async listRecentEmailNotifications(since, maxMessages, upn = this.config.graphSupportMailboxUpn) {
    this.assertConfigured();
    const token = await this.getAccessToken();
    const resource = graphResourceForMailbox(upn);
    const url = new URL(`${this.apiBase()}${resource}`);
    url.searchParams.set("$select", "id,createdDateTime,receivedDateTime");
    url.searchParams.set(
      "$filter",
      `receivedDateTime ge ${new Date(Math.max(0, since)).toISOString()}`
    );
    url.searchParams.set("$orderby", "receivedDateTime desc");
    url.searchParams.set("$top", String(Math.min(1e3, Math.max(1, maxMessages))));
    const response = await this.fetcher(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });
    if (!response.ok) {
      throw new GraphApiError(
        "list recent Inbox messages",
        response.status,
        await readSafeErrorMetadata(response)
      );
    }
    const body = await response.json();
    if (!isRecord(body) || !Array.isArray(body.value)) {
      throw new Error("Microsoft Graph returned an invalid message collection");
    }
    const notifications = [];
    for (const item of body.value) {
      if (!isRecord(item) || typeof item.id !== "string" || item.id.length === 0) continue;
      const receivedDateTime = typeof item.receivedDateTime === "string" ? item.receivedDateTime : typeof item.createdDateTime === "string" ? item.createdDateTime : void 0;
      const receivedAt = receivedDateTime === void 0 ? NaN : Date.parse(receivedDateTime);
      if (Number.isFinite(receivedAt) && receivedAt < since) continue;
      notifications.push({
        id: `graph-sweep-${item.id}`,
        subscriptionId: "graph-sweep",
        clientState: this.config.graphWebhookClientState,
        changeType: "created",
        resource: `${resource}/${encodeURIComponent(item.id)}`,
        resourceData: { id: item.id }
      });
    }
    return {
      notifications,
      partial: typeof body["@odata.nextLink"] === "string"
    };
  }
  expiresAfterRenewalWindow(record, now) {
    const expiry = Date.parse(record.expirationDateTime);
    return Number.isFinite(expiry) && expiry - now > this.config.subscriptionRenewalLeadMs;
  }
  assertConfigured() {
    const missing = missingGraphConfiguration(this.config);
    if (missing.length > 0) throw new GraphConfigurationError(missing);
  }
  apiBase() {
    return this.config.graphApiBaseUrl.replace(/\/$/, "");
  }
  // Each coordinator invocation constructs a fresh manager. Share one acquisition
  // across concurrent Inbox reads in this invocation only, never in storage.
  getAccessToken() {
    return this.tokenRequest ??= this.requestToken().catch(error => {
      this.tokenRequest = void 0;
      throw error;
    });
  }
  async requestToken() {
    const response = await this.fetcher(
      `https://login.microsoftonline.com/${encodeURIComponent(this.config.graphTenantId)}/oauth2/v2.0/token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: this.config.graphClientId,
          client_secret: this.config.graphClientSecret,
          scope: "https://graph.microsoft.com/.default",
          grant_type: "client_credentials"
        })
      }
    );
    if (!response.ok) {
      throw new GraphApiError("token acquisition", response.status, await readSafeErrorMetadata(response));
    }
    const body = await response.json();
    if (!isRecord(body) || typeof body.access_token !== "string" || body.access_token.length === 0) {
      throw new Error("Microsoft Graph token response was invalid");
    }
    return body.access_token;
  }
  async create(token, now, upn = this.config.graphSupportMailboxUpn) {
    const expirationDateTime = new Date(now + this.config.subscriptionLifetimeMs).toISOString();
    const response = await this.fetcher(`${this.apiBase()}/subscriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        changeType: "created",
        notificationUrl: this.config.graphNotificationUrl,
        lifecycleNotificationUrl: this.config.graphLifecycleNotificationUrl,
        resource: graphResourceForMailbox(upn),
        expirationDateTime,
        clientState: this.config.graphWebhookClientState
      })
    });
    if (!response.ok) {
      throw new GraphApiError("create subscription", response.status, await readSafeErrorMetadata(response));
    }
    return asSubscription(await response.json());
  }
  async replace(existing, token, now, upn) {
    const replacement = await this.create(token, now, upn);
    try {
      await this.remove(existing.id, token);
    } catch (error) {
      this.logger?.warn("graph_subscription_old_record_delete_failed", {
        reason: error instanceof GraphApiError ? "request" : "unknown",
        status: error instanceof GraphApiError ? error.status : null
      });
    }
    return replacement;
  }
  async remove(id, token) {
    const response = await this.fetcher(
      `${this.apiBase()}/subscriptions/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    if (!response.ok && response.status !== 404 && response.status !== 410) {
      throw new GraphApiError("delete subscription", response.status, await readSafeErrorMetadata(response));
    }
  }
  async renew(existing, token, now) {
    const expirationDateTime = new Date(now + this.config.subscriptionLifetimeMs).toISOString();
    const response = await this.fetcher(
      `${this.apiBase()}/subscriptions/${encodeURIComponent(existing.id)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ expirationDateTime })
      }
    );
    if (!response.ok) {
      throw new GraphApiError("renew subscription", response.status, await readSafeErrorMetadata(response));
    }
    return asSubscription(await response.json());
  }
};

// src/safe-telemetry.ts
var SAFE_REFERENCE_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;
var SAFE_ITEM_KEY_PATTERN = /^[A-Za-z0-9._:#-]{1,128}$/;
var SAFE_TICKET_NUMBER_PATTERN = /^#?[0-9]{1,40}$/;
// Telemetry also contains these fixed journal actions, not GraphQL operations.
var SAFE_OPERATION_NAME_PATTERN = /^(?:[A-Za-z_][A-Za-z0-9_]{0,96}|dispatcherRead\.(?:open|checkpoint|delivered|checkpointDelivered)|operationStore\.(?:put|get|getLegacy|list|getApprovedPrivateNote|getApprovedPrivateNoteLegacy|claimNextItem|completeItem|checkpointItem|scheduleContinuation|cancel|terminalizeContinuationFailure|getEmergingIssue|upsertEmergingIssue))$/;
var SAFE_DIAGNOSTIC_STAGE_PATTERN = /^[A-Za-z][A-Za-z0-9_.:-]{0,63}$/;
var OPERATION_STATES = /* @__PURE__ */ new Set([
  "Running",
  "ContinuationRequired",
  "Rescheduled",
  "Completed",
  "CompletedWithFailures",
  "Failed",
  "Cancelled"
]);
var TICKET_OUTCOMES = /* @__PURE__ */ new Set([
  "completed",
  "skipped",
  "deferred",
  "failed",
  "not_attempted"
]);
var TICKET_STAGES = /* @__PURE__ */ new Set([
  "bounded_query",
  "evidence_recovery",
  "triage_apply",
  "operation_continuation",
  "verification",
  "configuration",
  "unknown"
]);
var TICKET_REASON_CODES = /* @__PURE__ */ new Set([
  "already_handled",
  "no_action",
  "rate_limit",
  "unavailable",
  "stale",
  "validation",
  "partial_write",
  "not_attempted",
  "unknown"
]);
var MCP_REQUEST_TYPES = /* @__PURE__ */ new Set([
  "initialRead",
  "paginationRead",
  "metadataValidation",
  "duplicateNoteCheck",
  "write",
  "fallbackWrite",
  "verificationRead",
  "retry",
  "dispatcherPoll",
  "custom"
]);
var MCP_OPERATION_TYPES = /* @__PURE__ */ new Set([
  "query",
  "mutation",
  "subscription",
  "serviceBinding",
  "durableObject",
  "workflow"
]);
var MCP_STATUSES = /* @__PURE__ */ new Set([
  "networkError",
  "requestTimeout",
  "dispatcherUncertain",
  "dispatcherError",
  "dispatcherTransportUnknown", "dispatcherVerificationUnknown", "dispatcherReadJournalError",
  "serviceBindingError", "operationStoreRateLimited", "operationStoreError",
  "workflowCreated", "workflowCreateBatchError", "observationUnavailable", "triageLeaseRejected", "triageStartRejected",
  "stored", "capture_failed"
]);
var RETRY_SOURCES = /* @__PURE__ */ new Set(["retry-after", "backoff"]);
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord2, "isRecord");
function keysAreBounded(value, allowed) {
  const allowedSet = new Set(allowed);
  return Object.keys(value).every((key) => allowedSet.has(key));
}
__name(keysAreBounded, "keysAreBounded");
function boundedInteger(value, minimum = 0, maximum = 1e9) {
  if (value === void 0) return void 0;
  return typeof value === "number" && Number.isInteger(value) && value >= minimum && value <= maximum ? value : null;
}
__name(boundedInteger, "boundedInteger");
function safeReference(value, pattern = SAFE_REFERENCE_PATTERN) {
  if (value === void 0) return void 0;
  return typeof value === "string" && pattern.test(value) ? value : null;
}
__name(safeReference, "safeReference");
function parseSafeOperationStatus(value) {
  if (value === void 0) return void 0;
  if (!isRecord2(value) || !keysAreBounded(value, [
    "state",
    "continuationRequired",
    "pendingCount",
    "failedCount",
    "partialWriteCount",
    "ambiguousWriteCount",
    "waitingForRateLimitCount",
    "continuationCount",
    "terminalFailureClass",
    "replaySafe",
    "humanReconciliationRequired",
    "ticketNumbers"
  ])) return null;
  if (typeof value.state !== "string" || !OPERATION_STATES.has(value.state)) {
    return null;
  }
  const status = {
    state: value.state
  };
  if (value.continuationRequired !== void 0) {
    if (typeof value.continuationRequired !== "boolean") return null;
    status.continuationRequired = value.continuationRequired;
  }
  for (const key of [
    "pendingCount",
    "failedCount",
    "partialWriteCount",
    "ambiguousWriteCount",
    "waitingForRateLimitCount",
    "continuationCount"
  ]) {
    const count = boundedInteger(value[key], 0, 1e3);
    if (count === null) return null;
    if (count !== void 0) status[key] = count;
  }
  const terminalFailureClass = safeReference(value.terminalFailureClass);
  if (terminalFailureClass === null) return null;
  if (terminalFailureClass !== void 0) status.terminalFailureClass = terminalFailureClass;
  for (const key of ["replaySafe", "humanReconciliationRequired"]) {
    if (value[key] === void 0) continue;
    if (typeof value[key] !== "boolean") return null;
    status[key] = value[key];
  }
  if (value.ticketNumbers !== void 0) {
    if (!Array.isArray(value.ticketNumbers) || value.ticketNumbers.length > 500) return null;
    const seen = /* @__PURE__ */ new Set();
    const ticketNumbers = [];
    for (const ticketNumber of value.ticketNumbers) {
      if (typeof ticketNumber !== "string" || !SAFE_TICKET_NUMBER_PATTERN.test(ticketNumber) || seen.has(ticketNumber)) return null;
      seen.add(ticketNumber);
      ticketNumbers.push(ticketNumber);
    }
    status.ticketNumbers = ticketNumbers;
  }
  return status;
}
__name(parseSafeOperationStatus, "parseSafeOperationStatus");
function parseTicketOutcomes(value) {
  if (value === void 0) return void 0;
  if (!Array.isArray(value) || value.length > 500) return null;
  const seen = /* @__PURE__ */ new Set();
  const parsed = [];
  for (const item of value) {
    if (!isRecord2(item) || !keysAreBounded(item, ["ticketNumber", "outcome", "stage", "reasonCode"])) {
      return null;
    }
    if (typeof item.ticketNumber !== "string" || !SAFE_TICKET_NUMBER_PATTERN.test(item.ticketNumber) || seen.has(item.ticketNumber)) {
      return null;
    }
    if (typeof item.outcome !== "string" || !TICKET_OUTCOMES.has(item.outcome)) {
      return null;
    }
    if (item.stage !== void 0 && (typeof item.stage !== "string" || !TICKET_STAGES.has(item.stage))) {
      return null;
    }
    if (item.reasonCode !== void 0 && (typeof item.reasonCode !== "string" || !TICKET_REASON_CODES.has(item.reasonCode))) {
      return null;
    }
    seen.add(item.ticketNumber);
    parsed.push({
      ticketNumber: item.ticketNumber,
      outcome: item.outcome,
      ...item.stage === void 0 ? {} : { stage: item.stage },
      ...item.reasonCode === void 0 ? {} : { reasonCode: item.reasonCode }
    });
  }
  return parsed;
}
__name(parseTicketOutcomes, "parseTicketOutcomes");
function safeDiagnosticMessage(value) {
  if (value === void 0) return void 0;
  if (typeof value !== "string") return null;
  let message = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (message.length === 0) return void 0;
  message = message.replace(/Bearer\s+\S+/gi, "Bearer [redacted]").replace(/((?:token|secret|password|api[_-]?key|authorization|cookie)\s*[:=]\s*)\S+/gi, "$1[redacted]").replace(/https?:\/\/\S+/gi, "[redacted-url]").replace(/[A-Za-z]:\\[^\s)\"']+/g, "[redacted-path]").replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]");
  return message.length > 512 ? `${message.slice(0, 509)}...` : message;
}
__name(safeDiagnosticMessage, "safeDiagnosticMessage");
function parseFailureDiagnostic(value) {
  if (!isRecord2(value) || !keysAreBounded(value, [
    "stage",
    "errorType",
    "errorCode",
    "httpStatus",
    "message",
    "requestIndex",
    "operationName",
    "itemKey"
  ])) return null;
  const stage = value.stage === void 0 ? void 0 : typeof value.stage === "string" && SAFE_DIAGNOSTIC_STAGE_PATTERN.test(value.stage) ? value.stage : null;
  const errorType = safeReference(value.errorType);
  const errorCode = safeReference(value.errorCode);
  const httpStatus = boundedInteger(value.httpStatus, 100, 599);
  const requestIndex = boundedInteger(value.requestIndex, 1, 1e3);
  const message = safeDiagnosticMessage(value.message);
  const operationName = safeReference(value.operationName, SAFE_OPERATION_NAME_PATTERN);
  const itemKey = safeReference(value.itemKey, SAFE_ITEM_KEY_PATTERN);
  if (stage === null || errorType === null || errorCode === null || httpStatus === null || requestIndex === null || message === null || operationName === null || itemKey === null) {
    return null;
  }
  return {
    ...stage === void 0 ? {} : { stage },
    ...errorType === void 0 ? {} : { errorType },
    ...errorCode === void 0 ? {} : { errorCode },
    ...httpStatus === void 0 ? {} : { httpStatus },
    ...message === void 0 ? {} : { message },
    ...requestIndex === void 0 ? {} : { requestIndex },
    ...operationName === void 0 ? {} : { operationName },
    ...itemKey === void 0 ? {} : { itemKey }
  };
}
__name(parseFailureDiagnostic, "parseFailureDiagnostic");
function parseSafeFailureDiagnostics(value) {
  if (value === void 0) return void 0;
  if (!Array.isArray(value) || value.length > 32) return null;
  const diagnostics = [];
  for (const item of value) {
    const parsed = parseFailureDiagnostic(item);
    if (parsed === null) return null;
    diagnostics.push(parsed);
  }
  return diagnostics;
}
__name(parseSafeFailureDiagnostics, "parseSafeFailureDiagnostics");
function parseDispatcherDiagnosticDetails(value) {
  if (value === void 0) return void 0;
  if (!isRecord2(value)) return null;
  if (Object.hasOwn(value, "category")) {
    if (!keysAreBounded(value, ["status", "category", "dispatcherHttpStatus"]) ||
        value.status !== "failed" || typeof value.category !== "string" || !/^[a-z0-9_]{1,64}$/.test(value.category)) return null;
    const dispatcherHttpStatus = boundedInteger(value.dispatcherHttpStatus, 100, 599);
    if (dispatcherHttpStatus === null) return null;
    return {status: "failed", category: value.category,
      ...dispatcherHttpStatus === void 0 ? {} : {dispatcherHttpStatus}};
  }
  if (!keysAreBounded(value, ["schemaVersion", "status", "attemptCount", "upstreamHttpStatus", "errorClassification", "uncertain", "attempts", "attemptsTruncated"]) ||
      value.schemaVersion !== 1 || typeof value.status !== "string" || !new Set(["queued", "running", "retry_wait", "succeeded", "failed", "cancelled", "uncertain"]).has(value.status) ||
      boundedInteger(value.attemptCount, 0, 1000) === void 0 || boundedInteger(value.attemptCount, 0, 1000) === null || typeof value.uncertain !== "boolean" ||
      typeof value.attemptsTruncated !== "boolean" || !Array.isArray(value.attempts) || value.attempts.length > 20) return null;
  const upstreamHttpStatus = boundedInteger(value.upstreamHttpStatus, 100, 599);
  if (upstreamHttpStatus === null) return null;
  const errorClassification = value.errorClassification === void 0 ? void 0 : safeReference(value.errorClassification, /^[A-Z][A-Z0-9_]{0,79}$/);
  if (errorClassification === null) return null;
  const attempts = [];
  for (const raw of value.attempts) {
    if (!isRecord2(raw) || !keysAreBounded(raw, [
      "attemptId", "attemptNumber", "startedAt", "completedAt", "upstreamHttpStatus", "classification",
      "responseState", "responseHadData", "graphqlErrors", "uncertain", "retryDecision", "nextRetryAt",
      "retryReason", "retryAfterMs"
    ])) return null;
    const attemptId = boundedInteger(raw.attemptId, 1, 1000000);
    const attemptNumber = boundedInteger(raw.attemptNumber, 1, 1000);
    if (attemptId === void 0 || attemptId === null || attemptNumber === void 0 || attemptNumber === null || typeof raw.classification !== "string" ||
        !/^[A-Z][A-Z0-9_]{0,79}$/.test(raw.classification) || typeof raw.responseState !== "string" ||
        !new Set(["no_response", "unparseable", "invalid_shape", "missing_data", "null_data", "data", "partial_data", "no_data", "unknown"]).has(raw.responseState) ||
        typeof raw.uncertain !== "boolean" || typeof raw.retryDecision !== "string" ||
        !new Set(["scheduled", "not_scheduled", "unknown"]).has(raw.retryDecision) ||
        !Array.isArray(raw.graphqlErrors) || raw.graphqlErrors.length > 20) return null;
    for (const key of ["startedAt", "completedAt", "nextRetryAt"]) {
      if (raw[key] !== void 0 && (typeof raw[key] !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(raw[key]) || !Number.isFinite(Date.parse(raw[key])))) return null;
    }
    const attemptHttpStatus = boundedInteger(raw.upstreamHttpStatus, 100, 599);
    const retryAfterMs = boundedInteger(raw.retryAfterMs, 0, 86400000);
    if (attemptHttpStatus === null || retryAfterMs === null ||
        (raw.responseHadData !== void 0 && typeof raw.responseHadData !== "boolean")) return null;
    const retryReason = raw.retryReason === void 0 ? void 0 : safeReference(raw.retryReason, /^[a-z][a-z0-9_]{0,79}$/);
    if (retryReason === null) return null;
    const graphqlErrors = [];
    for (const graphError of raw.graphqlErrors) {
      if (!isRecord2(graphError) || !keysAreBounded(graphError, ["code", "path"])) return null;
      const code = graphError.code === void 0 ? void 0 : safeReference(graphError.code, /^[A-Z][A-Z0-9_]{0,79}$/);
      if (code === null) return null;
      let path;
      if (graphError.path !== void 0) {
        if (!Array.isArray(graphError.path) || graphError.path.length > 16 || graphError.path.some(part =>
          typeof part === "string" ? !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(part) : !Number.isInteger(part) || part < 0 || part > 10000)) return null;
        path = [...graphError.path];
      }
      if (code === void 0 && path === void 0) return null;
      graphqlErrors.push({...code === void 0 ? {} : {code}, ...path === void 0 ? {} : {path}});
    }
    attempts.push({
      attemptId, attemptNumber,
      ...raw.startedAt === void 0 ? {} : {startedAt: raw.startedAt},
      ...raw.completedAt === void 0 ? {} : {completedAt: raw.completedAt},
      ...attemptHttpStatus === void 0 ? {} : {upstreamHttpStatus: attemptHttpStatus},
      classification: raw.classification,
      responseState: raw.responseState,
      ...raw.responseHadData === void 0 ? {} : {responseHadData: raw.responseHadData},
      graphqlErrors, uncertain: raw.uncertain, retryDecision: raw.retryDecision,
      ...raw.nextRetryAt === void 0 ? {} : {nextRetryAt: raw.nextRetryAt},
      ...retryReason === void 0 ? {} : {retryReason},
      ...retryAfterMs === void 0 ? {} : {retryAfterMs}
    });
  }
  return {
    schemaVersion: 1, status: value.status, attemptCount: value.attemptCount,
    ...upstreamHttpStatus === void 0 ? {} : {upstreamHttpStatus},
    ...errorClassification === void 0 ? {} : {errorClassification},
    uncertain: value.uncertain, attempts, attemptsTruncated: value.attemptsTruncated
  };
}
__name(parseDispatcherDiagnosticDetails, "parseDispatcherDiagnosticDetails");
function parseMcpRequestTrace(value) {
  if (!isRecord2(value) || !keysAreBounded(value, [
    "index",
    "type",
    "operationType",
    "operationName",
    "itemKey",
    "status",
    "retryCount",
    "durationMs",
    "ok", "provider", "startedAt", "completedAt", "endpointHost", "httpStatus",
    "outcome", "errorClass", "graphqlCode", "rateLimited", "retryAfterSupplied",
    "responseHadData", "dispatcherRequestId", "dispatcherState", "dispatcherErrorCode",
    "dispatcherHttpStatus", "upstreamHttpStatus", "dispatcherDiagnostics", "dispatcherDiagnosticRetrieval"
  ])) return null;
  const index = boundedInteger(value.index, 1, 1e3);
  if (index === void 0 || index === null) return null;
  if (typeof value.type !== "string" || !MCP_REQUEST_TYPES.has(value.type)) return null;
  const operationType = value.operationType === void 0 ? void 0 : typeof value.operationType === "string" && MCP_OPERATION_TYPES.has(value.operationType) ? value.operationType : null;
  if (operationType === null) return null;
  const operationName = safeReference(value.operationName, SAFE_OPERATION_NAME_PATTERN);
  const itemKey = safeReference(value.itemKey, SAFE_ITEM_KEY_PATTERN);
  if (operationName === null || itemKey === null) return null;
  const status = value.status === void 0 ? void 0 : typeof value.status === "number" && Number.isInteger(value.status) && value.status >= 100 && value.status <= 599 ? value.status : typeof value.status === "string" && MCP_STATUSES.has(value.status) ? value.status : null;
  if (status === null) return null;
  const retryCount = boundedInteger(value.retryCount, 0, 100);
  const durationMs = boundedInteger(value.durationMs, 0, 864e5);
  if (retryCount === null || durationMs === null) return null;
  if (value.ok !== void 0 && typeof value.ok !== "boolean") return null;
  const telemetry = {};
  for (const key of ["rateLimited", "retryAfterSupplied", "responseHadData"]) {
    if (value[key] === void 0) continue;
    if (typeof value[key] !== "boolean") return null;
    telemetry[key] = value[key];
  }
  for (const key of ["errorClass", "graphqlCode", "dispatcherRequestId", "dispatcherState", "dispatcherErrorCode"]) {
    const token = safeReference(value[key]);
    if (token === null) return null;
    if (token !== void 0) telemetry[key] = token;
  }
  for (const key of ["startedAt", "completedAt"]) {
    if (value[key] === void 0) continue;
    if (typeof value[key] !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value[key]) || !Number.isFinite(Date.parse(value[key]))) return null;
    telemetry[key] = value[key];
  }
  if (value.provider !== void 0) {
    if (!["superops", "internal", "dispatcher"].includes(value.provider)) return null;
    telemetry.provider = value.provider;
  }
  if (value.endpointHost !== void 0) {
    if (typeof value.endpointHost !== "string" || !/^[A-Za-z0-9.-]{1,253}$/.test(value.endpointHost)) return null;
    telemetry.endpointHost = value.endpointHost;
  }
  if (value.outcome !== void 0) {
    if (!["success", "http_error", "graphql_error", "rate_limited", "network_error", "dispatcher_uncertain", "dispatcher_error", "request_timeout", "malformed_response", "internal_error"].includes(value.outcome)) return null;
    telemetry.outcome = value.outcome;
  }
  const httpStatus = boundedInteger(value.httpStatus, 100, 599);
  if (httpStatus === null) return null;
  if (httpStatus !== void 0) telemetry.httpStatus = httpStatus;
  for (const key of ["dispatcherHttpStatus", "upstreamHttpStatus"]) {
    const statusCode = boundedInteger(value[key], 100, 599);
    if (statusCode === null) return null;
    if (statusCode !== void 0) telemetry[key] = statusCode;
  }
  const dispatcherDiagnostics = parseDispatcherDiagnosticDetails(value.dispatcherDiagnostics);
  const dispatcherDiagnosticRetrieval = parseDispatcherDiagnosticDetails(value.dispatcherDiagnosticRetrieval);
  if (dispatcherDiagnostics === null || dispatcherDiagnosticRetrieval === null) return null;
  if (dispatcherDiagnostics !== void 0) telemetry.dispatcherDiagnostics = dispatcherDiagnostics;
  if (dispatcherDiagnosticRetrieval !== void 0) telemetry.dispatcherDiagnosticRetrieval = dispatcherDiagnosticRetrieval;
  return {
    index,
    ...telemetry,
    type: value.type,
    ...operationType === void 0 ? {} : { operationType },
    ...operationName === void 0 ? {} : { operationName },
    ...itemKey === void 0 ? {} : { itemKey },
    ...status === void 0 ? {} : { status },
    ...retryCount === void 0 ? {} : { retryCount },
    ...durationMs === void 0 ? {} : { durationMs },
    ...value.ok === void 0 ? {} : { ok: value.ok }
  };
}
__name(parseMcpRequestTrace, "parseMcpRequestTrace");
function parseMcpRetryTrace(value) {
  if (!isRecord2(value) || !keysAreBounded(value, [
    "attempt",
    "source",
    "retryAfterSupplied",
    "suppliedDelayMs",
    "parsedDelayMs",
    "cappedDelayMs",
    "actualDelayMs",
    "operationName",
    "itemKey"
  ])) return null;
  const attempt = boundedInteger(value.attempt, 1, 100);
  const parsedDelayMs = boundedInteger(value.parsedDelayMs, 0, 864e5);
  const cappedDelayMs = boundedInteger(value.cappedDelayMs, 0, 864e5);
  const actualDelayMs = boundedInteger(value.actualDelayMs, 0, 864e5);
  if (attempt === void 0 || attempt === null || parsedDelayMs === void 0 || parsedDelayMs === null || cappedDelayMs === void 0 || cappedDelayMs === null || actualDelayMs === void 0 || actualDelayMs === null || typeof value.source !== "string" || !RETRY_SOURCES.has(value.source) || typeof value.retryAfterSupplied !== "boolean") return null;
  const suppliedDelayMs = boundedInteger(value.suppliedDelayMs, 0, 864e5);
  if (suppliedDelayMs === null) return null;
  const operationName = safeReference(value.operationName, SAFE_OPERATION_NAME_PATTERN);
  const itemKey = safeReference(value.itemKey, SAFE_ITEM_KEY_PATTERN);
  if (operationName === null || itemKey === null) return null;
  return {
    attempt,
    source: value.source,
    retryAfterSupplied: value.retryAfterSupplied,
    ...suppliedDelayMs === void 0 ? {} : { suppliedDelayMs },
    parsedDelayMs,
    cappedDelayMs,
    actualDelayMs,
    ...operationName === void 0 ? {} : { operationName },
    ...itemKey === void 0 ? {} : { itemKey }
  };
}
__name(parseMcpRetryTrace, "parseMcpRetryTrace");
function parseSafeTicketOutcomes(value) {
  return parseTicketOutcomes(value);
}
__name(parseSafeTicketOutcomes, "parseSafeTicketOutcomes");
function parseSafeMcpExecution(value) {
  if (value === void 0) return void 0;
  if (!isRecord2(value) || !keysAreBounded(value, [
    "executionTraceId",
    "invocationId",
    "operationId",
    "toolName",
    "durationMs",
    "subrequestsUsed",
    "subrequestBudget",
    "subrequestSafetyMargin",
    "retryCount",
    "requestTrace",
    "requestTraceTruncated",
    "requestsByType",
    "retryTrace",
    "failureDiagnostics"
  ])) return null;
  const executionTraceId = safeReference(value.executionTraceId);
  const invocationId = safeReference(value.invocationId);
  const operationId = safeReference(value.operationId);
  const toolName = safeReference(value.toolName, /^superops_[A-Za-z0-9_]{1,96}$/);
  if (executionTraceId === null || invocationId === null || operationId === null || toolName === null) return null;
  const durationMs = boundedInteger(value.durationMs, 0, 864e5);
  const subrequestsUsed = boundedInteger(value.subrequestsUsed, 0, 1e3);
  const subrequestBudget = boundedInteger(value.subrequestBudget, 0, 1e3);
  const subrequestSafetyMargin = boundedInteger(value.subrequestSafetyMargin, 0, 1e3);
  const retryCount = boundedInteger(value.retryCount, 0, 1e3);
  if (durationMs === null || subrequestsUsed === null || subrequestBudget === null || subrequestSafetyMargin === null || retryCount === null) return null;
  let requestTrace;
  if (value.requestTrace !== void 0) {
    if (!Array.isArray(value.requestTrace) || value.requestTrace.length > 128) return null;
    requestTrace = [];
    const seenIndexes = /* @__PURE__ */ new Set();
    for (const item of value.requestTrace) {
      const parsed = parseMcpRequestTrace(item);
      if (parsed === null || seenIndexes.has(parsed.index)) return null;
      seenIndexes.add(parsed.index);
      requestTrace.push(parsed);
    }
  }
  if (value.requestTraceTruncated !== void 0 && typeof value.requestTraceTruncated !== "boolean") return null;
  let requestsByType;
  if (value.requestsByType !== void 0) {
    if (!isRecord2(value.requestsByType)) return null;
    requestsByType = {};
    for (const [key, countValue] of Object.entries(value.requestsByType)) {
      if (!MCP_REQUEST_TYPES.has(key)) return null;
      const count = boundedInteger(countValue, 0, 1e3);
      if (count === void 0 || count === null) return null;
      requestsByType[key] = count;
    }
  }
  let retryTrace;
  if (value.retryTrace !== void 0) {
    if (!Array.isArray(value.retryTrace) || value.retryTrace.length > 128) return null;
    retryTrace = [];
    for (const item of value.retryTrace) {
      const parsed = parseMcpRetryTrace(item);
      if (parsed === null) return null;
      retryTrace.push(parsed);
    }
  }
  const failureDiagnostics = parseSafeFailureDiagnostics(value.failureDiagnostics);
  if (failureDiagnostics === null) return null;
  return {
    ...executionTraceId === void 0 ? {} : { executionTraceId },
    ...invocationId === void 0 ? {} : { invocationId },
    ...operationId === void 0 ? {} : { operationId },
    ...toolName === void 0 ? {} : { toolName },
    ...durationMs === void 0 ? {} : { durationMs },
    ...subrequestsUsed === void 0 ? {} : { subrequestsUsed },
    ...subrequestBudget === void 0 ? {} : { subrequestBudget },
    ...subrequestSafetyMargin === void 0 ? {} : { subrequestSafetyMargin },
    ...retryCount === void 0 ? {} : { retryCount },
    ...requestTrace === void 0 ? {} : { requestTrace },
    ...value.requestTraceTruncated === void 0 ? {} : { requestTraceTruncated: value.requestTraceTruncated },
    ...requestsByType === void 0 ? {} : { requestsByType },
    ...retryTrace === void 0 ? {} : { retryTrace },
    ...failureDiagnostics === void 0 ? {} : { failureDiagnostics }
  };
}
__name(parseSafeMcpExecution, "parseSafeMcpExecution");

// src/state.ts
var SEEN_NOTIFICATION_TTL_MS = 24 * 60 * 60 * 1e3;
var MAX_SEEN_NOTIFICATIONS = 500;
var MAX_DISPATCH_HISTORY = 96;
var MAX_NEEDS_ATTENTION_SCOPES = 96;
var MAX_AGENT_STATUS_POLL_COUNT = 1e3;
var MAX_AGENT_TIMING_MS = 864e5;
var DISPATCH_HISTORY_EVENTS = /* @__PURE__ */ new Set([
  "notification_accepted",
  "notification_queued",
  "notification_batch_processed",
  "dispatch_started",
  "agent_trigger_failed",
  "retry_scheduled",
  "active_run_wait",
  "stale_run_recovered",
  "agent_accepted",
  "agent_run_status_checked",
  "result_callback_received",
  "result_callback_rejected",
  "read_pending_recovered",
  "read_receipt_wait",
  "read_receipt_ready",
  "operation_status_recovered",
  "batch_completed",
  "queue_check_deferred",
  "queue_check_empty",
  "queue_check_marked",
  "queue_check_match",
  "queue_check_split",
  "queue_check_unavailable",
  "queue_check_throttled",
  "queue_review",
  "queue_recovery_scheduled",
  "delayed_email_recovery_scheduled",
  "queue_recovery_stopped",
  "batch_failed",
  "orphan_recovered",
  "reconciliation_parked",
  "retry_yielded_to_fresh_work",
  "reconciliation_released",
  "attention_prefix_parked",
  "attention_tail_released",
  "subscription_maintenance_completed",
  "subscription_maintenance_failed",
  "graph_sweep_completed",
  "graph_sweep_failed",
  "alarm_started",
  "alarm_completed",
  "alarm_failed",
  "maintenance_started",
  "maintenance_completed",
  "maintenance_failed",
  "manual_replay_requested",
  "manual_read_recovery_requested",
  "run_work_started",
  "startup_retry_scheduled",
  "startup_recovery_blocked",
  "manual_startup_recovery_requested",
  "manual_construction_recovery_requested",
  "prewrite_reassessment_scheduled"
]);
var DISPATCH_HISTORY_WAIT_REASONS = /* @__PURE__ */ new Set([
  "active_agent_run",
  "unavailable_retry",
  "reconciliation_hold",
  "result_watchdog",
  "callback_drain_check",
  "fresh_queue_drain_check",
  "transport_retry",
  "callback_retry",
  "bounded_recovery",
  "cooldown"
]);
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord3, "isRecord");
function isDispatchHistoryEvent(value) {
  return typeof value === "string" && DISPATCH_HISTORY_EVENTS.has(value);
}
__name(isDispatchHistoryEvent, "isDispatchHistoryEvent");
function isDispatchHistoryWaitReason(value) {
  return typeof value === "string" && DISPATCH_HISTORY_WAIT_REASONS.has(value);
}
__name(isDispatchHistoryWaitReason, "isDispatchHistoryWaitReason");
function isScopeMode(value) {
  return value === "new-email-tickets" || value === "full-new-calls";
}
__name(isScopeMode, "isScopeMode");
function isFailureKind(value) {
  return value === "configuration" || value === "authentication" || value === "transient" || value === "ambiguous" || value === "permanent" || value === "subscription";
}
__name(isFailureKind, "isFailureKind");
function isResultStatus(value) {
  return value === "complete" || value === "retryable_rate_limit" || value === "retryable_read_pending" || value === "terminal_failure";
}
__name(isResultStatus, "isResultStatus");
function isAgentRunStatus(value) {
  return value === "queued" || value === "in_progress" || value === "suspended" || value === "completed" || value === "failed" || value === "unavailable";
}
__name(isAgentRunStatus, "isAgentRunStatus");
function isDispatchHistorySource(value) {
  return value === "cloudflare_alarm" || value === "cron_maintenance";
}
__name(isDispatchHistorySource, "isDispatchHistorySource");
function isPendingDispatchWaitReason(value) {
  return value === "active_agent_run" || value === "unavailable_retry" || value === "reconciliation_hold";
}
__name(isPendingDispatchWaitReason, "isPendingDispatchWaitReason");
var DISPATCH_HISTORY_PHASE_STATUSES = /* @__PURE__ */ new Set([
  "disabled",
  "not_configured",
  "updated",
  "failed",
  "idle",
  "complete",
  "cooldown",
  "accepted",
  "awaiting_result",
  "result_overdue",
  "retry_scheduled",
  "authentication_required",
  "configuration",
  "permanent_failure"
]);
function safeReference2(value) {
  return typeof value === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(value) ? value : void 0;
}
__name(safeReference2, "safeReference");
function boundedInteger2(value, minimum = 0, maximum = 1e9) {
  return typeof value === "number" && Number.isInteger(value) && value >= minimum && value <= maximum ? value : void 0;
}
__name(boundedInteger2, "boundedInteger");
function epochMilliseconds(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 9999999999999 ? value : null;
}
__name(epochMilliseconds, "epochMilliseconds");
function safeHistoryTimestamp(value) {
  if (typeof value !== "string" || value.length > 64) return void 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : void 0;
}
__name(safeHistoryTimestamp, "safeHistoryTimestamp");
function normalizedUnavailableRetryWindow(value) {
  if (!isRecord3(value) || !isRecord3(value.scope) || value.scope.mode !== "new-email-tickets" || value.scope.source !== "EMAIL") {
    return null;
  }
  const createdFrom = safeHistoryTimestamp(value.scope.createdFrom);
  const createdTo = safeHistoryTimestamp(value.scope.createdTo);
  const notificationWindowStartedAt = epochMilliseconds(value.notificationWindowStartedAt);
  const notificationWindowEndedAt = epochMilliseconds(value.notificationWindowEndedAt);
  const retryCount = boundedInteger2(value.retryCount, 1);
  const dueAt = epochMilliseconds(value.dueAt);
  if (createdFrom === void 0 || createdTo === void 0 || notificationWindowStartedAt === null || notificationWindowEndedAt === null || retryCount === void 0 || dueAt === null) {
    return null;
  }
  return {
    scope: { mode: "new-email-tickets", createdFrom, createdTo, source: "EMAIL" },
    notificationWindowStartedAt,
    notificationWindowEndedAt,
    notificationLookbackMs: epochMilliseconds(value.notificationLookbackMs),
    lastNotificationAt: epochMilliseconds(value.lastNotificationAt),
    debounceWindowStartedAt: epochMilliseconds(value.debounceWindowStartedAt),
    retryCount,
    dueAt
  };
}
__name(normalizedUnavailableRetryWindow, "normalizedUnavailableRetryWindow");
function normalizedReconciliationHold(value) {
  if (!isRecord3(value) || !isRecord3(value.scope) || value.scope.mode !== "new-email-tickets" || value.scope.source !== "EMAIL") return null;
  const scope = normalizedTriageRunScope(value.scope);
  if (!scope) return null;
  const triggerId = safeReference2(value.triggerId);
  const createdFrom = safeHistoryTimestamp(value.scope.createdFrom);
  const createdTo = safeHistoryTimestamp(value.scope.createdTo);
  const notificationWindowStartedAt = epochMilliseconds(value.notificationWindowStartedAt);
  const notificationWindowEndedAt = epochMilliseconds(value.notificationWindowEndedAt);
  const notificationLookbackMs = epochMilliseconds(value.notificationLookbackMs);
  const lastNotificationAt = epochMilliseconds(value.lastNotificationAt);
  const debounceWindowStartedAt = epochMilliseconds(value.debounceWindowStartedAt);
  const retryCount = boundedInteger2(value.retryCount);
  const dispatchAttempt = boundedInteger2(value.dispatchAttempt);
  const dueAt = epochMilliseconds(value.dueAt);
  if (triggerId === void 0 || createdFrom === void 0 || createdTo === void 0 || notificationWindowStartedAt === null || notificationWindowEndedAt === null || retryCount === void 0 || dispatchAttempt === void 0 || dueAt === null) return null;
  return {
    triggerId,
    scope,
    emptyTargetedRecoveryPending: value.emptyTargetedRecoveryPending !== false,
    queueCheckOnly: value.queueCheckOnly === true && dispatchAttempt === 0,
    ...(value.burstRemainder === true && dispatchAttempt === 0 && retryCount === 0 &&
      value.emptyTargetedRecoveryPending === true && value.queueCheckOnly === false &&
      notificationLookbackMs === 0 && notificationWindowStartedAt === Date.parse(createdFrom) &&
      notificationWindowEndedAt === Date.parse(createdTo) ? { burstRemainder: true } : {}),
    notificationWindowStartedAt,
    notificationWindowEndedAt,
    notificationLookbackMs,
    lastNotificationAt,
    debounceWindowStartedAt,
    retryCount,
    dispatchAttempt,
    dueAt
  };
}
__name(normalizedReconciliationHold, "normalizedReconciliationHold");
function normalizedAttentionBlockedWindow(value) {
  if (!isRecord3(value)) return null;
  const notificationWindowStartedAt = epochMilliseconds(value.notificationWindowStartedAt);
  if (notificationWindowStartedAt === null) return null;
  const reason = value.reason === "new_message" || value.reason === "lifecycle" || value.reason === null ? value.reason : null;
  const lastLifecycleEvent = value.lastLifecycleEvent === "missed" || value.lastLifecycleEvent === "subscriptionRemoved" || value.lastLifecycleEvent === "reauthorizationRequired" ? value.lastLifecycleEvent : null;
  return {
    reason,
    notificationWindowStartedAt,
    notificationWindowEndedAt: epochMilliseconds(value.notificationWindowEndedAt),
    notificationLookbackMs: epochMilliseconds(value.notificationLookbackMs),
    lastNotificationAt: epochMilliseconds(value.lastNotificationAt),
    debounceWindowStartedAt: epochMilliseconds(value.debounceWindowStartedAt),
    unavailableRetryCount: boundedInteger2(value.unavailableRetryCount) ?? 0,
    lifecycleRecoveryRequested: value.lifecycleRecoveryRequested === true,
    lastLifecycleEvent
  };
}
__name(normalizedAttentionBlockedWindow, "normalizedAttentionBlockedWindow");
function normalizedTriageRunScope(value) {
  if (!isRecord3(value)) return null;
  if (value.mode === "new-email-tickets" && value.source === "EMAIL") {
    const createdFrom = safeHistoryTimestamp(value.createdFrom);
    const createdTo = safeHistoryTimestamp(value.createdTo);
    if (createdFrom === void 0 || createdTo === void 0 || Date.parse(createdFrom) >= Date.parse(createdTo)) {
      return null;
    }
    const targetTicketNumbers = value.targetTicketNumbers;
    const replayOfEventId = boundedInteger2(value.replayOfEventId, 1);
    if (targetTicketNumbers !== void 0 && (!Array.isArray(targetTicketNumbers) || targetTicketNumbers.length !== 1 || typeof targetTicketNumbers[0] !== "string" || !SAFE_TICKET_NUMBER_PATTERN.test(targetTicketNumbers[0]))) return null;
    if (replayOfEventId === null || replayOfEventId !== void 0 && targetTicketNumbers === void 0) return null;
    const recoveryTicketId = value.recoveryTicketId;
    if (recoveryTicketId !== undefined && (typeof recoveryTicketId !== "string" || !/^[1-9]\d{0,23}$/.test(recoveryTicketId) ||
        replayOfEventId !== undefined || !targetTicketNumbers || Date.parse(createdTo) - Date.parse(createdFrom) !== 1)) return null;
    return {
      mode: "new-email-tickets",
      createdFrom,
      createdTo,
      source: "EMAIL",
      ...targetTicketNumbers === void 0 ? {} : { targetTicketNumbers },
      ...replayOfEventId === void 0 ? {} : { replayOfEventId },
      ...recoveryTicketId === undefined ? {} : { recoveryTicketId }
    };
  }
  if (value.mode === "full-new-calls" && (value.reason === "configured" || value.reason === "lifecycle-recovery")) {
    return { mode: "full-new-calls", reason: value.reason };
  }
  return null;
}
__name(normalizedTriageRunScope, "normalizedTriageRunScope");
function triageScopesEqual(left, right) {
  return left.mode === right.mode && (left.mode === "new-email-tickets" && right.mode === "new-email-tickets" ? left.createdFrom === right.createdFrom && left.createdTo === right.createdTo && left.source === right.source : left.mode === "full-new-calls" && right.mode === "full-new-calls" && left.reason === right.reason);
}
__name(triageScopesEqual, "triageScopesEqual");
function normalizedNeedsAttentionScopes(value, legacyScope) {
  const scopes = [];
  const add = /* @__PURE__ */ __name((scope) => {
    if (scope !== null && !scopes.some((existing) => triageScopesEqual(existing, scope))) {
      scopes.push(scope);
    }
  }, "add");
  if (Array.isArray(value)) {
    for (const item of value) add(normalizedTriageRunScope(item));
  }
  add(legacyScope);
  return scopes.slice(-MAX_NEEDS_ATTENTION_SCOPES);
}
__name(normalizedNeedsAttentionScopes, "normalizedNeedsAttentionScopes");
function normalizedHistoryEntry(value) {
  const at = isRecord3(value) ? safeHistoryTimestamp(value.at) : void 0;
  if (!isRecord3(value) || at === void 0 || !isDispatchHistoryEvent(value.event)) return null;
  const scopeMode = value.scopeMode === null || value.scopeMode === void 0 ? null : isScopeMode(value.scopeMode) ? value.scopeMode : null;
  const scopeCreatedFrom = safeHistoryTimestamp(value.scopeCreatedFrom);
  const scopeCreatedTo = safeHistoryTimestamp(value.scopeCreatedTo);
  const eventId = boundedInteger2(value.eventId, 1);
  const entry = {
    eventId: eventId ?? 0,
    at,
    batchSequence: value.batchSequence === null || value.batchSequence === void 0 ? null : boundedInteger2(value.batchSequence) ?? null,
    event: value.event,
    scopeMode
  };
  const attempt = boundedInteger2(value.attempt, 1);
  const retryCount = boundedInteger2(value.retryCount);
  const httpStatus = boundedInteger2(value.httpStatus, 100, 599);
  const failureKind = isFailureKind(value.failureKind) ? value.failureKind : void 0;
  const errorType = typeof value.errorType === "string" && value.errorType.length <= 128 ? value.errorType : void 0;
  const errorCode = typeof value.errorCode === "string" && value.errorCode.length <= 128 ? value.errorCode : void 0;
  const retryAfterSeconds = boundedInteger2(value.retryAfterSeconds, 0, 86400);
  const upstreamRequestId = safeReference2(value.upstreamRequestId);
  const nextAt = safeHistoryTimestamp(value.nextAt);
  const waitMs = boundedInteger2(value.waitMs);
  const waitReason = isDispatchHistoryWaitReason(value.waitReason) ? value.waitReason : void 0;
  const agentRunStatus = isAgentRunStatus(value.agentRunStatus) ? value.agentRunStatus : void 0;
  const agentRunIdPresent = typeof value.agentRunIdPresent === "boolean" ? value.agentRunIdPresent : void 0;
  const agentStatusPollCount2 = boundedInteger2(value.agentStatusPollCount, 0, MAX_AGENT_STATUS_POLL_COUNT);
  const agentStatusPollDurationMs = boundedInteger2(value.agentStatusPollDurationMs, 0, MAX_AGENT_TIMING_MS);
  const agentAcceptedToCallbackMs = boundedInteger2(value.agentAcceptedToCallbackMs, 0, MAX_AGENT_TIMING_MS);
  const resultStatus = isResultStatus(value.resultStatus) ? value.resultStatus : void 0;
  const failureStage = value.failureStage === "bounded_query" || value.failureStage === "evidence_recovery" || value.failureStage === "triage_apply" || value.failureStage === "operation_continuation" || value.failureStage === "configuration" ? value.failureStage : void 0;
  const ticketsConsidered = boundedInteger2(value.ticketsConsidered);
  const ticketsCompleted = boundedInteger2(value.ticketsCompleted);
  const ticketsDeferred = boundedInteger2(value.ticketsDeferred);
  const superopsAttempts = boundedInteger2(value.superopsAttempts);
  const superopsRetries = boundedInteger2(value.superopsRetries);
  const runDurationMs = boundedInteger2(value.runDurationMs);
  const notificationCount = boundedInteger2(value.notificationCount, 1);
  const discoveredCount = boundedInteger2(value.discoveredCount);
  const acceptedCount = boundedInteger2(value.acceptedCount);
  const duplicateCount = boundedInteger2(value.duplicateCount);
  const rejectedCount = boundedInteger2(value.rejectedCount);
  const partial = typeof value.partial === "boolean" ? value.partial : void 0;
  const scheduledAt = safeHistoryTimestamp(value.scheduledAt);
  const alarmLatenessMs = boundedInteger2(value.alarmLatenessMs);
  const durationMs = boundedInteger2(value.durationMs);
  const source = isDispatchHistorySource(value.source) ? value.source : void 0;
  const phaseStatus = typeof value.phaseStatus === "string" && DISPATCH_HISTORY_PHASE_STATUSES.has(value.phaseStatus) ? value.phaseStatus : void 0;
  const subscriptionExpirationAt = safeHistoryTimestamp(value.subscriptionExpirationAt);
  const operationId = safeReference2(value.operationId);
  const resultReference = safeReference2(value.resultReference);
  const operationStatus = parseSafeOperationStatus(value.operationStatus);
  const ticketOutcomes = parseSafeTicketOutcomes(value.ticketOutcomes);
  const failureDiagnostics = parseSafeFailureDiagnostics(value.failureDiagnostics);
  const mcpExecution = parseSafeMcpExecution(value.mcpExecution);
  const replayOfEventId = boundedInteger2(value.replayOfEventId, 1);
  const ticketNumber = typeof value.ticketNumber === "string" && SAFE_TICKET_NUMBER_PATTERN.test(value.ticketNumber) ? value.ticketNumber : void 0;
  const operatorConfirmedNoMcpCalls = value.operatorConfirmedNoMcpCalls === true ? true : void 0;
  Object.assign(entry, {
    ...attempt === void 0 ? {} : { attempt },
    ...retryCount === void 0 ? {} : { retryCount },
    ...httpStatus === void 0 ? {} : { httpStatus },
    ...failureKind === void 0 ? {} : { failureKind },
    ...errorType === void 0 ? {} : { errorType },
    ...errorCode === void 0 ? {} : { errorCode },
    ...retryAfterSeconds === void 0 ? {} : { retryAfterSeconds },
    ...upstreamRequestId === void 0 ? {} : { upstreamRequestId },
    ...nextAt === void 0 ? {} : { nextAt },
    ...waitMs === void 0 ? {} : { waitMs },
    ...waitReason === void 0 ? {} : { waitReason },
    ...agentRunStatus === void 0 ? {} : { agentRunStatus },
    ...agentRunIdPresent === void 0 ? {} : { agentRunIdPresent },
    ...agentStatusPollCount2 === void 0 ? {} : { agentStatusPollCount: agentStatusPollCount2 },
    ...agentStatusPollDurationMs === void 0 ? {} : { agentStatusPollDurationMs },
    ...agentAcceptedToCallbackMs === void 0 ? {} : { agentAcceptedToCallbackMs },
    ...resultStatus === void 0 ? {} : { resultStatus },
    ...failureStage === void 0 ? {} : { failureStage },
    ...ticketsConsidered === void 0 ? {} : { ticketsConsidered },
    ...ticketsCompleted === void 0 ? {} : { ticketsCompleted },
    ...ticketsDeferred === void 0 ? {} : { ticketsDeferred },
    ...superopsAttempts === void 0 ? {} : { superopsAttempts },
    ...superopsRetries === void 0 ? {} : { superopsRetries },
    ...runDurationMs === void 0 ? {} : { runDurationMs },
    ...notificationCount === void 0 ? {} : { notificationCount },
    ...discoveredCount === void 0 ? {} : { discoveredCount },
    ...acceptedCount === void 0 ? {} : { acceptedCount },
    ...duplicateCount === void 0 ? {} : { duplicateCount },
    ...rejectedCount === void 0 ? {} : { rejectedCount },
    ...partial === void 0 ? {} : { partial },
    ...scheduledAt === void 0 ? {} : { scheduledAt },
    ...alarmLatenessMs === void 0 ? {} : { alarmLatenessMs },
    ...durationMs === void 0 ? {} : { durationMs },
    ...source === void 0 ? {} : { source },
    ...phaseStatus === void 0 ? {} : { phaseStatus },
    ...subscriptionExpirationAt === void 0 ? {} : { subscriptionExpirationAt },
    ...operationId === void 0 ? {} : { operationId },
    ...resultReference === void 0 ? {} : { resultReference },
    ...operationStatus === void 0 || operationStatus === null ? {} : { operationStatus },
    ...scopeCreatedFrom === void 0 ? {} : { scopeCreatedFrom },
    ...scopeCreatedTo === void 0 ? {} : { scopeCreatedTo },
    ...ticketOutcomes === void 0 || ticketOutcomes === null ? {} : { ticketOutcomes },
    ...failureDiagnostics === void 0 || failureDiagnostics === null ? {} : { failureDiagnostics },
    ...mcpExecution === void 0 || mcpExecution === null ? {} : { mcpExecution },
    ...replayOfEventId === void 0 || replayOfEventId === null ? {} : { replayOfEventId },
    ...ticketNumber === void 0 ? {} : { ticketNumber },
    ...operatorConfirmedNoMcpCalls === void 0 ? {} : { operatorConfirmedNoMcpCalls }
  });
  return entry;
}
__name(normalizedHistoryEntry, "normalizedHistoryEntry");
function initialInboxState() {
  return {
    subscription: null,
    pendingGraphLifecycle: null,
    lastSubscriptionErrorAt: null,
    lastSubscriptionErrorStatus: null,
    lastGraphSweepAt: null,
    lastGraphSweepMessageCount: 0,
    lastGraphSweepPartial: false,
    lastGraphSweepErrorAt: null,
    lastGraphSweepErrorStatus: null,
    lastCreatedWebhookAt: null,
    lastNewMessageSignalAt: null
  };
}
function createInitialState() {
  return {
    seenNotificationFingerprints: [],
    debounceWindowStartedAt: null,
    dueAt: null,
    lastNotificationAt: null,
    pending: false,
    pendingReason: null,
    pendingTriggerId: null,
    pendingNotificationWindowStartedAt: null,
    pendingNotificationWindowEndedAt: null,
    pendingNotificationLookbackMs: null,
    pendingTriggerScope: null,
    pendingDispatchWasQueued: false,
    pendingDispatchWaitReason: null,
    executionPhase: null,
    dispatchAttempt: 0,
    resultDeadlineAt: null,
    triggerSequence: 0,
    cooldownUntil: 0,
    retryCount: 0,
    emptyTargetedRecoveryPending: false,
    lifecycleRecoveryRequested: false,
    lastLifecycleEvent: null,
    lastAcceptedTrigger: null,
    lastResultReport: null,
    lastFailure: null,
    dispatchHistorySequence: 0,
    dispatchHistory: [],
    lastHistoryPrunedAt: null,
    ...initialInboxState(),
    taskGroupInbox: initialInboxState(),
    lastNotificationBatchAt: null,
    lastAcceptedNotificationAt: null,
    lastRejectedNotificationAt: null,
    lastDuplicateNotificationAt: null,
    acceptedNotificationCount: 0,
    rejectedNotificationCount: 0,
    duplicateNotificationCount: 0,
    pendingTicketOutcomes: null,
    runWriteLeases: [],
    acceptedRunLeaseUnknown: false,
    queuedPending: false,
    queuedReason: null,
    queuedNotificationWindowStartedAt: null,
    queuedNotificationWindowEndedAt: null,
    queuedNotificationLookbackMs: null,
    queuedLastNotificationAt: null,
    queuedDebounceWindowStartedAt: null,
    queuedDueAt: null,
    queuedUnavailableRetryCount: 0,
    unavailableRetryWindow: null,
    queuedLifecycleRecoveryRequested: false,
    queuedLastLifecycleEvent: null,
    needsAttentionScope: null,
    needsAttentionScopes: [],
    candidateAttentionFenceActive: false,
    needsAttentionAt: null,
    needsAttentionRetryCount: 0,
    needsAttentionCount: 0,
    reconciliationHold: null,
    reconciliationBacklog: [],
    queueCheckOnly: false,
    sharedRateLimitUntil: null,
    queuedBlockedByAttention: false,
    attentionBlockedWindow: null
  };
}
__name(createInitialState, "createInitialState");
function normalizeState(value) {
  const initial = createInitialState();
  const legacyNeedsAttentionScope = normalizedTriageRunScope(value?.needsAttentionScope);
  const needsAttentionScopes = normalizedNeedsAttentionScopes(
    value?.needsAttentionScopes,
    legacyNeedsAttentionScope
  );
  const persistedHistory = Array.isArray(value?.dispatchHistory) ? value.dispatchHistory.map(normalizedHistoryEntry).filter((entry) => entry !== null).slice(-MAX_DISPATCH_HISTORY) : initial.dispatchHistory;
  let dispatchHistorySequence = boundedInteger2(value?.dispatchHistorySequence) ?? 0;
  const usedEventIds = /* @__PURE__ */ new Set();
  const dispatchHistory = persistedHistory.map((entry) => {
    let eventId = entry.eventId;
    if (eventId <= 0 || usedEventIds.has(eventId)) {
      dispatchHistorySequence = Math.min(1e9, dispatchHistorySequence + 1);
      eventId = dispatchHistorySequence;
    } else {
      dispatchHistorySequence = Math.max(dispatchHistorySequence, eventId);
    }
    usedEventIds.add(eventId);
    return eventId === entry.eventId ? entry : { ...entry, eventId };
  });
  const held = [value?.reconciliationHold, ...(Array.isArray(value?.reconciliationBacklog) ? value.reconciliationBacklog : [])]
    .map(normalizedReconciliationHold).filter(Boolean).sort((a, b) => a.dueAt - b.dueAt);
  const normalized = {
    ...initial,
    ...value,
    taskGroupInbox: { ...initial.taskGroupInbox, ...value?.taskGroupInbox },
    runWriteLeases: Array.isArray(value?.runWriteLeases) ? value.runWriteLeases.filter(lease =>
      isRecord(lease) && typeof lease.triggerId === "string" && Number.isInteger(lease.attempt) &&
      Number.isFinite(lease.issuedAt) && Number.isFinite(lease.expiresAt) &&
      (lease.revokedAt === null || Number.isFinite(lease.revokedAt)) && Array.isArray(lease.authorizedItems))
      .map(lease => ({...lease, authorizedItems: lease.authorizedItems.filter(item => typeof item === "string" && /^\d{1,24}$/.test(item)).slice(0, 500)})).slice(-256) : [],
    emptyTargetedRecoveryPending: value?.emptyTargetedRecoveryPending === true,
    seenNotificationFingerprints: Array.isArray(value?.seenNotificationFingerprints) ? value.seenNotificationFingerprints : initial.seenNotificationFingerprints,
    pendingDispatchWasQueued: value?.pendingDispatchWasQueued === true,
    pendingDispatchWaitReason: isPendingDispatchWaitReason(value?.pendingDispatchWaitReason) ? value.pendingDispatchWaitReason : value?.pendingDispatchWasQueued === true ? "active_agent_run" : null,
    queuedUnavailableRetryCount: boundedInteger2(value?.queuedUnavailableRetryCount) ?? 0,
    unavailableRetryWindow: normalizedUnavailableRetryWindow(value?.unavailableRetryWindow),
    needsAttentionScope: legacyNeedsAttentionScope ?? needsAttentionScopes.at(-1) ?? null,
    needsAttentionScopes,
    candidateAttentionFenceActive: value?.candidateAttentionFenceActive === true,
    needsAttentionAt: epochMilliseconds(value?.needsAttentionAt),
    needsAttentionRetryCount: boundedInteger2(value?.needsAttentionRetryCount) ?? 0,
    needsAttentionCount: boundedInteger2(value?.needsAttentionCount) ?? 0,
    reconciliationHold: held[0] ?? null,
    reconciliationBacklog: held.slice(1),
    queueCheckOnly: value?.pending === true && value.dispatchAttempt === 0 && value.queueCheckOnly === true,
    sharedRateLimitUntil: epochMilliseconds(value?.sharedRateLimitUntil),
    queuedBlockedByAttention: value?.queuedBlockedByAttention === true,
    pendingTicketOutcomes: parseSafeTicketOutcomes(value?.pendingTicketOutcomes) ?? null,
    dispatchHistorySequence,
    dispatchHistory,
    lastHistoryPrunedAt: epochMilliseconds(value?.lastHistoryPrunedAt),
    acceptedRunLeaseUnknown: value?.acceptedRunLeaseUnknown === true,
    attentionBlockedWindow: normalizedAttentionBlockedWindow(value?.attentionBlockedWindow)
  };
  if (normalized.pending && normalized.executionPhase === null) {
    normalized.executionPhase = "pending_dispatch";
  }
  if (!normalized.pending) {
    normalized.executionPhase = null;
    normalized.resultDeadlineAt = null;
    normalized.acceptedRunLeaseUnknown = false;
  } else if (normalized.acceptedRunLeaseUnknown && (normalized.executionPhase !== "awaiting_result" || typeof normalized.lastAcceptedTrigger?.runId === "string")) {
    normalized.acceptedRunLeaseUnknown = false;
  }
  return normalized;
}
__name(normalizeState, "normalizeState");
function appendDispatchHistory(state, entry, now) {
  state.dispatchHistorySequence = Math.min(1e9, state.dispatchHistorySequence + 1);
  state.dispatchHistory.push({
    eventId: state.dispatchHistorySequence,
    ...entry,
    at: new Date(now).toISOString()
  });
  if (state.dispatchHistory.length > MAX_DISPATCH_HISTORY) {
    state.dispatchHistory.splice(0, state.dispatchHistory.length - MAX_DISPATCH_HISTORY);
  }
}
__name(appendDispatchHistory, "appendDispatchHistory");
function isObject(value) {
  return typeof value === "object" && value !== null;
}
__name(isObject, "isObject");
function asNotification(value) {
  if (!isObject(value)) return null;
  const resourceData = isObject(value.resourceData) ? { id: typeof value.resourceData.id === "string" ? value.resourceData.id : void 0 } : void 0;
  return {
    id: typeof value.id === "string" ? value.id : void 0,
    subscriptionId: typeof value.subscriptionId === "string" ? value.subscriptionId : void 0,
    clientState: typeof value.clientState === "string" ? value.clientState : void 0,
    changeType: typeof value.changeType === "string" ? value.changeType : void 0,
    lifecycleEvent: typeof value.lifecycleEvent === "string" ? value.lifecycleEvent : void 0,
    resource: typeof value.resource === "string" ? value.resource : void 0,
    subscriptionExpirationDateTime: typeof value.subscriptionExpirationDateTime === "string" ? value.subscriptionExpirationDateTime : void 0,
    resourceData
  };
}
__name(asNotification, "asNotification");
function selectNotificationCollection(value) {
  if (!isObject(value) || !Array.isArray(value.value)) return null;
  return {
    value: value.value.map(asNotification).filter((item) => item !== null)
  };
}
__name(selectNotificationCollection, "selectNotificationCollection");
function fnv1a(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
__name(fnv1a, "fnv1a");
function notificationFingerprint(notification, index) {
  const messageIdentity = notification.resourceData?.id ?? notification.resource ?? notification.id;
  const identity = [
    messageIdentity,
    notification.changeType,
    notification.lifecycleEvent
  ].filter(Boolean).join("");
  return fnv1a(identity || `empty-${index}`);
}
__name(notificationFingerprint, "notificationFingerprint");
function increment(value) {
  return Math.min(Number.MAX_SAFE_INTEGER, value + 1);
}
__name(increment, "increment");
function equalSecret(expected, actual) {
  if (!actual || expected.length !== actual.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ actual.charCodeAt(index);
  }
  return difference === 0;
}
__name(equalSecret, "equalSecret");
function cleanupSeen(state, now) {
  state.seenNotificationFingerprints = state.seenNotificationFingerprints.filter((item) => now - item.seenAt <= SEEN_NOTIFICATION_TTL_MS).slice(-MAX_SEEN_NOTIFICATIONS);
}
__name(cleanupSeen, "cleanupSeen");
function dispatchDelayMs(config) {
  return config.debounceMs + (config.fastTargetedModeEnabled ? config.fastIngestionGraceMs : 0);
}
__name(dispatchDelayMs, "dispatchDelayMs");
function maxDispatchDelayMs(config) {
  return config.maxDebounceMs + (config.fastTargetedModeEnabled ? config.fastIngestionGraceMs : 0);
}
__name(maxDispatchDelayMs, "maxDispatchDelayMs");
function notificationWindowDurationMs(config) {
  return config.debounceMs + config.cooldownMs + maxDispatchDelayMs(config);
}
__name(notificationWindowDurationMs, "notificationWindowDurationMs");
function nextPendingTriggerId(state) {
  state.triggerSequence += 1;
  return `triage-${state.triggerSequence}-${crypto.randomUUID()}`;
}
__name(nextPendingTriggerId, "nextPendingTriggerId");
function currentBatchIsFrozen(state) {
  // Only an active/persisted dispatch lease freezes registration. Deferred
  // retries and quarantined scopes are independent work; they must not turn a
  // later email into a global queue lock.
  return state.pending && (state.pendingTriggerScope !== null || state.pendingDispatchWasQueued === true || state.pendingDispatchWaitReason !== null) || state.queuedBlockedByAttention && state.attentionBlockedWindow === null;
}
__name(currentBatchIsFrozen, "currentBatchIsFrozen");
function registerLifecycleEvent(state, event, config, now) {
  if (currentBatchIsFrozen(state)) {
    state.queuedPending = true;
    if (config.scopeMode !== "new-email-tickets" || state.queuedNotificationWindowStartedAt === null) {
      state.queuedReason = "lifecycle";
      state.queuedDueAt = now;
    }
    state.queuedLifecycleRecoveryRequested = true;
    state.queuedLastLifecycleEvent = event;
    return;
  }
  state.lifecycleRecoveryRequested = true;
  state.lastLifecycleEvent = event;
  state.pending = true;
  if (config.scopeMode !== "new-email-tickets" || state.pendingNotificationWindowStartedAt === null) {
    state.pendingReason = "lifecycle";
  }
  state.executionPhase = "pending_dispatch";
  if (state.pendingReason === "lifecycle") {
    state.debounceWindowStartedAt = null;
    state.dueAt = now;
  }
  state.pendingTriggerId ??= nextPendingTriggerId(state);
}
__name(registerLifecycleEvent, "registerLifecycleEvent");
function registerCreatedNotification(state, config, now, lookbackMs) {
  // Never consume a late notification in a window that cannot give its ticket
  // the configured ingestion grace. Preserve the first batch's bounded deadline
  // and retain overflow in the existing next-window queue instead.
  const exceedsIngestionDeadline = config.fastTargetedModeEnabled && state.pending &&
    state.debounceWindowStartedAt !== null &&
    now + dispatchDelayMs(config) > state.debounceWindowStartedAt + maxDispatchDelayMs(config);
  if (currentBatchIsFrozen(state) || exceedsIngestionDeadline || state.queuedPending && state.queuedUnavailableRetryCount > 0) {
    state.queuedPending = true;
    if (config.scopeMode === "new-email-tickets" || state.queuedReason !== "lifecycle") {
      state.queuedReason = "new_message";
    }
    state.queuedLastNotificationAt = now;
    state.queuedNotificationWindowStartedAt ??= now;
    state.queuedNotificationWindowEndedAt = Math.max(
      state.queuedNotificationWindowEndedAt ?? now,
      now + notificationWindowDurationMs(config)
    );
    state.queuedNotificationLookbackMs = Math.max(
      state.queuedNotificationLookbackMs ?? 0,
      lookbackMs
    );
    const windowStart2 = state.queuedDebounceWindowStartedAt ?? now;
    state.queuedDebounceWindowStartedAt ??= windowStart2;
    const newDueAt = now + dispatchDelayMs(config);
    state.queuedDueAt = Math.max(
      state.queuedDueAt ?? newDueAt,
      newDueAt
    );
    return;
  }
  state.lastNotificationAt = now;
  state.pending = true;
  if (config.scopeMode === "new-email-tickets" || state.pendingReason !== "lifecycle") {
    state.pendingReason = "new_message";
  }
  state.executionPhase = "pending_dispatch";
  state.pendingTriggerId ??= nextPendingTriggerId(state);
  state.pendingNotificationWindowStartedAt ??= now;
  state.pendingNotificationLookbackMs = Math.max(
    state.pendingNotificationLookbackMs ?? 0,
    lookbackMs
  );
  state.pendingNotificationWindowEndedAt ??= state.pendingNotificationWindowStartedAt + notificationWindowDurationMs(config);
  const windowStart = state.debounceWindowStartedAt ?? now;
  state.debounceWindowStartedAt ??= windowStart;
  if (state.pendingReason === "new_message") {
    state.dueAt = Math.min(
      windowStart + maxDispatchDelayMs(config),
      now + dispatchDelayMs(config)
    );
  }
}
__name(registerCreatedNotification, "registerCreatedNotification");
function registerNotifications(state, collection, expectedClientState, config, now, lookbackMs = config.newEmailLookbackMs, sweepInbox = null) {
  cleanupSeen(state, now);
  if (collection.value.length > 0) state.lastNotificationBatchAt = now;
  let accepted = 0;
  let duplicates = 0;
  let rejected = 0;
  const lifecycleEvents = [];
  const dualInbox = hasTaskGroupInbox(config);
  for (const [index, notification] of collection.value.entries()) {
    // Only the internal sweep can supply an inbox directly. In dual mode a
    // webhook must match a current subscription, even for lifecycle events.
    const inbox = sweepInbox ?? (!dualInbox ? state :
      notification.subscriptionId && notification.subscriptionId === state.subscription?.id ? state :
      notification.subscriptionId && notification.subscriptionId === state.taskGroupInbox.subscription?.id ? state.taskGroupInbox : null);
    if (!inbox || !expectedClientState || !equalSecret(expectedClientState, notification.clientState)) {
      rejected += 1;
      state.rejectedNotificationCount = increment(state.rejectedNotificationCount);
      state.lastRejectedNotificationAt = now;
      continue;
    }
    if (dualInbox && ["missed", "subscriptionRemoved", "reauthorizationRequired"].includes(notification.lifecycleEvent)) {
      // The next maintenance tick renews or replaces only this subscription.
      // The regular safety sweep runs regardless. Lifecycle events are not mail.
      lifecycleEvents.push(notification.lifecycleEvent);
      if (notification.lifecycleEvent !== "missed" && inbox.pendingGraphLifecycle !== "subscriptionRemoved") {
        inbox.pendingGraphLifecycle = notification.lifecycleEvent;
      }
      continue;
    }
    if (!sweepInbox && notification.changeType === "created") inbox.lastCreatedWebhookAt = now;
    const fingerprint = (inbox === state ? "" : "tg:") + notificationFingerprint(notification, index);
    if (state.seenNotificationFingerprints.some((item) => item.fingerprint === fingerprint)) {
      duplicates += 1;
      state.duplicateNotificationCount = increment(state.duplicateNotificationCount);
      state.lastDuplicateNotificationAt = now;
      continue;
    }
    state.seenNotificationFingerprints.push({ fingerprint, seenAt: now });
    if (notification.lifecycleEvent === "missed" || notification.lifecycleEvent === "subscriptionRemoved" || notification.lifecycleEvent === "reauthorizationRequired") {
      lifecycleEvents.push(notification.lifecycleEvent);
      registerLifecycleEvent(state, notification.lifecycleEvent, config, now);
      continue;
    }
    if (notification.changeType !== "created") {
      rejected += 1;
      state.rejectedNotificationCount = increment(state.rejectedNotificationCount);
      state.lastRejectedNotificationAt = now;
      continue;
    }
    accepted += 1;
    inbox.lastNewMessageSignalAt = now;
    state.acceptedNotificationCount = increment(state.acceptedNotificationCount);
    state.lastAcceptedNotificationAt = now;
    registerCreatedNotification(state, config, now, lookbackMs);
  }
  cleanupSeen(state, now);
  return {
    accepted,
    duplicates,
    rejected,
    lifecycleEvents,
    scheduledAt: state.dueAt ?? state.queuedDueAt
  };
}
__name(registerNotifications, "registerNotifications");
function makeDueForDispatch(state, now) {
  if (state.dueAt === null || state.dueAt > now) return false;
  if (state.executionPhase === "awaiting_result") return false;
  state.dueAt = null;
  state.debounceWindowStartedAt = null;
  state.pending = true;
  state.executionPhase = "pending_dispatch";
  return true;
}
__name(makeDueForDispatch, "makeDueForDispatch");
function resetPendingDispatch(state) {
  state.queueCheckOnly = false;
  state.queueCheckBypass = false;
  state.debounceWindowStartedAt = null;
  state.dueAt = null;
  state.pending = false;
  state.pendingReason = null;
  state.pendingTriggerId = null;
  state.pendingNotificationWindowStartedAt = null;
  state.pendingNotificationWindowEndedAt = null;
  state.pendingNotificationLookbackMs = null;
  state.pendingTriggerScope = null;
  state.pendingDispatchWasQueued = false;
  state.pendingDispatchWaitReason = null;
  state.executionPhase = null;
  state.dispatchAttempt = 0;
  state.resultDeadlineAt = null;
  state.retryCount = 0;
  state.emptyTargetedRecoveryPending = false;
  state.pendingTicketOutcomes = null;
  state.acceptedRunLeaseUnknown = false;
}
__name(resetPendingDispatch, "resetPendingDispatch");
function resetQueuedDispatch(state) {
  state.queuedPending = false;
  state.queuedReason = null;
  state.queuedNotificationWindowStartedAt = null;
  state.queuedNotificationWindowEndedAt = null;
  state.queuedNotificationLookbackMs = null;
  state.queuedLastNotificationAt = null;
  state.queuedDebounceWindowStartedAt = null;
  state.queuedDueAt = null;
  state.queuedUnavailableRetryCount = 0;
  state.queuedLifecycleRecoveryRequested = false;
  state.queuedLastLifecycleEvent = null;
  state.queuedBlockedByAttention = false;
}
__name(resetQueuedDispatch, "resetQueuedDispatch");
function promoteQueuedDispatch(state, now, config) {
  if (!state.queuedPending || state.queuedBlockedByAttention && state.attentionBlockedWindow === null || state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > now) return false;
  const hasEmailWindow = state.queuedNotificationWindowStartedAt !== null;
  if (config.scopeMode === "new-email-tickets" && !hasEmailWindow) {
    state.lifecycleRecoveryRequested ||= state.queuedLifecycleRecoveryRequested;
    state.lastLifecycleEvent ??= state.queuedLastLifecycleEvent;
    resetQueuedDispatch(state);
    return false;
  }
  state.pending = true;
  state.pendingDispatchWasQueued = true;
  state.pendingDispatchWaitReason = "active_agent_run";
  state.pendingReason = config.scopeMode === "new-email-tickets" && hasEmailWindow ? "new_message" : state.queuedReason;
  state.pendingTriggerId = nextPendingTriggerId(state);
  state.pendingNotificationWindowStartedAt = state.queuedNotificationWindowStartedAt;
  state.pendingNotificationWindowEndedAt = state.queuedNotificationWindowEndedAt ?? (state.queuedNotificationWindowStartedAt === null ? null : state.queuedNotificationWindowStartedAt + notificationWindowDurationMs(config));
  state.pendingNotificationLookbackMs = state.queuedNotificationLookbackMs;
  state.lastNotificationAt = state.queuedLastNotificationAt;
  state.debounceWindowStartedAt = state.queuedDebounceWindowStartedAt;
  state.dueAt = Math.max(now, state.queuedDueAt ?? now);
  state.pendingTriggerScope = null;
  state.executionPhase = "pending_dispatch";
  state.dispatchAttempt = 0;
  state.resultDeadlineAt = null;
  state.retryCount = Math.min(config.resultMaxRetries, state.queuedUnavailableRetryCount);
  state.emptyTargetedRecoveryPending = false;
  state.lifecycleRecoveryRequested = state.queuedLifecycleRecoveryRequested;
  state.lastLifecycleEvent = state.queuedLastLifecycleEvent;
  resetQueuedDispatch(state);
  return true;
}
__name(promoteQueuedDispatch, "promoteQueuedDispatch");
function promoteUnavailableRetryDispatch(state, now, config) {
  const retry = state.unavailableRetryWindow;
  if (retry === null || retry.dueAt > now || state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > now) return false;
  state.pending = true;
  state.pendingDispatchWasQueued = true;
  state.pendingDispatchWaitReason = "unavailable_retry";
  state.pendingReason = "new_message";
  state.pendingTriggerId = nextPendingTriggerId(state);
  state.pendingNotificationWindowStartedAt = retry.notificationWindowStartedAt;
  state.pendingNotificationWindowEndedAt = retry.notificationWindowEndedAt;
  state.pendingNotificationLookbackMs = retry.notificationLookbackMs;
  state.lastNotificationAt = retry.lastNotificationAt;
  state.debounceWindowStartedAt = retry.debounceWindowStartedAt;
  state.dueAt = now;
  state.pendingTriggerScope = retry.scope;
  state.executionPhase = "pending_dispatch";
  state.dispatchAttempt = 0;
  state.resultDeadlineAt = null;
  state.retryCount = Math.min(config.resultMaxRetries, retry.retryCount);
  state.emptyTargetedRecoveryPending = false;
  state.unavailableRetryWindow = null;
  return true;
}
__name(promoteUnavailableRetryDispatch, "promoteUnavailableRetryDispatch");
function markAccepted(state, now, record, cooldownMs) {
  resetPendingDispatch(state);
  state.cooldownUntil = now + cooldownMs;
  state.lastAcceptedTrigger = {
    triggerId: record.triggerId,
    acceptedAt: new Date(now).toISOString(),
    scopeMode: record.scopeMode,
    conversationUrl: record.conversationUrl,
    runId: record.runId,
    triggerUrl: record.triggerUrl
  };
}
__name(markAccepted, "markAccepted");
function markAcceptedAwaitingResult(state, now, record, cooldownMs, watchdogMs) {
  const resultDeadlineAt = now + watchdogMs;
  state.pending = true;
  state.executionPhase = "awaiting_result";
  state.dispatchAttempt = record.attempt;
  state.resultDeadlineAt = resultDeadlineAt;
  state.dueAt = resultDeadlineAt;
  state.debounceWindowStartedAt = null;
  state.cooldownUntil = now + cooldownMs;
  state.lastAcceptedTrigger = {
    triggerId: record.triggerId,
    attempt: record.attempt,
    acceptedAt: new Date(now).toISOString(),
    scopeMode: record.scopeMode,
    conversationUrl: record.conversationUrl,
    runId: record.runId,
    triggerUrl: record.triggerUrl
  };
  state.lastFailure = null;
  state.acceptedRunLeaseUnknown = false;
  return resultDeadlineAt;
}
__name(markAcceptedAwaitingResult, "markAcceptedAwaitingResult");
function markFailure(state, kind, now, retryAt) {
  state.lastFailure = {
    kind,
    recordedAt: new Date(now).toISOString(),
    retryAt: retryAt === void 0 ? void 0 : new Date(retryAt).toISOString()
  };
}
__name(markFailure, "markFailure");
function retryDelayMs(retryCount) {
  const exponent = Math.max(0, Math.min(retryCount - 1, 4));
  return Math.min(30 * 60 * 1e3, 60 * 1e3 * 2 ** exponent);
}
__name(retryDelayMs, "retryDelayMs");
function targetedConfigurationRetryDelayMs(retryCount) {
  const exponent = Math.max(0, Math.min(retryCount - 1, 3));
  return Math.min(2 * 60 * 1e3, 15 * 1e3 * 2 ** exponent);
}
__name(targetedConfigurationRetryDelayMs, "targetedConfigurationRetryDelayMs");
function targetedReconciliationRetryDelayMs(retryCount) {
  const exponent = Math.max(0, Math.min(retryCount - 1, 2));
  return Math.min(2 * 60 * 1e3, 30 * 1e3 * 2 ** exponent);
}
__name(targetedReconciliationRetryDelayMs, "targetedReconciliationRetryDelayMs");

// src/trigger-client.ts
function isRecord4(value) {
  return typeof value === "object" && value !== null;
}
__name(isRecord4, "isRecord");
function safeErrorField(value) {
  return typeof value === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(value) ? value : void 0;
}
__name(safeErrorField, "safeErrorField");
function safeErrorMessage(value) {
  if (typeof value !== "string") return void 0;
  let normalized = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (normalized.length === 0) return void 0;
  normalized = normalized.replace(/Bearer\s+\S+/gi, "Bearer [redacted]").replace(/((?:token|secret|password|api[_-]?key|authorization|cookie)\s*[:=]\s*)\S+/gi, "$1[redacted]").replace(/https?:\/\/\S+/gi, "[redacted-url]").replace(/[A-Za-z]:\\[^\s)\"']+/g, "[redacted-path]").replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]");
  return normalized.length > 512 ? `${normalized.slice(0, 512)}...` : normalized;
}
__name(safeErrorMessage, "safeErrorMessage");
function safeRetryAfterSeconds(response) {
  const raw = response.headers.get("Retry-After")?.trim();
  if (!raw) return void 0;
  const seconds = Number(raw);
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400) return void 0;
  return Math.floor(seconds);
}
__name(safeRetryAfterSeconds, "safeRetryAfterSeconds");
function safeApiTriggerId(value) {
  if (!value) return void 0;
  try {
    const match = new URL(value).pathname.match(/\/workspace_agents\/(agtch_[^/]+)\/trigger$/);
    return match?.[1];
  } catch {
    return void 0;
  }
}
__name(safeApiTriggerId, "safeApiTriggerId");
function safeRunStatus(value) {
  return value === "queued" || value === "in_progress" || value === "suspended" || value === "completed" || value === "failed" ? value : void 0;
}
__name(safeRunStatus, "safeRunStatus");
async function readSafeErrorMetadata2(response) {
  const headerRequestId = safeErrorField(
    response.headers.get("x-request-id")?.trim() ?? response.headers.get("request-id")?.trim()
  );
  let body;
  try {
    body = await response.clone().json();
  } catch {
    return headerRequestId === void 0 ? {} : { requestId: headerRequestId };
  }
  if (!isRecord4(body)) return headerRequestId === void 0 ? {} : { requestId: headerRequestId };
  const nestedError = isRecord4(body.error) ? body.error : body;
  return {
    errorType: safeErrorField(nestedError.type ?? nestedError.error_type),
    errorCode: safeErrorField(nestedError.code ?? nestedError.error_code),
    requestId: safeErrorField(
      body.request_id ?? body.requestId ?? nestedError.request_id
    ) ?? headerRequestId,
    errorMessage: safeErrorMessage(nestedError.message ?? body.message)
  };
}
__name(readSafeErrorMetadata2, "readSafeErrorMetadata");
function isExplicitChannelUnavailableResponse(status, errorMetadata) {
  return status === 409 && errorMetadata.errorType === "invalid_request_error" && errorMetadata.errorMessage?.replace(/[.!?]+$/, "").trim().toLowerCase() === "the workspace agent trigger is not currently available";
}
__name(isExplicitChannelUnavailableResponse, "isExplicitChannelUnavailableResponse");
function buildAgentInput(triggerId, scope, attempt = 1, resultCallbackEnabled = false, captureEnabled = true, reassessment) {
  const preparationInstructions = [
    "",
    "Use only records returned by the bounded query. excludedByPriorOperationCount belongs to earlier operations and is outside this batch. If validation splits a proposal into eligibleCandidateTicketNumbers and deferredCandidateTicketNumbers, use the one allowed correction immediately to prepare just the eligible numbers and their matching actions, with unchanged evidence. Keep the others deferred. This never applies after a denial, intent or apply.",
    "Before read-only preparation, check every assigned ticket, including an existing TaskGroup assignment. Set actions[i].expectedClient to the exact client string from that same immutable ticket's frozen evidence, preserving case and spaces. Omit expectedClientHash and both target client fields. Only an explicit client:null permits fallback. Missing or conflicting evidence blocks the ticket. If the tool reports expected_client_missing, only the existing single construction correction may fill an omitted name from complete original evidence. Never replace a supplied value, refresh a timestamp, or correct a mismatch. Preserve any preparationIssue code as a diagnostic only.",
    ...(reassessment ? [
      `FRESH PRE-WRITE REASSESSMENT ${reassessment.generation} of at most 2: the previous Agent failed after preparation and the server fenced it before any write intent, write check or durable operation. This is a new assessment, not approval to replay its old plan.`,
      "Keep the original bounded query and frozen candidate identities. The MCP reuses that candidate query and starts a separate fresh evidence checkpoint. Recover current ticket state and private notes again before preparing anything. If staff changed a ticket's updatedTime or status, preserve their work and report a protected stale/skip outcome; never refresh the old expectations to force an apply. Skip an already present canonical TRIAGE SUMMARY. Rebuild a fresh prepared plan only for unchanged, verified eligible tickets and pass it through the normal action review, stale checks, note dedupe and final verification. Never replay a prior mutation, bypass a denial or widen the candidate set. Report the result or the original durable operation handoff normally."
    ] : []),
    "Preparation construction preflight (before BOTH the first call and its one permitted correction): EVERY actions[i] must include expectedTicketId copied from the SAME frozen candidate's immutable ID, plus action and the frozen expectations. Include ticketNumber copied from displayId whenever the exposed preparation schema requires it. The current read-only preparer can derive an omitted ticketNumber by canonical immutable-ID lookup inside the exact expectedCandidateTicketNumbers fence; the fence alone never supplies identity. Never map by array position, refresh frozen timestamps, guess an ID, widen the set or enable overrides. A supplied identity conflict remains terminal and must not be repaired. If an older schema rejects an omitted ticketNumber, the one correction must add that missing field from the SAME frozen candidate. The complete returned preparedPlan always includes every ticketNumber; copy it unchanged into the separately reviewed apply. An unresolved construction error stops before intent/apply and is reported as validation.",
    "Policy contract version: 2026-10-04.1. Before any intent report or apply, call the read-only superops_tickets_prepare_triage_plan with the complete frozen eligible proposal and batchId equal to this Trigger ID. Require ok:true, complete:true, operationCreated:false and this policyContractVersion. Copy the entire preparedPlan unchanged, including preparationFingerprint and the returned dryRun:false, into the intent and the ONE reviewed apply call. Do not add dryRun or change defaults afterward. A checksum and preparation result never grant approval. Correct a construction error at most once by repeating read-only preparation using supported evidence, before any apply exists. This single allowance also permits ONE new complete preparation of eligibleCandidateTicketNumbers after a partial preparation; retain deferredCandidateTicketNumbers as explicit callback deferrals and copy the original frozen fences. Never apply a partial prepared plan or repair an immutable identity mismatch. After ANY actual apply response, even zero-call validation, do not resubmit or repair under the same operation ID. Terminal ledger status stops regardless of callback stage or replaySafe. Any observed platform denial remains terminal. Missing preparation action or contract mismatch is configuration failure before writes."
  ];
  const captureInstructions = captureEnabled ? [
    "",
    "Private diagnostic capture is enabled for this run. On every superops_* MCP call, include triageCapture exactly as {triggerId: the Trigger ID below, attempt: the dispatch attempt below}. This is diagnostic metadata; the SuperOps MCP removes it before executing the tool.",
    "Immediately before calling superops_tickets_apply_triage_plan, call triage_apply_intent_report with this Trigger ID, this dispatch attempt, and applyArguments equal to an exact copy of the complete argument object you are about to pass to the apply tool, including triageCapture and every action, note, target value, expectation, default, and safety flag. Do not simplify, omit, or paraphrase fields. The report only records intent; it is not approval and does not change or bypass the apply tool's safety review. If the report is not accepted, do not call apply.",
    "Keep the two tool results distinct: triage_apply_intent_report returns a diagnostic capture receipt, NOT an apply result. A recorded or duplicate receipt has no operation ID because the reporter does not invoke apply or make any SuperOps request. Do not resubmit or change the recorded plan merely to obtain an operation ID. After an accepted capture, if and only if no actual apply has been attempted and no denial has occurred, the existing workflow's next tool is superops_tickets_apply_triage_plan with that same complete argument object, subject to its normal review and safety checks. If an actual apply was already attempted and its result is missing or ambiguous, retain the no-blind-replay safeguard. The capture receipt says nothing about earlier apply attempts. Any observed denial remains terminal; never use the receipt as authorization or permission to retry.",
    "Never include API keys, bearer tokens, OAuth tokens, or other credentials in the capture report. The existing MCP credential sanitizer remains in effect."
  ] : [];
  const resultCallbackInstructions = resultCallbackEnabled ? [
    "",
    "Result callback required: true",
    `Dispatch attempt: ${attempt}`,
    "Callback contract preflight (before any SuperOps action, no network call required): check the exposed triage_result_report input schema supports metadata.operationStatus, metadata.ticketOutcomes, and metadata.mcpExecution. If one is absent, report terminal_failure with failureStage=configuration and safe errorCode=callback_schema_stale using only supported fields, then stop without any SuperOps read or write. Do not test this by making an invalid callback or bypass a denied action. If the callback action itself is unavailable, stop and explicitly identify that configuration error. Otherwise proceed with the bounded query; the connector's display version alone is not a failure.",
    "Before ending, call triage_result_report exactly once with this Trigger ID and dispatch attempt. It is the NEXT action on every exit, before final prose, including failures, denials, empty queries and scheduled continuation handoffs. A query_already_completed rejection is not an accepted callback: follow its instruction to continue this same attempt using the already successful frozen query, then send the actual final or later-stage failure callback. Do not repeat that query or the rejected pending claim.",
    "Failure explanation (required, safe metadata only): apply_not_attempted describes an outcome, not a cause. When apply was not called, include failureDiagnostics using the existing stage/errorType/errorCode fields. Use the observed cause: missing_required_evidence, missing_client_identity, missing_field_options, plan_validation_failed, tool_unavailable, permission_denied, unacceptable_risk, or reason_unavailable if the cause genuinely cannot be established. Never guess a permission/risk denial. Keep any observed denial terminal; do not retry or bypass it. For a tool failure, copy its safe mcpExecution.failureDiagnostics and requestTrace exactly, retaining dispatcherRequestId, dispatcherState and errorClass. Do not substitute the last successful read as the failing call. A local timeout with no httpStatus must remain without httpStatus: never invent HTTP 400/429/502 or claim an upstream rate limit. In the Agent conversation, explain the missing prerequisite without reproducing customer content or secrets. Do not put free-text customer details in callback metadata.",
    "ZERO-CANDIDATE SHORT-CIRCUIT (mandatory immediately after the first query): if superops_tickets_query returns pagination.complete=true, pagination.truncated=false, errors=[], and records=[], call triage_result_report immediately with status=complete, failureStage=bounded_query, ticketsConsidered=0, ticketsCompleted=0, ticketsDeferred=0, and ticketOutcomes=[]; call no evidence recovery, history, field-options, apply, operation, or other action, do not invent mcpExecution, and stop. This conclusive empty result is still followed only by the Worker's single bounded ingestion recovery; do not widen the window or queue.",
    "Use complete only after the bounded run is complete with verified final effects or protected no-write skips, or after a scheduled pending durable continuation is confirmed by its safe operation state. Before apply, an unusable server-owned readRecoveryDurable:true, dispatcherPending:true result uses retryable_read_pending with its returned bounded retry time: the coordinator resumes the SAME durable read receipt for the SAME exact query in a fresh invocation, never a replacement read or widened window. Every non-complete callback, including retryable_read_pending, must retain the returned safe failureDiagnostics and the real mcpExecution failureDiagnostics/requestTrace from all response text blocks. Otherwise use retryable_rate_limit only when a SuperOps read rate limit prevents completion before apply; use terminal_failure for a terminal durable failure, unscheduled continuation, ambiguity, or other non-retryable failure. Never invent an upstream HTTP status or throttle from a pending dispatcher receipt.",
    "Include only the tool's bounded safe metadata; safe ticket display numbers are allowed only in ticketOutcomes and operationStatus.ticketNumbers, never ticket, email, note, or customer content.",
    "Correlation rule: pass this exact Trigger ID as batchId to the single superops_tickets_apply_triage_plan call in this attempt. The MCP assigns stable child operation identities to disjoint approved subsets; never invent or change an operation ID, repeat an apply within the attempt, or widen the fixed candidate set. Before replay or continuation always use the returned durable operation status.",
    `Ticket outcome telemetry: include metadata.ticketOutcomes with exactly one entry for every candidate from the bounded snapshot. Use only the safe display ticketNumber plus outcome completed, skipped, deferred, failed, or not_attempted. stage must be one of ${[...TICKET_STAGES].join(", ")}; reasonCode must be one of ${[...TICKET_REASON_CODES].join(", ")}. A detailed cause code belongs only in failureDiagnostics.errorCode, never ticketOutcomes.reasonCode. For preparation validation failure use status=terminal_failure, metadata.failureStage=triage_apply, ticketOutcomes[i].outcome=not_attempted, ticketOutcomes[i].stage=triage_apply, ticketOutcomes[i].reasonCode=validation, and failureDiagnostics[{stage:triage_apply,errorType:validation,errorCode:plan_validation_failed}]. plan_validation_failed is NOT an allowed reasonCode. Before the ONE callback, check each outcome against these enums and retain observed tool diagnostics separately; do not fabricate mcpExecution for a platform schema rejection. Include an entry for a verified existing-note skip, a deferred evidence result, a stale/validation failure, and every item that was not reached. Use an empty array only when the bounded query conclusively returned no candidates. Never include subject, requester, company, email text, note text, or a free-text reason.`,
    "Durable operation telemetry: when superops_tickets_apply_triage_plan returns an operation object, copy only its safe outcome into metadata.operationStatus: state, continuationRequired, pendingCount, failedCount, partialWriteCount, ambiguousWriteCount, waitingForRateLimitCount, continuationCount, terminalFailureClass from operation.errorClass when present, replaySafe, humanReconciliationRequired, and ticketNumbers only from operation.items[*].itemId. Copy operationId/resultReference from the returned safe references. A state of Running, ContinuationRequired, or Rescheduled with schedulingSucceeded:true, ambiguousWriteCount:0 and no humanReconciliationRequired flag is a pending handoff: report complete with pending items explicitly deferred and stop without another apply. partialWriteCount>0 during this acknowledged handoff is saved progress, not a terminal failure. Read the returned state and counts before interpreting an outer error or old summary. A state of CompletedWithFailures, Failed, or Cancelled, an unscheduled continuation, any ambiguousWriteCount greater than zero, or humanReconciliationRequired=true is terminal failure/human reconciliation: report terminal_failure and never replay the window or mutation. Do not invent missing operation fields.",
    "MCP execution telemetry: whenever any triage MCP response contains a safe mcpExecution block, copy the returned schema-valid fields into callback metadata.mcpExecution, including executionTraceId, invocationId, operationId, toolName, durationMs, subrequestsUsed, retryCount, requestsByType, requestTrace, retryTrace, requestTraceTruncated, and failureDiagnostics when present. This applies to validation, rate-limit, partial, and terminal responses; never omit the block because the run failed. Use only keys, types and enum values in the exposed reporter schema. In each requestTrace preserve the original one-based index, provider and exact operationName, including dots and case in dispatcherRead.checkpointDelivered. Do not derive indices or add unsupported execution wrapper fields. Check the zero-candidate bounded_query callback against the same schema before submission. Copy failureDiagnostics exactly, including the short sanitized message when present. Do not copy raw failureReason, terminalFailureReason, request bodies, GraphQL, headers, tokens, ticket/customer content, or free-text explanations into the callback. If a response genuinely contains no safe mcpExecution block, omit mcpExecution only then and report the bounded failure stage.",
    "Live v6 telemetry compatibility: the apply response may expose the safe execution object under the top-level key execution, not mcpExecution. When execution is present, normalize only these fields into metadata.mcpExecution: executionTraceId, invocationId, operationId, toolName, durationMs; execution.subrequests.used/budget/safetyMargin to subrequestsUsed/subrequestBudget/subrequestSafetyMargin; execution.retries.count to retryCount; and execution.requestsByType to requestsByType. Omit absent requestTrace, retryTrace, or failureDiagnostics fields; do not pass the raw execution wrapper or invent values. If an Agent/app risk gate rejects apply before SuperOps execution, no mcpExecution or operationId may exist: report terminal_failure with failureStage triage_apply, exact candidate counts/outcomes, and any safe failureDiagnostics, never complete or replay."
  ] : [];
  if (scope.mode === "new-email-tickets") {
    return [
      "Run the automated SuperOps triage for only the newly created email tickets in this bounded window.",
      "Do not triage the rest of the New Calls queue.",
      "Evidence budget for this email run: after the complete scoped query, call superops_tickets_triage_evidence_recover with exactly ONE immutable ticket ID per call. Collect each candidate separately, sequentially, using the same trigger and attempt, with conversations and private notes enabled. The connector's ten-ID schema maximum is not the safe working size. Do not repeat successful reads within an attempt. Keep the original frozen candidates, one combined eligible proposal, one reviewed apply and one callback. If a read remains pending, follow the durable pending-read and partial-evidence rules below. Never infer empty content or a missing note from a failed read.",
      "A successful evidence read alone is never a completed ticket. If a run stops before apply, report recovered but unprocessed candidates as deferred, unless the existing note or verified operation proves prior completion. Keep the original candidate count. Never count a drafted or prepared action as a verified update.",
      "The Worker has already validated and supplied the scope. Do not report a configuration failure merely because the attached connector is labelled v6 or the runtime namespaces an action; match the action by its description and make the bounded query first after any required callback contract preflight. Use configuration failure only when the supplied scope itself is missing/malformed, no matching action is actually exposed, or the required callback contract is stale.",
      'V2 first-pass gate: use policyMode "email-new-calls-v2". During the current-triage-first stabilization stage, do not call Ticket History MCP, Supabase, or any history/similarity/recurrence/emerging search. Set every required historyAssessment dimension to unknown and resultState to degraded; omit all history/emerging note sections and never imply history was checked or that no history exists. Complete bounded current-ticket evidence and the single safe apply without delaying for history; preserve exact-window, identity, content, stale-write, client, deduplication, verification, and no-replay safeguards.',
      "Email routing rule: this is a customer-email intake workflow. Any ticket that needs a human or engineer reply, clarification, investigation, or follow-up must remain in New Calls: use policyDisposition customer_request, manual_intake, or engineer_review as appropriate, but always use action leave and omit target.status. Never use action update or set Awaiting Engineer in email-new-calls-v2. Only a conclusively no-action item may use resolve_no_action with action resolve.",
      "Concurrent engineer-edit rule: expectedUpdatedTime is the hard concurrency fence. If a candidate's updatedTime changed after the bounded snapshot, classify that candidate as skipped with reasonCode stale, do not overwrite its status/fields, do not add a duplicate note, and do not retry that candidate; continue processing the other fixed candidates. This is a per-ticket safety outcome, not permission to widen the window or queue.",
      "Strict note-enum gate: when an optional history section is included, its text must contain the exact matching enum token, not a loose synonym: Historical issue uses issueRecurrence=recurrent; Historical solution uses solutionHistory=prior_solution_found; Post-solution recurrence uses postSolutionRecurrence=observed_recurrence; Cross-client signal uses crossClientSignal=watch or crossClientSignal=credible; Emerging issue uses emergingIssueSignal=watch or emergingIssueSignal=credible; Current script recommendation uses currentScriptRecommendation=<non-empty value>. Omit optional sections whose state is not positive.",
      `Overlap/idempotency rule: the bounded lookback can show a ticket that an earlier email-triggered run already handled. After successful evidence recovery, if a private/internal note's HTML-stripped canonical text begins with "TRIAGE SUMMARY", treat that ticket as already handled by this workflow: do not include it in the apply plan and do not add a second note. Increment ticketsCompleted, but report that ticket's outcome as skipped, reasonCode already_handled and stage evidence_recovery. Preserve the evidence-recovery mcpExecution proving the current note check and verification read. Only apply this skip when notes were requested and successfully recovered; unavailable notes are not proof of prior triage.`,
      "Durable subset completion: an evidence result with ok:true, alreadyHandled:true and verificationSource durable_operation is independent proof that this workflow already completed that ticket. Count it as completed, report skipped/already_handled at evidence_recovery, and omit it from preparation and apply even when no evidence body is returned. Never invent this marker. Other missing evidence remains unavailable. Frozen evidence may resume from its original dispatcher receipts; retain its original updatedTime and require the normal fresh pre-write stale check.",
      "Partial evidence rule: triage_evidence_recover returns an individual result for each requested ticket. If the top-level result is incomplete but a result has ok:true with evidence, retain and process that ticket (including the verified existing-note skip) instead of discarding it. Freeze the original query candidates and partition them into eligible candidates, proven skips and explicit deferrals. One ticket's missing client identity, evidence or required options must not prevent a separately complete, normally reviewed plan for eligible tickets. Defer only the individual results that are unavailable, rate-limited, or otherwise unsuccessful; never invent an action for a failed result, widen the window, or repeat successful evidence in the same run. Account for every original candidate in the one callback; deferrals outside a successful subset keep the overall batch terminal_failure unless the before-apply durable-read/rate-limit recovery rule applies. Do not treat retry telemetry alone as a failure: a successful tool result with ok:true, complete:true, or usable evidence remains usable even when its execution metadata reports internal retries. Only report retryable_rate_limit when the returned result is unusable and explicitly reports a rate limit (for example rateLimited:true or errorClass SuperOpsRateLimit); the before-apply server-owned durable pending-read rule instead uses retryable_read_pending. If any deferred result is a SuperOps rate limit, report retryable_rate_limit with completed/deferred counts that add up to considered; otherwise report the bounded terminal failure after applying the successful results if safe.",
      "Latency and rate-limit rule: reuse non-empty classification values from successful evidence. Do not call field-options merely to prefetch or revalidate values; the apply action performs authoritative live validation. Call field-options at most once, only for genuinely missing or ambiguous values, and request only the needed fields. If a SuperOps read is rate-limited before apply, report retryable_rate_limit immediately and let the coordinator retry the same exact window; do not sleep or perform local retries.",
      "Current classification evidence rule: a successful canonical evidence-recovery item that explicitly returns a classification field as null has already established that the field is unassigned. Do not call get_safe just to confirm that same null field; use the one bounded field-options lookup for missing values. A field omitted or undefined, an unsuccessful read, unknown client data, or conflicting identity still requires the existing bounded recovery or deferral; never infer null from absence. Preserve the frozen expectedUpdatedTime and the MCP's mandatory live pre-write stale check. Classify meaningful controlled-test issues by their described technical issue exactly as real requests; a test label never justifies General Admin. Use the conservative General Admin manual-intake fallback only for genuinely empty or ambiguous intake, not a meaningful technical request.",
    "Plan the single field-options lookup after establishing each candidate's evidence-supported disposition and required action fields. If resolve_no_action is warranted or still under consideration, include any missing cause and resolutionCode in that same lookup, alongside the other missing required fields. Do not consume the one lookup on leave-only fields and then switch to resolve with unqueried closure fields. For customer_request, manual_intake or engineer_review with action leave, missing closure-only cause/resolutionCode is not a reason to stop; preserve New Calls and use the existing apply contract. Never invent option values, resolve an actionable ticket to avoid this check, or bypass required validation. If a required option remains unavailable, report missing_field_options with the exact missing field names in the Agent conversation and no write.",
      "",
      "Scope mode: new-email-tickets",
      ...(scope.recoveryTicketId ? [
        `SINGLE MISSED EMAIL: only handle #${scope.targetTicketNumbers[0]} in this exact interval. Require a complete bounded query returning only this number, the same immutable ticket, still untouched and unassigned in New Calls, and no existing notes. If any check fails or the email was already handled, skip it without writing. Never expand the search.`,
        'This catch-up requires staff review of missed alerts, including whether they can be closed. Keep New Calls. Use action "leave" and omit target.status. Use engineer_review with actionable_engineer_work for alerts requiring that review. Preserve the actual nature of the email and any real request in the classification and private summary. Never resolve, reply or send a message. If the policy cannot allow leave, defer without writing. Keep verification, private note deduplication, exact expectedUpdatedTime and all normal checks enabled.'
      ] : scope.targetTicketNumbers?.length === 1 ? [
        `MANUAL SINGLE-TICKET REPLAY: only process ticket #${scope.targetTicketNumbers[0]}. Do not process or apply any other ticket returned by the time-window query. If that exact ticket is absent from the complete bounded New Calls candidate set, do not apply anything; report terminal_failure with failureStage=bounded_query, safe errorCode=replay_target_not_found, and exactly one not_attempted ticketOutcome for this number. Never widen this scope or run automatic empty-window recovery.`,
        "Re-read this exact ticket's current state and content using the normal bounded evidence flow. If status, identity, content, or updatedTime safety checks fail, do not write; report the ticket as skipped or deferred with the precise safe reason. Preserve all existing stale checks, note dedupe, private-note, verification, and mutation safeguards."
      ] : []),
      `Created from (inclusive): ${scope.createdFrom}`,
      `Created to (exclusive): ${scope.createdTo}`,
      `Source: ${scope.source}`,
      "Authoritative trigger payload (use these values exactly; they are already validated by the trigger):",
      JSON.stringify({
        scopeMode: scope.mode,
        createdFrom: scope.createdFrom,
        createdTo: scope.createdTo,
        source: scope.source,
        ...(scope.targetTicketNumbers === void 0 ? {} : { targetTicketNumbers: scope.targetTicketNumbers }),
        ...(scope.replayOfEventId === void 0 ? {} : { manualReplayOfEventId: scope.replayOfEventId }),
        triggerId,
        dispatchAttempt: attempt,
        resultCallbackRequired: resultCallbackEnabled
      }),
      `Trigger ID: ${triggerId}`,
      ...preparationInstructions,
      ...captureInstructions,
      ...resultCallbackInstructions
    ].join("\n");
  }
  return [
    "Run the standing automated SuperOps New Calls triage now.",
    "Scope mode: full-new-calls",
    `Scope reason: ${scope.reason}`,
    "",
    `Trigger ID: ${triggerId}`,
    ...preparationInstructions,
    ...captureInstructions,
    ...resultCallbackInstructions
  ].join("\n");
}
__name(buildAgentInput, "buildAgentInput");
var WorkspaceAgentTriggerClient = class {
  constructor(config, fetcher = boundWorkerFetch, logger2, captureInput) {
    this.config = config;
    this.fetcher = fetcher;
    this.logger = logger2;
    this.captureInput = captureInput;
  }
  config;
  fetcher;
  logger;
  captureInput;
  static {
    __name(this, "WorkspaceAgentTriggerClient");
  }
  async getRunDiagnostics(runId, acceptedTriggerUrl) {
    if (missingAgentConfiguration(this.config).length > 0 || !/^apirun_[A-Za-z0-9_-]{1,128}$/.test(runId)) {
      return { status: "unavailable" };
    }
    try {
      const channelUrl = acceptedTriggerUrl ?? this.config.workspaceAgentLegacyTriggerUrl ?? this.config.workspaceAgentTriggerUrl;
      const triggerUrl = new URL(channelUrl);
      if (acceptedTriggerUrl !== void 0 || this.config.workspaceAgentLegacyTriggerUrl !== void 0) {
        if (triggerUrl.origin !== "https://api.chatgpt.com" || triggerUrl.username || triggerUrl.password || triggerUrl.search || triggerUrl.hash || !/^\/v1\/workspace_agents\/agtch_[A-Za-z0-9_-]+\/trigger$/.test(triggerUrl.pathname)) return { status: "unavailable" };
      }
      if (!triggerUrl.pathname.endsWith("/trigger")) return { status: "unavailable" };
      triggerUrl.pathname = `${triggerUrl.pathname.slice(0, -"/trigger".length)}/runs/${encodeURIComponent(runId)}`;
      const response = await this.fetcher(triggerUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.config.workspaceAgentAccessToken}`,
          "OpenAI-Beta": "workspace_agent_runs=v1"
        }
      });
      if (!response.ok) {
        const errorMetadata2 = await readSafeErrorMetadata2(response);
        this.logger?.warn("agent_run_status_unavailable", {
          status: response.status,
          apiTriggerId: safeApiTriggerId(channelUrl) ?? null,
          errorType: errorMetadata2.errorType ?? null,
          errorCode: errorMetadata2.errorCode ?? null,
          requestIdPresent: errorMetadata2.requestId !== void 0
        });
        return { status: "unavailable", httpStatus: response.status, ...errorMetadata2 };
      }
      const errorMetadata = await readSafeErrorMetadata2(response);
      let body;
      try {
        body = await response.json();
      } catch {
        return { status: "unavailable" };
      }
      if (!isRecord4(body)) return { status: "unavailable" };
      const diagnostics = {
        status: safeRunStatus(body.status) ?? "unavailable",
        httpStatus: response.status,
        ...(body.id === runId ? {runId} : {}),
        ...(typeof body.conversation_url === "string" && /^https:\/\/chatgpt\.com\/c\/[a-f0-9-]{36}$/.test(body.conversation_url)
          ? {conversationId: body.conversation_url.split("/").at(-1)} : {}),
        ...errorMetadata
      };
      this.logger?.info("agent_run_diagnostics", {
        status: diagnostics.status,
        apiTriggerId: safeApiTriggerId(channelUrl) ?? null,
        errorType: diagnostics.errorType ?? null,
        errorCode: diagnostics.errorCode ?? null,
        requestIdPresent: diagnostics.requestId !== void 0
      });
      return diagnostics;
    } catch (error) {
      const errorMessage = error instanceof Error ? safeErrorMessage(error.message) : void 0;
      this.logger?.warn("agent_run_status_unavailable", {
        errorType: error instanceof Error ? error.name : "unknown",
        errorMessage: errorMessage ?? null
      });
      return {
        status: "unavailable",
        errorType: error instanceof Error ? error.name : "unknown",
        errorCode: "status_transport_error",
        errorMessage
      };
    }
  }
  async getRunStatus(runId, acceptedTriggerUrl) {
    return (await this.getRunDiagnostics(runId, acceptedTriggerUrl)).status;
  }
  async trigger(triggerId, scope, attempt = 1, resultCallbackEnabled = false, reassessment) {
    if (missingAgentConfiguration(this.config).length > 0) {
      this.logger?.warn("agent_trigger_not_configured");
      return { kind: "configuration" };
    }
    try {
      const captureEnabled = Boolean(this.config.triageCaptureReadToken);
      const input = buildAgentInput(triggerId, scope, attempt, resultCallbackEnabled, captureEnabled, reassessment);
      const requestBody = JSON.stringify({ input });
      try {
        if (captureEnabled) {
          const capture = await this.captureInput?.({
            triggerId,
            attempt,
            kind: "agent_input",
            payload: { requestBody }
          });
          if (capture && capture.status !== "recorded" && capture.status !== "duplicate") {
            this.logger?.warn("agent_private_capture_unavailable", {
              kind: "agent_input",
              triggerSequence: triggerId.match(/^triage-(\d+)-/)?.[1] ?? null,
              attempt,
              reason: capture.status
            });
          }
        }
      } catch (error) {
        this.logger?.warn("agent_private_capture_unavailable", {
          kind: "agent_input",
          triggerSequence: triggerId.match(/^triage-(\d+)-/)?.[1] ?? null,
          attempt,
          reason: error instanceof Error ? error.name : "unknown"
        });
      }
      const response = await this.fetcher(this.config.workspaceAgentTriggerUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.workspaceAgentAccessToken}`,
          "Content-Type": "application/json",
          // Transport retries for one dispatch attempt stay idempotent. A
          // callback-directed retry increments the attempt so OpenAI queues a
          // fresh Agent run for the same immutable ticket window.
          "Idempotency-Key": resultCallbackEnabled ? `workspace-agent-trigger-v4:${triggerId}:attempt:${attempt}` : `workspace-agent-trigger-v3:${triggerId}`,
          "OpenAI-Beta": "workspace_agent_runs=v1"
        },
        body: requestBody
      });
      if (response.status === 202) {
        let responseBody = null;
        try {
          responseBody = await response.json();
        } catch {
          responseBody = null;
        }
        const conversationUrl = isRecord4(responseBody) && typeof responseBody.conversation_url === "string" ? responseBody.conversation_url : void 0;
        const runId = isRecord4(responseBody) && typeof responseBody.agent_trigger_run_id === "string" ? responseBody.agent_trigger_run_id : void 0;
        this.logger?.info("agent_trigger_accepted", {
          triggerId,
          scopeMode: scope.mode,
          apiTriggerId: safeApiTriggerId(this.config.workspaceAgentTriggerUrl) ?? null,
          runId: runId ?? null,
          runIdPresent: runId !== void 0,
          conversationUrlPresent: conversationUrl !== void 0
        });
        return {
          kind: "accepted",
          conversationUrl,
          triggerUrl: this.config.workspaceAgentTriggerUrl,
          runId
        };
      }
      const errorMetadata = await readSafeErrorMetadata2(response);
      if (response.status === 401 || response.status === 403) {
        this.logger?.warn("agent_trigger_authentication_failure", {
          status: response.status,
          apiTriggerId: safeApiTriggerId(this.config.workspaceAgentTriggerUrl) ?? null,
          ...errorMetadata
        });
        return {
          kind: "authentication",
          httpStatus: response.status,
          errorType: errorMetadata.errorType,
          errorCode: errorMetadata.errorCode,
          errorMessage: errorMetadata.errorMessage,
          requestId: errorMetadata.requestId
        };
      }
      if (response.status === 408 || response.status === 409 || response.status === 429 || response.status >= 500) {
        if (isExplicitChannelUnavailableResponse(response.status, errorMetadata)) {
          this.logger?.warn("agent_trigger_channel_unavailable", {
            status: response.status,
            apiTriggerId: safeApiTriggerId(this.config.workspaceAgentTriggerUrl) ?? null,
            ...errorMetadata
          });
          return {
            kind: "configuration",
            channelUnavailable: true,
            httpStatus: response.status,
            errorType: errorMetadata.errorType,
            errorCode: errorMetadata.errorCode,
            errorMessage: errorMetadata.errorMessage,
            requestId: errorMetadata.requestId,
            retryAfterSeconds: safeRetryAfterSeconds(response)
          };
        }
        this.logger?.warn("agent_trigger_retryable_failure", {
          status: response.status,
          apiTriggerId: safeApiTriggerId(this.config.workspaceAgentTriggerUrl) ?? null,
          ...errorMetadata
        });
        return {
          kind: response.status >= 500 ? "ambiguous" : "transient",
          httpStatus: response.status,
          errorType: errorMetadata.errorType,
          errorCode: errorMetadata.errorCode,
          errorMessage: errorMetadata.errorMessage,
          requestId: errorMetadata.requestId,
          retryAfterSeconds: safeRetryAfterSeconds(response)
        };
      }
      this.logger?.warn("agent_trigger_permanent_failure", {
        status: response.status,
        apiTriggerId: safeApiTriggerId(this.config.workspaceAgentTriggerUrl) ?? null,
        ...errorMetadata
      });
      return {
        kind: "permanent",
        httpStatus: response.status,
        errorType: errorMetadata.errorType,
        errorCode: errorMetadata.errorCode,
        errorMessage: errorMetadata.errorMessage,
        requestId: errorMetadata.requestId
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? safeErrorMessage(error.message) : void 0;
      this.logger?.warn("agent_trigger_network_failure", {
        errorType: error instanceof Error ? error.name : "unknown",
        errorMessage: errorMessage ?? null
      });
      return {
        kind: "ambiguous",
        errorType: error instanceof Error ? error.name : "network_error",
        errorCode: "transport_error",
        errorMessage
      };
    }
  }
};

// src/queue-guards.ts
function exhaustedZeroWorkConfiguration(state, config) {
  const report = state.lastResultReport;
  const metadata = report?.metadata;
  return config.configurationRetryExitEnabled && state.pending && state.pendingTriggerScope?.mode === "new-email-tickets" && state.executionPhase === "retry_wait" && state.retryCount >= config.resultMaxRetries && report?.triggerId === state.pendingTriggerId && report.attempt === state.dispatchAttempt && report.status === "terminal_failure" && metadata?.failureStage === "configuration" && metadata.ticketsConsidered === 0 && metadata.ticketsCompleted === 0 && metadata.ticketsDeferred === 0 && (metadata.ticketOutcomes?.length ?? 0) === 0 && (state.pendingTicketOutcomes?.length ?? 0) === 0 && metadata.operationId === void 0 && metadata.resultReference === void 0 && metadata.operationStatus === void 0 && metadata.mcpExecution === void 0 && !("mcpInvocationTimings" in metadata);
}
__name(exhaustedZeroWorkConfiguration, "exhaustedZeroWorkConfiguration");
function coordinatorProgressFields(state) {
  let action = "idle";
  let dueAt = null;
  const legacyAttentionBlockedQueue = state.queuedBlockedByAttention && state.attentionBlockedWindow === null;
  if (state.pending) {
    action = state.executionPhase === "awaiting_result" ? "awaiting_agent_result" : state.executionPhase ?? "pending_dispatch";
    dueAt = state.dueAt ?? state.resultDeadlineAt;
    if (state.executionPhase === "pending_dispatch" && dueAt !== null) {
      dueAt = Math.max(dueAt, state.cooldownUntil);
    }
  } else if (state.queuedPending && state.queuedNotificationWindowStartedAt !== null) {
    action = legacyAttentionBlockedQueue ? "queued_attention_blocked" : "queued_dispatch";
    dueAt = legacyAttentionBlockedQueue || state.queuedDueAt === null ? null : Math.max(state.queuedDueAt, state.cooldownUntil);
  } else if (state.unavailableRetryWindow !== null) {
    action = "unavailable_trigger_retry";
    dueAt = state.unavailableRetryWindow.dueAt;
  } else if (state.reconciliationHold !== null) {
    action = "reconciliation_hold";
    dueAt = state.reconciliationHold.dueAt;
  } else if (state.attentionBlockedWindow !== null) {
    action = "attention_quarantine";
  }
  if (state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > Date.now()) {
    dueAt = dueAt === null ? state.sharedRateLimitUntil : Math.max(dueAt, state.sharedRateLimitUntil);
  }
  const acceptedAt = Date.parse(state.lastAcceptedTrigger?.acceptedAt ?? "");
  const active = state.pendingTriggerScope;
  const attention = state.needsAttentionScope;
  return {
    currentAction: action,
    nextActionAt: dueAt !== null && Number.isFinite(dueAt) ? new Date(dueAt).toISOString() : null,
    triggerAcceptedAfterAttention: state.needsAttentionAt !== null && Number.isFinite(acceptedAt) ? acceptedAt > state.needsAttentionAt : null,
    attentionScopeIsActive: state.pending && active?.mode === "new-email-tickets" && attention?.mode === "new-email-tickets" && active.createdFrom === attention.createdFrom && active.createdTo === attention.createdTo
  };
}
__name(coordinatorProgressFields, "coordinatorProgressFields");

// src/coordinator.ts
var MAX_AGENT_STATUS_POLL_COUNT2 = 1e3;
var MAX_AGENT_TIMING_MS2 = 864e5;
var UNAVAILABLE_TRIGGER_RETRY_DELAY_MS = 15 * 60 * 1e3;
function separationEnabled(config) {
  return config.reconciliationEligibilitySeparationEnabled;
}
__name(separationEnabled, "separationEnabled");
function finiteScopeBounds(scope) {
  const from = Date.parse(scope.createdFrom);
  const to = Date.parse(scope.createdTo);
  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) return null;
  return { from, to };
}
__name(finiteScopeBounds, "finiteScopeBounds");
function targetedScopesOverlap(left, right) {
  if (left.mode !== "new-email-tickets" || right.mode !== "new-email-tickets") return true;
  const leftBounds = finiteScopeBounds(left);
  const rightBounds = finiteScopeBounds(right);
  if (leftBounds === null || rightBounds === null) return true;
  return leftBounds.from < rightBounds.to && rightBounds.from < leftBounds.to;
}
__name(targetedScopesOverlap, "targetedScopesOverlap");
function targetedScopesDisjoint(left, right) {
  return !targetedScopesOverlap(left, right);
}
__name(targetedScopesDisjoint, "targetedScopesDisjoint");
function scopeIdentity(scope) {
  return scope.mode === "new-email-tickets" ? `EMAIL|${scope.createdFrom}|${scope.createdTo}` : `FULL|${scope.reason}`;
}
__name(scopeIdentity, "scopeIdentity");
function windowScope(mode, windowStartedAt, windowEndedAt, lookbackMs, config) {
  if (mode !== "new-email-tickets" || windowStartedAt === null) return null;
  const end = windowEndedAt ?? windowStartedAt;
  const lookback = Math.max(0, lookbackMs ?? config.newEmailLookbackMs);
  if (!Number.isFinite(end) || end <= windowStartedAt) return null;
  return {
    mode: "new-email-tickets",
    createdFrom: new Date(Math.max(0, windowStartedAt - lookback)).toISOString(),
    createdTo: new Date(end).toISOString(),
    source: "EMAIL"
  };
}
__name(windowScope, "windowScope");
function queuedEmailScope(state, config) {
  return windowScope(
    config.scopeMode,
    state.queuedNotificationWindowStartedAt,
    state.queuedNotificationWindowEndedAt,
    state.queuedNotificationLookbackMs,
    config
  );
}
__name(queuedEmailScope, "queuedEmailScope");
function attentionBlockedWindowScope(state, config) {
  const blocked = state.attentionBlockedWindow;
  if (blocked === null) return null;
  return windowScope(
    config.scopeMode,
    blocked.notificationWindowStartedAt,
    blocked.notificationWindowEndedAt,
    blocked.notificationLookbackMs,
    config
  );
}
__name(attentionBlockedWindowScope, "attentionBlockedWindowScope");
function attentionScopes(state) {
  if (state.needsAttentionScopes.length > 0) return state.needsAttentionScopes;
  return state.needsAttentionScope === null ? [] : [state.needsAttentionScope];
}
__name(attentionScopes, "attentionScopes");
function attentionFenceIsActive(state, config) {
  return separationEnabled(config) || state.candidateAttentionFenceActive || state.attentionBlockedWindow !== null;
}
__name(attentionFenceIsActive, "attentionFenceIsActive");
function opaqueAttentionCutoff(state, now) {
  const acceptedAt = Date.parse(state.lastAcceptedTrigger?.acceptedAt ?? "");
  const timestamps = [state.needsAttentionAt, state.attentionBlockedWindow?.notificationWindowEndedAt, acceptedAt]
    .filter((value) => Number.isFinite(value));
  return timestamps.length === 0 ? now : Math.max(...timestamps);
}
__name(opaqueAttentionCutoff, "opaqueAttentionCutoff");
function scopeOverlapsAttention(state, config, candidate) {
  if (!attentionFenceIsActive(state, config)) return false;
  const blockedScope = attentionBlockedWindowScope(state, config);
  const origin = validationRecoveryOrigin(state,candidate);
  // Only this one immutable, untouched member may pass its own failed
  // preparation fence. Never discard an unrelated hold or opaque window.
  const attention = attentionScopes(state).filter(fence=>!origin || !triageScopesEqual(fence,origin.scope));
  const fences = [...attention, blockedScope, state.unavailableRetryWindow?.scope, ...heldScopes(state)].filter(Boolean);
  if (origin && !fences.length) return false;
  if (candidate?.mode === "new-email-tickets" && candidate.replayOfEventId !== void 0 && candidate.targetTicketNumbers?.length === 1) {
    const matchingFences = fences.filter((scope) =>
      scope.mode === "new-email-tickets" && finiteScopeBounds(scope) !== null &&
      scope.createdFrom === candidate.createdFrom && scope.createdTo === candidate.createdTo && scope.source === candidate.source
    );
    // The replay endpoint separately requires this exact failed run, a current
    // matching fence, no active Agent, and one named ticket. Window-based
    // fences for neighbouring notifications must not make that exact ticket
    // unrecoverable; they remain intact and continue to block all broad work.
    if (matchingFences.length > 0) return false;
  }
  if (fences.length === 0 && !state.candidateAttentionFenceActive) return false;
  if (candidate?.mode === "new-email-tickets") {
    // A legacy/full-queue fence cannot describe which future email timestamps
    // overlap its uncertain writes. Keep the original bounded attention window
    // as the quarantine boundary, but do not let an opaque fence stop later
    // email windows. Use the incident time as a fallback cutoff; if it was not
    // persisted, the current processing time is the conservative cutoff.
    const temporalFences = fences.filter((scope) =>
      scope.mode === "new-email-tickets" && finiteScopeBounds(scope) !== null
    );
    const bounds = finiteScopeBounds(candidate);
    if (bounds === null) return true;
    if (temporalFences.some((scope) => targetedScopesOverlap(scope, candidate))) return true;
    const opaqueFenceExists = temporalFences.length !== fences.length || temporalFences.length === 0;
    return opaqueFenceExists && bounds.from < opaqueAttentionCutoff(state, Date.now());
  }
  return fences.some((scope) => targetedScopesOverlap(scope, candidate));
}
__name(scopeOverlapsAttention, "scopeOverlapsAttention");
// Release only an undispatched suffix beyond EVERY comparable time-bounded
// fence. Opaque legacy fences do not describe future email timestamps; the
// exact durable notification window remains the quarantine boundary. This
// never changes an accepted run, clears a hold, or replays its mutation.
function attentionSafeTail(state, config, candidate, now, queued = false) {
  if (!config.attentionTailIsolationEnabled || candidate?.mode !== "new-email-tickets") return null;
  const bounds = finiteScopeBounds(candidate);
  if (bounds === null) return null;
  let from = bounds.from;
  const allFences = [
    ...attentionScopes(state),
    attentionBlockedWindowScope(state, config),
    state.unavailableRetryWindow?.scope,
    ...heldScopes(state),
    queued && state.pending && state.executionPhase === "retry_wait" ? state.pendingTriggerScope : null
  ].filter(Boolean);
  const fences = allFences
    .filter((fence) => fence?.mode === "new-email-tickets" && finiteScopeBounds(fence) !== null);
  const opaqueFenceExists = fences.length !== allFences.length || fences.length === 0;
  if (opaqueFenceExists) from = Math.max(from, opaqueAttentionCutoff(state, now));
  for (const fence of fences) {
    const held = finiteScopeBounds(fence);
    if (held.from < bounds.to && bounds.from < held.to) from = Math.max(from, held.to);
  }
  if (from <= bounds.from || from >= bounds.to) return null;
  return { ...candidate, createdFrom: new Date(from).toISOString() };
}
__name(attentionSafeTail, "attentionSafeTail");
function isolateAttentionTail(state, config, now, queued) {
  // A frozen retry must retain its exact scope and accepted-write truth.
  if (!queued && (state.pendingTriggerScope !== null || state.dispatchAttempt > 0)) return false;
  const candidate = queued ? queuedEmailScope(state, config) : pendingEmailScopeForComparison(state, config);
  const tail = attentionSafeTail(state, config, candidate, now, queued);
  const original = queued ? attentionBlockedWindowFromQueued(state) : attentionBlockedWindowFromPending(state);
  if (tail === null || original === null) return false;
  const boundary = Date.parse(tail.createdFrom);
  // A prefix entirely owned by an undispatched read is already retained.
  // Do not label overlapping notifications as quarantined work.
  const prefixAlreadyHeld = heldRetries(state).some(hold => hold.queueCheckOnly &&
    Date.parse(hold.scope.createdFrom) <= Date.parse(candidate.createdFrom) && Date.parse(hold.scope.createdTo) >= boundary);
  if (!prefixAlreadyHeld) mergeAttentionBlockedWindow(state, {
    ...original,
    notificationWindowStartedAt: Date.parse(candidate.createdFrom),
    notificationLookbackMs: 0,
    notificationWindowEndedAt: boundary
  });
  if (queued) {
    state.queuedNotificationWindowStartedAt = Math.max(original.notificationWindowStartedAt, boundary);
    state.queuedNotificationLookbackMs = state.queuedNotificationWindowStartedAt - boundary;
  } else {
    state.pendingNotificationWindowStartedAt = Math.max(original.notificationWindowStartedAt, boundary);
    state.pendingNotificationLookbackMs = state.pendingNotificationWindowStartedAt - boundary;
  }
  if (!prefixAlreadyHeld) recordDispatchHistory(state, now, {
    event: "attention_prefix_parked", waitReason: "reconciliation_hold"
  }, { ...candidate, createdTo: tail.createdFrom });
  recordDispatchHistory(state, now, {
    event: "attention_tail_released", waitReason: "bounded_recovery"
  }, tail);
  return true;
}
__name(isolateAttentionTail, "isolateAttentionTail");
function pendingEmailScopeForComparison(state, config) {
  if (state.pendingTriggerScope?.mode === "new-email-tickets") return state.pendingTriggerScope;
  return windowScope(
    config.scopeMode,
    state.pendingNotificationWindowStartedAt,
    state.pendingNotificationWindowEndedAt,
    state.pendingNotificationLookbackMs,
    config
  );
}
__name(pendingEmailScopeForComparison, "pendingEmailScopeForComparison");
function attentionBlockedWindowFromQueued(state) {
  if (!state.queuedPending || state.queuedNotificationWindowStartedAt === null) return null;
  return {
    reason: state.queuedReason,
    notificationWindowStartedAt: state.queuedNotificationWindowStartedAt,
    notificationWindowEndedAt: state.queuedNotificationWindowEndedAt,
    notificationLookbackMs: state.queuedNotificationLookbackMs,
    lastNotificationAt: state.queuedLastNotificationAt,
    debounceWindowStartedAt: state.queuedDebounceWindowStartedAt,
    unavailableRetryCount: state.queuedUnavailableRetryCount,
    lifecycleRecoveryRequested: state.queuedLifecycleRecoveryRequested,
    lastLifecycleEvent: state.queuedLastLifecycleEvent
  };
}
__name(attentionBlockedWindowFromQueued, "attentionBlockedWindowFromQueued");
function attentionBlockedWindowFromPending(state) {
  if (!state.pending || state.pendingNotificationWindowStartedAt === null) return null;
  return {
    reason: state.pendingReason,
    notificationWindowStartedAt: state.pendingNotificationWindowStartedAt,
    notificationWindowEndedAt: state.pendingNotificationWindowEndedAt,
    notificationLookbackMs: state.pendingNotificationLookbackMs,
    lastNotificationAt: state.lastNotificationAt,
    debounceWindowStartedAt: state.debounceWindowStartedAt,
    unavailableRetryCount: 0,
    lifecycleRecoveryRequested: state.lifecycleRecoveryRequested,
    lastLifecycleEvent: state.lastLifecycleEvent
  };
}
__name(attentionBlockedWindowFromPending, "attentionBlockedWindowFromPending");
function mergeAttentionBlockedWindow(state, incoming) {
  const existing = state.attentionBlockedWindow;
  if (existing === null) {
    state.attentionBlockedWindow = { ...incoming };
  } else {
    existing.reason = existing.reason === "new_message" || incoming.reason === "new_message" ? "new_message" : existing.reason ?? incoming.reason;
    existing.notificationWindowStartedAt = Math.min(
      existing.notificationWindowStartedAt,
      incoming.notificationWindowStartedAt
    );
    existing.notificationWindowEndedAt = existing.notificationWindowEndedAt === null ? incoming.notificationWindowEndedAt : incoming.notificationWindowEndedAt === null ? existing.notificationWindowEndedAt : Math.max(existing.notificationWindowEndedAt, incoming.notificationWindowEndedAt);
    existing.notificationLookbackMs = Math.max(
      existing.notificationLookbackMs ?? 0,
      incoming.notificationLookbackMs ?? 0
    );
    existing.lastNotificationAt = existing.lastNotificationAt === null ? incoming.lastNotificationAt : incoming.lastNotificationAt === null ? existing.lastNotificationAt : Math.max(existing.lastNotificationAt, incoming.lastNotificationAt);
    existing.debounceWindowStartedAt = existing.debounceWindowStartedAt === null ? incoming.debounceWindowStartedAt : incoming.debounceWindowStartedAt === null ? existing.debounceWindowStartedAt : Math.min(existing.debounceWindowStartedAt, incoming.debounceWindowStartedAt);
    existing.unavailableRetryCount = Math.max(
      existing.unavailableRetryCount,
      incoming.unavailableRetryCount
    );
    existing.lifecycleRecoveryRequested ||= incoming.lifecycleRecoveryRequested;
    existing.lastLifecycleEvent = incoming.lastLifecycleEvent ?? existing.lastLifecycleEvent;
  }
  // A quarantined time range is not queued work and never owns the queue lock.
  state.queuedBlockedByAttention = false;
}
__name(mergeAttentionBlockedWindow, "mergeAttentionBlockedWindow");
function parkQueuedAttentionWindow(state) {
  const blocked = attentionBlockedWindowFromQueued(state);
  if (blocked === null) return false;
  mergeAttentionBlockedWindow(state, blocked);
  resetQueuedDispatch(state);
  return true;
}
__name(parkQueuedAttentionWindow, "parkQueuedAttentionWindow");
function parkPendingAttentionWindow(state) {
  const blocked = attentionBlockedWindowFromPending(state);
  if (blocked === null) return false;
  mergeAttentionBlockedWindow(state, blocked);
  resetPendingDispatch(state);
  return true;
}
__name(parkPendingAttentionWindow, "parkPendingAttentionWindow");
function migrateLegacyAttentionBlockedQueue(state) {
  if (!state.queuedPending) return;
  if (state.queuedNotificationWindowStartedAt === null) {
    // A reason/retry label without a notification window has no safely
    // actionable email scope. Preserve lifecycle intent separately, but never
    // leave a scope-less queue marker capable of fencing later notifications.
    state.lifecycleRecoveryRequested ||= state.queuedLifecycleRecoveryRequested;
    state.lastLifecycleEvent ??= state.queuedLastLifecycleEvent;
    resetQueuedDispatch(state);
    return;
  }
  if (state.queuedBlockedByAttention && state.attentionBlockedWindow === null) parkQueuedAttentionWindow(state);
}
__name(migrateLegacyAttentionBlockedQueue, "migrateLegacyAttentionBlockedQueue");
function sharedRateLimitActive(state, now) {
  return state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > now;
}
__name(sharedRateLimitActive, "sharedRateLimitActive");
function clearExpiredSharedRateLimit(state, now) {
  if (state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil <= now) {
    state.sharedRateLimitUntil = null;
  }
}
__name(clearExpiredSharedRateLimit, "clearExpiredSharedRateLimit");
function setSharedRateLimitGate(state, config, report, now, delayMs) {
  if (!separationEnabled(config) || report.status !== "retryable_rate_limit") return;
  const nextAt = now + Math.max(1e3, delayMs);
  state.sharedRateLimitUntil = Math.max(state.sharedRateLimitUntil ?? 0, nextAt);
}
__name(setSharedRateLimitGate, "setSharedRateLimitGate");
function queuedOverlapsAttention(state, config) {
  if (!attentionFenceIsActive(state, config) || !state.queuedPending) return false;
  const queuedScope = queuedEmailScope(state, config);
  const currentRetryScope = state.pending && state.executionPhase === "retry_wait" ? state.pendingTriggerScope : null;
  return queuedScope === null || scopeOverlapsAttention(state, config, queuedScope) ||
    currentRetryScope !== null && targetedScopesOverlap(currentRetryScope, queuedScope);
}
__name(queuedOverlapsAttention, "queuedOverlapsAttention");
function queuedOverlapsReconciliationHold(state, config) {
  if (!separationEnabled(config) || state.reconciliationHold === null || !state.queuedPending) return false;
  const queuedScope = queuedEmailScope(state, config);
  return queuedScope === null || heldScopes(state).some(scope => targetedScopesOverlap(scope, queuedScope));
}
__name(queuedOverlapsReconciliationHold, "queuedOverlapsReconciliationHold");
function queuedOverlapsDeferredWork(state, config) {
  if (!state.queuedPending) return false;
  const queuedScope = queuedEmailScope(state, config);
  if (queuedScope === null) return true;
  return [state.unavailableRetryWindow?.scope, ...heldScopes(state)]
    .filter(Boolean)
    .some((scope) => targetedScopesOverlap(scope, queuedScope));
}
__name(queuedOverlapsDeferredWork, "queuedOverlapsDeferredWork");
// A saved burst remainder is still waiting for its first dispatch. If a
// later lookback overlaps it, keep both ranges intact until it takes its
// turn. Parking the prefix here would make the remainder overlap its own
// quarantine and prevent it from being divided again.
function queuedOverlapsFreshRemainder(state, config) {
  if (!config.burstLimit || !state.queuedPending || state.queuedUnavailableRetryCount) return false;
  const queued = queuedEmailScope(state, config);
  return queued !== null && heldRetries(state).some(hold =>
    hold.burstRemainder === true && hold.dispatchAttempt === 0 && hold.retryCount === 0 &&
    !hold.queueCheckOnly && !hold.scope.targetTicketNumbers && hold.scope.replayOfEventId === undefined &&
    !state.runWriteLeases.some(lease => lease.triggerId === hold.triggerId) &&
    targetedScopesOverlap(hold.scope, queued));
}
function refreshQueuedAttentionBlock(state, config, now = Date.now()) {
  if (!attentionFenceIsActive(state, config) || !state.queuedPending) return;
  if (queuedOverlapsFreshRemainder(state, config)) return;
  if (queuedOverlapsAttention(state, config)) {
    if (isolateAttentionTail(state, config, now, true)) return;
    parkQueuedAttentionWindow(state);
  }
}
__name(refreshQueuedAttentionBlock, "refreshQueuedAttentionBlock");
function blockPendingIfAttentionOverlaps(state, config, now) {
  if (!attentionFenceIsActive(state, config) || !state.pending) return;
  // An accepted run, or a correlated retry whose Agent run has not drained,
  // owns the dispatch lease. Never erase or reshape it to satisfy a fence.
  if (state.executionPhase === "awaiting_result" || state.acceptedRunLeaseUnknown || previousRetryRunNeedsDrain(state)) return;
  const pendingScope = pendingEmailScopeForComparison(state, config);
  if (pendingScope === null || !scopeOverlapsAttention(state, config, pendingScope)) return;
  if (isolateAttentionTail(state, config, now, false)) return;
  // Scope-less lifecycle work is not an email candidate and must never be
  // converted into a fake attention queue that freezes future notifications.
  parkPendingAttentionWindow(state);
}
__name(blockPendingIfAttentionOverlaps, "blockPendingIfAttentionOverlaps");
function batchSequenceFromTriggerId(triggerId) {
  const value = triggerId?.match(/^triage-(\d+)-/)?.[1];
  if (!value) return null;
  const sequence = Number(value);
  return Number.isSafeInteger(sequence) && sequence >= 0 ? sequence : null;
}
__name(batchSequenceFromTriggerId, "batchSequenceFromTriggerId");
function boundedAgentTimingMs(value) {
  return Math.min(MAX_AGENT_TIMING_MS2, Math.max(0, Math.floor(value)));
}
__name(boundedAgentTimingMs, "boundedAgentTimingMs");
function agentStatusPollCount(state, triggerId, attempt) {
  const batchSequence = batchSequenceFromTriggerId(triggerId) ?? (state.pending ? state.triggerSequence : null);
  return Math.min(
    MAX_AGENT_STATUS_POLL_COUNT2,
    state.dispatchHistory.reduce(
      (count, entry) => count + (entry.event === "agent_run_status_checked" && entry.batchSequence === batchSequence && entry.attempt === attempt ? 1 : 0),
      0
    )
  );
}
__name(agentStatusPollCount, "agentStatusPollCount");
function agentResultTimingHistoryDetails(state, config, triggerId, attempt, now) {
  if (!config.agentTimingTelemetryEnabled) return {};
  const acceptedAt = state.lastAcceptedTrigger?.acceptedAt;
  const acceptedAtMs = acceptedAt === void 0 ? Number.NaN : Date.parse(acceptedAt);
  const acceptedToCallbackMs = Number.isFinite(acceptedAtMs) ? boundedAgentTimingMs(now - acceptedAtMs) : void 0;
  return {
    agentStatusPollCount: agentStatusPollCount(state, triggerId, attempt),
    ...acceptedToCallbackMs === void 0 ? {} : { agentAcceptedToCallbackMs: acceptedToCallbackMs }
  };
}
__name(agentResultTimingHistoryDetails, "agentResultTimingHistoryDetails");
function recordDispatchHistory(state, now, details, scope) {
  const { batchSequence, scopeMode, ...rest } = details;
  const inheritedTicketOutcomes = details.event !== "notification_accepted" && details.event !== "notification_queued" && details.event !== "notification_batch_processed" && state.pendingTicketOutcomes !== null ? state.pendingTicketOutcomes : void 0;
  const effectiveScope = scope ?? state.pendingTriggerScope;
  const scopeForWindow = scope ?? (details.event === "notification_accepted" || details.event === "notification_queued" || details.event === "notification_batch_processed" ? null : state.pendingTriggerScope);
  appendDispatchHistory(
    state,
    {
      ...rest,
      batchSequence: batchSequence !== void 0 ? batchSequence : batchSequenceFromTriggerId(state.pendingTriggerId) ?? (state.pending ? state.triggerSequence : null),
      scopeMode: scopeMode !== void 0 ? scopeMode : effectiveScope?.mode ?? null,
      scopeCreatedFrom: details.scopeCreatedFrom !== void 0 ? details.scopeCreatedFrom : scopeForWindow?.mode === "new-email-tickets" ? scopeForWindow.createdFrom : void 0,
      scopeCreatedTo: details.scopeCreatedTo !== void 0 ? details.scopeCreatedTo : scopeForWindow?.mode === "new-email-tickets" ? scopeForWindow.createdTo : void 0,
      ticketOutcomes: rest.ticketOutcomes ?? inheritedTicketOutcomes
    },
    now
  );
}
__name(recordDispatchHistory, "recordDispatchHistory");
function resultHistoryDetails(report, additionalFailureDiagnostics = []) {
  const metadata = report.metadata;
  const failureDiagnostics = [
    ...metadata?.failureDiagnostics ?? [],
    ...additionalFailureDiagnostics
  ].slice(0, 32);
  return {
    attempt: report.attempt,
    resultStatus: report.status,
    retryAfterSeconds: report.retryAfterSeconds,
    operationId: metadata?.operationId,
    resultReference: metadata?.resultReference,
    operationStatus: metadata?.operationStatus,
    failureStage: metadata?.failureStage,
    ticketsConsidered: metadata?.ticketsConsidered,
    ticketsCompleted: metadata?.ticketsCompleted,
    ticketsDeferred: metadata?.ticketsDeferred,
    superopsAttempts: metadata?.superopsAttempts,
    superopsRetries: metadata?.superopsRetries,
    runDurationMs: metadata?.runDurationMs,
    ticketOutcomes: metadata?.ticketOutcomes,
    failureDiagnostics: failureDiagnostics.length > 0 ? failureDiagnostics : void 0,
    mcpExecution: metadata?.mcpExecution
  };
}
__name(resultHistoryDetails, "resultHistoryDetails");
function agentRunFailureDiagnostics(diagnostics) {
  const hasDiagnostic = diagnostics.errorType !== void 0 || diagnostics.errorCode !== void 0 || diagnostics.errorMessage !== void 0 || diagnostics.httpStatus !== void 0 || diagnostics.status === "failed" || diagnostics.status === "unavailable";
  if (!hasDiagnostic) return [];
  return [{
    stage: "agent_run_status",
    ...diagnostics.errorType === void 0 ? {} : { errorType: diagnostics.errorType },
    errorCode: diagnostics.errorCode ?? (diagnostics.status === "failed" ? "run_failed" : diagnostics.status === "unavailable" ? "run_status_unavailable" : void 0),
    ...diagnostics.httpStatus === void 0 ? {} : { httpStatus: diagnostics.httpStatus },
    ...diagnostics.errorMessage === void 0 ? {} : { message: diagnostics.errorMessage }
  }];
}
__name(agentRunFailureDiagnostics, "agentRunFailureDiagnostics");
function agentTriggerFailureDiagnostics(attempt) {
  return [{
    stage: "agent_trigger",
    errorType: attempt.errorType,
    errorCode: attempt.errorCode ?? `agent_trigger_${attempt.kind}`,
    ...attempt.httpStatus === void 0 ? {} : { httpStatus: attempt.httpStatus },
    ...attempt.errorMessage === void 0 ? {} : { message: attempt.errorMessage }
  }];
}
__name(agentTriggerFailureDiagnostics, "agentTriggerFailureDiagnostics");
function missingCallbackDiagnostics(reason) {
  return [{
    stage: "agent_callback",
    errorType: "callback_contract",
    errorCode: reason,
    message: reason === "result_callback_missing" ? "Agent run reached a terminal state without calling triage_result_report." : "Accepted Agent trigger did not return a run ID, so callback correlation was unavailable."
  }];
}
__name(missingCallbackDiagnostics, "missingCallbackDiagnostics");
function isAlreadyHandledOutcome(item) {
  // Older published instructions called these proven no-write skips completed.
  // Accept that label only with the same current evidence proof used for skipped.
  return (item.outcome === "skipped" || item.outcome === "completed") && item.reasonCode === "already_handled";
}
__name(isAlreadyHandledOutcome, "isAlreadyHandledOutcome");
function callbackContractDiagnostics(report) {
  const metadata = report.metadata;
  const callbackFailureDiagnosticCount = metadata?.failureDiagnostics?.length ?? 0;
  const mcpFailureDiagnosticCount = metadata?.mcpExecution?.failureDiagnostics?.length ?? 0;
  const diagnostics = [];
  if (report.status !== "complete" && callbackFailureDiagnosticCount === 0 && mcpFailureDiagnosticCount === 0) {
    diagnostics.push({
      stage: metadata?.failureStage ?? "agent_callback",
      errorType: "callback_contract",
      errorCode: "failure_diagnostics_missing",
      message: "Agent result omitted failureDiagnostics and MCP failure diagnostics."
    });
  }
  if (report.status !== "complete" && metadata?.mcpExecution === void 0) {
    diagnostics.push({
      stage: "agent_callback",
      errorType: "callback_contract",
      errorCode: "mcp_execution_missing",
      message: "Agent result omitted mcpExecution telemetry."
    });
  }
  if ((metadata?.ticketsConsidered ?? 0) > 0 && metadata?.ticketOutcomes === void 0) {
    diagnostics.push({
      stage: "agent_callback",
      errorType: "callback_contract",
      errorCode: "ticket_outcomes_missing",
      message: "Agent result omitted ticketOutcomes for a non-empty candidate set."
    });
  }
  if (metadata?.failureStage === "operation_continuation" && (metadata.operationId === void 0 && metadata.resultReference === void 0)) {
    diagnostics.push({
      stage: "agent_callback",
      errorType: "callback_contract",
      errorCode: "operation_reference_missing",
      message: "Agent result omitted the safe durable operation reference needed to correlate a continuation handoff."
    });
  }
  if (metadata?.failureStage === "operation_continuation" && (metadata.operationId !== void 0 || metadata.resultReference !== void 0) && metadata.operationStatus === void 0) {
    diagnostics.push({
      stage: "agent_callback",
      errorType: "callback_contract",
      errorCode: "operation_status_missing",
      message: "Agent result omitted the safe durable operation status needed to distinguish a pending handoff from a terminal failure."
    });
  }
  const ticketOutcomes = metadata?.ticketOutcomes;
  if (report.status === "complete" && ticketOutcomes !== void 0 && ticketOutcomes.length > 0) {
    const hasAlreadyHandledSkip = ticketOutcomes.some(
      isAlreadyHandledOutcome
    );
    if (metadata?.ticketsConsidered === void 0 || metadata.ticketsCompleted === void 0 || metadata.ticketsDeferred === void 0) {
      diagnostics.push({
        stage: "agent_callback",
        errorType: "callback_contract",
        errorCode: "completion_counts_missing",
        message: "Agent result omitted completion counts for a non-empty candidate set."
      });
    } else if (metadata.ticketsConsidered !== ticketOutcomes.length || metadata.ticketsCompleted + metadata.ticketsDeferred !== metadata.ticketsConsidered) {
      diagnostics.push({
        stage: "agent_callback",
        errorType: "callback_contract",
        errorCode: "completion_counts_mismatch",
        message: "Agent result completion counts do not match ticketOutcomes."
      });
    }
    if (metadata?.mcpExecution === void 0 && hasAlreadyHandledSkip) {
      diagnostics.push({
        stage: "agent_callback",
        errorType: "callback_contract",
        errorCode: "mcp_execution_missing_for_existing_note_skip",
        message: "Agent result claimed an existing-note skip without MCP execution telemetry."
      });
    }
    if (hasAlreadyHandledSkip && (metadata?.failureStage === "bounded_query" || metadata?.failureStage === "evidence_recovery") && metadata?.mcpExecution !== void 0 && !isProvenAlreadyHandledCompletion(report)) {
      diagnostics.push({
        stage: "agent_callback",
        errorType: "callback_contract",
        errorCode: "already_handled_evidence_proof_missing",
        message: "Agent result claimed an already-handled completion without matching evidence-recovery telemetry."
      });
    }
  }
  return diagnostics;
}
__name(callbackContractDiagnostics, "callbackContractDiagnostics");
var RETRY_BLOCKING_CALLBACK_DIAGNOSTICS = /* @__PURE__ */ new Set([
  "failure_diagnostics_missing",
  "mcp_execution_missing",
  "ticket_outcomes_missing"
]);
var EVIDENCE_RECOVERY_TOOL_NAME = "superops_tickets_triage_evidence_recover";
function isProvenAlreadyHandledCompletion(report) {
  const metadata = report.metadata;
  const ticketOutcomes = metadata?.ticketOutcomes;
  if (report.status !== "complete" || metadata === void 0 || metadata.failureStage !== "bounded_query" && metadata.failureStage !== "evidence_recovery" || ticketOutcomes === void 0 || ticketOutcomes.length === 0 || metadata.ticketsConsidered !== ticketOutcomes.length || metadata.ticketsCompleted !== ticketOutcomes.length || metadata.ticketsDeferred !== 0 || ticketOutcomes.some((item) => !isAlreadyHandledOutcome(item))) return false;
  const operationStatus = metadata.operationStatus;
  if (operationStatus !== void 0 && (operationStatus.state !== "Completed" || (operationStatus.pendingCount ?? 0) > 0 || (operationStatus.failedCount ?? 0) > 0 || (operationStatus.partialWriteCount ?? 0) > 0 || (operationStatus.ambiguousWriteCount ?? 0) > 0 || (operationStatus.waitingForRateLimitCount ?? 0) > 0 || operationStatus.continuationRequired === true || operationStatus.humanReconciliationRequired === true || operationStatus.terminalFailureClass !== void 0)) return false;
  const mcpExecution = metadata.mcpExecution;
  const requestsByType = mcpExecution?.requestsByType;
  return mcpExecution?.toolName === EVIDENCE_RECOVERY_TOOL_NAME && (metadata.failureDiagnostics?.length ?? 0) === 0 && (mcpExecution.failureDiagnostics?.length ?? 0) === 0 && (requestsByType?.duplicateNoteCheck ?? 0) >= ticketOutcomes.length && (requestsByType?.verificationRead ?? 0) >= ticketOutcomes.length;
}
__name(isProvenAlreadyHandledCompletion, "isProvenAlreadyHandledCompletion");
function observedTriageDenial(report) {
  return [...report.metadata?.failureDiagnostics ?? [], ...report.metadata?.mcpExecution?.failureDiagnostics ?? []].some(entry =>
    entry.errorType === "risk_gate" || ["unacceptable_risk", "apply_rejected", "permission_denied", "access_denied"].includes(entry.errorCode));
}
function terminalApplyFailureNeedsHumanReconciliation(report) {
  // No-write telemetry proves only that an action has not executed. It is not
  // permission to retry a policy/security denial as a transient validation error.
  if (observedTriageDenial(report)) return true;
  if (report.status !== "terminal_failure" || report.metadata?.failureStage !== "triage_apply") {
    return false;
  }
  const metadata = report.metadata;
  const candidateSetUnknownOrNonEmpty = metadata.ticketsConsidered === void 0 || metadata.ticketsConsidered > 0 || (metadata.ticketsCompleted ?? 0) > 0 || (metadata.ticketsDeferred ?? 0) > 0 || (metadata.ticketOutcomes?.length ?? 0) > 0;
  if (!candidateSetUnknownOrNonEmpty) return false;
  const hasUnclassifiedCandidateOutcome = (metadata.ticketOutcomes ?? []).some(
    (outcome) => (outcome.outcome === "failed" || outcome.outcome === "deferred") && (outcome.reasonCode === void 0 || outcome.reasonCode === "unknown")
  );
  if (hasUnclassifiedCandidateOutcome) return true;
  return callbackContractDiagnostics(report).some(
    (diagnostic) => RETRY_BLOCKING_CALLBACK_DIAGNOSTICS.has(diagnostic.errorCode ?? "")
  );
}
__name(terminalApplyFailureNeedsHumanReconciliation, "terminalApplyFailureNeedsHumanReconciliation");
function enrichReportDiagnostics(report) {
  const extra = callbackContractDiagnostics(report);
  if (extra.length === 0) return report;
  return {
    ...report,
    metadata: {
      ...report.metadata ?? {},
      failureDiagnostics: [
        ...report.metadata?.failureDiagnostics ?? [],
        ...extra
      ].slice(0, 32)
    }
  };
}
__name(enrichReportDiagnostics, "enrichReportDiagnostics");
var SAFE_GRAPH_DIAGNOSTIC_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;
function safeGraphDiagnostic(value) {
  return typeof value === "string" && SAFE_GRAPH_DIAGNOSTIC_PATTERN.test(value) ? value : void 0;
}
__name(safeGraphDiagnostic, "safeGraphDiagnostic");
function graphFailureHistoryDetails(error) {
  if (error instanceof GraphApiError) {
    const errorType2 = safeGraphDiagnostic(error.metadata.errorType) ?? error.name;
    const errorCode = safeGraphDiagnostic(error.metadata.errorCode);
    const upstreamRequestId = safeGraphDiagnostic(error.metadata.requestId);
    const failureDiagnostics = parseSafeFailureDiagnostics([{
      stage: "graph",
      errorType: errorType2,
      errorCode,
      httpStatus: error.status,
      message: error.metadata.errorMessage
    }]) ?? [];
    return {
      httpStatus: error.status,
      errorType: errorType2,
      ...errorCode === void 0 ? {} : { errorCode },
      ...upstreamRequestId === void 0 ? {} : { upstreamRequestId },
      failureDiagnostics
    };
  }
  if (error instanceof GraphConfigurationError) {
    return {
      errorType: error.name,
      errorCode: "missing_configuration",
      failureDiagnostics: [{
        stage: "graph",
        errorType: error.name,
        errorCode: "missing_configuration",
        message: "Microsoft Graph configuration is incomplete."
      }]
    };
  }
  const errorType = error instanceof Error ? error.name : "unknown";
  return {
    errorType,
    failureDiagnostics: parseSafeFailureDiagnostics([{
      stage: "graph",
      errorType,
      message: error instanceof Error ? error.message : void 0
    }]) ?? []
  };
}
__name(graphFailureHistoryDetails, "graphFailureHistoryDetails");
function transportRetryDelayMs(config, retryCount, retryAfterSeconds) {
  const fallback = retryCount >= config.resultMaxRetries ? 30 * 60 * 1e3 : retryDelayMs(retryCount);
  if (retryAfterSeconds === void 0) return fallback;
  return Math.min(
    Math.max(1e3, retryAfterSeconds * 1e3),
    config.resultMaxRetryAfterMs
  );
}
__name(transportRetryDelayMs, "transportRetryDelayMs");
function queuedDispatchWaitReason(state, queued) {
  if (!queued && state.pendingDispatchWaitReason === "reconciliation_hold") {
    return "reconciliation_hold";
  }
  if (!queued) return void 0;
  if (state.reconciliationHold !== null || state.pendingDispatchWaitReason === "reconciliation_hold") {
    return "reconciliation_hold";
  }
  return state.unavailableRetryWindow !== null || state.pendingDispatchWaitReason === "unavailable_retry" ? "unavailable_retry" : "active_agent_run";
}
__name(queuedDispatchWaitReason, "queuedDispatchWaitReason");
function recordNotificationRegistration(state, config, result, wasFrozen, now) {
  if (result.accepted <= 0) return;
  const queued = wasFrozen || !state.pending && state.queuedPending && state.queuedNotificationWindowStartedAt !== null;
  const nextAt = queued ? state.queuedDueAt : state.dueAt;
  recordDispatchHistory(state, now, {
    event: queued ? "notification_queued" : "notification_accepted",
    scopeMode: config.scopeMode,
    batchSequence: queued ? state.triggerSequence + 1 : void 0,
    notificationCount: result.accepted,
    nextAt: nextAt === null || nextAt === void 0 ? void 0 : new Date(nextAt).toISOString(),
    waitReason: queuedDispatchWaitReason(state, queued)
  });
}
__name(recordNotificationRegistration, "recordNotificationRegistration");
function createPendingTriggerScope(state, config, now) {
  if (config.scopeMode === "new-email-tickets") {
    if (state.pendingReason !== "new_message" || state.pendingNotificationWindowStartedAt === null) {
      return null;
    }
    const windowStart = state.pendingNotificationWindowStartedAt;
    if (config.fastTargetedModeEnabled) {
      state.pendingNotificationWindowEndedAt = Math.max(
        windowStart,
        Math.min(state.pendingNotificationWindowEndedAt ?? now, now)
      );
    } else {
      state.pendingNotificationWindowEndedAt ??= windowStart + config.debounceMs + config.cooldownMs + config.maxDebounceMs;
    }
    const scopeStart = Math.max(0, windowStart - (state.pendingNotificationLookbackMs ?? config.newEmailLookbackMs));
    if (!Number.isFinite(scopeStart) || !Number.isFinite(state.pendingNotificationWindowEndedAt) ||
        scopeStart >= state.pendingNotificationWindowEndedAt) return null;
    return {
      mode: "new-email-tickets",
      createdFrom: new Date(Math.max(
        0,
        windowStart - (state.pendingNotificationLookbackMs ?? config.newEmailLookbackMs)
      )).toISOString(),
      createdTo: new Date(state.pendingNotificationWindowEndedAt).toISOString(),
      source: "EMAIL"
    };
  }
  return {
    mode: "full-new-calls",
    reason: state.pendingReason === "lifecycle" ? "lifecycle-recovery" : "configured"
  };
}
__name(createPendingTriggerScope, "createPendingTriggerScope");
function effectiveResultDeadlineAt(state, config, now) {
  const persistedDeadline = state.resultDeadlineAt ?? state.dueAt;
  if (state.acceptedRunLeaseUnknown) return state.dueAt ?? persistedDeadline;
  const acceptedAt = state.lastAcceptedTrigger?.acceptedAt;
  if (!acceptedAt) return persistedDeadline;
  const acceptedTime = Date.parse(acceptedAt);
  if (!Number.isFinite(acceptedTime)) return persistedDeadline;
  const configuredDeadlines = [acceptedTime + config.resultWatchdogMs];
  if (config.staleRunRecoveryEnabled) {
    configuredDeadlines.push(acceptedTime + config.acceptedRunMaxAgeMs);
  }
  const configuredDeadline = Math.min(...configuredDeadlines);
  if (persistedDeadline === null) return configuredDeadline;
  const pollingScheduleActive = state.resultDeadlineAt !== null && state.dueAt !== null && state.dueAt !== state.resultDeadlineAt;
  if (config.resultPollDueGatingEnabled && now !== void 0 && pollingScheduleActive && state.dueAt > now && configuredDeadline <= now) {
    return state.dueAt;
  }
  return Math.min(persistedDeadline, configuredDeadline);
}
__name(effectiveResultDeadlineAt, "effectiveResultDeadlineAt");
function acceptedRunAgeMs(state, now) {
  const acceptedAt = state.lastAcceptedTrigger?.acceptedAt;
  if (!acceptedAt) return null;
  const acceptedTime = Date.parse(acceptedAt);
  if (!Number.isFinite(acceptedTime)) return null;
  return Math.max(0, now - acceptedTime);
}
__name(acceptedRunAgeMs, "acceptedRunAgeMs");
function staleAcceptedRunFailureDiagnostics(diagnostics, config) {
  return [
    ...agentRunFailureDiagnostics(diagnostics),
    {
      stage: "agent_run_status",
      errorType: "stale_run",
      errorCode: "accepted_run_max_age_exceeded",
      message: `Accepted Agent run exceeded the ${Math.floor(config.acceptedRunMaxAgeMs / 1e3)} second maximum age.`,
      ...diagnostics.httpStatus === void 0 ? {} : { httpStatus: diagnostics.httpStatus }
    }
  ].slice(0, 32);
}
__name(staleAcceptedRunFailureDiagnostics, "staleAcceptedRunFailureDiagnostics");
function keepUnknownAcceptedLease(state, config, now) {
  const nextAt = Math.max(now + config.resultWatchdogMs, state.cooldownUntil);
  state.acceptedRunLeaseUnknown = true;
  state.resultDeadlineAt = nextAt;
  state.dueAt = nextAt;
  markFailure(state, "ambiguous", now, nextAt);
  recordDispatchHistory(state, now, {
    event: "active_run_wait",
    attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
    retryCount: state.retryCount,
    agentRunIdPresent: false,
    nextAt: new Date(nextAt).toISOString(),
    waitMs: nextAt - now,
    waitReason: "result_watchdog"
  }, state.pendingTriggerScope);
}
__name(keepUnknownAcceptedLease, "keepUnknownAcceptedLease");
function widenTargetedEmailScopeForRecovery(state, config) {
  if (state.pendingTriggerScope?.targetTicketNumbers) return;
  if (!config.fastTargetedModeEnabled || state.pendingTriggerScope?.mode !== "new-email-tickets" || state.pendingNotificationWindowStartedAt === null) {
    return;
  }
  const widenedCreatedFrom = new Date(Math.max(
    0,
    state.pendingNotificationWindowStartedAt - config.newEmailLookbackMs
  )).toISOString();
  const currentCreatedFrom = Date.parse(state.pendingTriggerScope.createdFrom);
  const widenedTime = Date.parse(widenedCreatedFrom);
  const widenedScope = { ...state.pendingTriggerScope, createdFrom: widenedCreatedFrom };
  // An empty-result recovery must not grow a released tail back into a hold.
  if (config.attentionTailIsolationEnabled && scopeOverlapsAttention(state, config, widenedScope)) return;
  if (!Number.isFinite(currentCreatedFrom) || widenedTime < currentCreatedFrom) {
    state.pendingTriggerScope.createdFrom = widenedCreatedFrom;
  }
  state.pendingNotificationLookbackMs = Math.max(
    state.pendingNotificationLookbackMs ?? 0,
    config.newEmailLookbackMs
  );
}
__name(widenTargetedEmailScopeForRecovery, "widenTargetedEmailScopeForRecovery");
function recoverStaleBroadScope(state, config, now) {
  if (config.scopeMode !== "new-email-tickets" || !state.pending || state.executionPhase === "awaiting_result" || state.pendingTriggerScope?.mode !== "full-new-calls") {
    return;
  }
  if (state.pendingNotificationWindowStartedAt !== null) {
    recordDispatchHistory(state, now, {
      event: "orphan_recovered",
      failureKind: "ambiguous",
      attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
      retryCount: state.retryCount,
      waitReason: "bounded_recovery"
    }, state.pendingTriggerScope);
    state.pendingReason = "new_message";
    state.pendingNotificationWindowEndedAt ??= state.pendingNotificationWindowStartedAt + config.debounceMs + config.cooldownMs + config.maxDebounceMs;
    state.pendingTriggerScope = null;
    state.executionPhase = "pending_dispatch";
    state.dispatchAttempt = 0;
    state.resultDeadlineAt = null;
    state.retryCount = 0;
    state.dueAt = now;
    return;
  }
  recordDispatchHistory(state, now, {
    event: "orphan_recovered",
    failureKind: "ambiguous",
    attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
    retryCount: state.retryCount,
    waitReason: "bounded_recovery"
  }, state.pendingTriggerScope);
  resetPendingDispatch(state);
  promoteQueuedDispatchSafely(state, now, config);
}
__name(recoverStaleBroadScope, "recoverStaleBroadScope");
function queueCurrentEmailWindow(state, now) {
  if (state.pendingNotificationWindowStartedAt === null) return false;
  const currentStart = state.pendingNotificationWindowStartedAt;
  const currentEnd = state.pendingNotificationWindowEndedAt ?? currentStart;
  const currentLastNotification = state.lastNotificationAt ?? currentStart;
  const currentDebounceStart = state.debounceWindowStartedAt ?? currentStart;
  if (state.queuedPending && state.queuedNotificationWindowStartedAt !== null) {
    state.queuedNotificationWindowStartedAt = Math.min(
      state.queuedNotificationWindowStartedAt,
      currentStart
    );
    state.queuedNotificationWindowEndedAt = Math.max(
      state.queuedNotificationWindowEndedAt ?? currentEnd,
      currentEnd
    );
    state.queuedLastNotificationAt = Math.max(
      state.queuedLastNotificationAt ?? currentLastNotification,
      currentLastNotification
    );
    state.queuedDebounceWindowStartedAt = Math.min(
      state.queuedDebounceWindowStartedAt ?? currentDebounceStart,
      currentDebounceStart
    );
    state.queuedNotificationLookbackMs = Math.max(
      state.queuedNotificationLookbackMs ?? 0,
      state.pendingNotificationLookbackMs ?? 0
    );
  } else {
    state.queuedPending = true;
    state.queuedReason = "new_message";
    state.queuedNotificationWindowStartedAt = currentStart;
    state.queuedNotificationWindowEndedAt = currentEnd;
    state.queuedLastNotificationAt = currentLastNotification;
    state.queuedDebounceWindowStartedAt = currentDebounceStart;
    state.queuedNotificationLookbackMs = state.pendingNotificationLookbackMs;
  }
  state.queuedReason = "new_message";
  state.queuedDueAt = now;
  return true;
}
__name(queueCurrentEmailWindow, "queueCurrentEmailWindow");
function nextDeferredAt(state, config) {
  const candidates = [
    state.unavailableRetryWindow !== null ? state.unavailableRetryWindow.dueAt : void 0,
    state.reconciliationHold !== null ? state.reconciliationHold.dueAt : void 0,
    state.queuedPending && !(state.queuedBlockedByAttention && state.attentionBlockedWindow === null) && !(config !== void 0 && queuedOverlapsAttention(state, config)) && !(config !== void 0 && queuedOverlapsReconciliationHold(state, config)) && !(config !== void 0 && queuedOverlapsDeferredWork(state, config)) && state.queuedDueAt !== null ? state.queuedDueAt : void 0
  ].filter((at) => at !== void 0 && Number.isFinite(at));
  return candidates.length === 0 ? void 0 : Math.min(...candidates);
}
__name(nextDeferredAt, "nextDeferredAt");
function nextScheduledAt(state, now = Date.now(), config) {
  const candidates = [state.dueAt, nextDeferredAt(state, config)].filter((at) => at !== null && at !== void 0 && Number.isFinite(at));
  const next = candidates.length === 0 ? void 0 : Math.min(...candidates);
  if (state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > now) {
    return next === void 0 ? state.sharedRateLimitUntil : Math.max(next, state.sharedRateLimitUntil);
  }
  return next;
}
__name(nextScheduledAt, "nextScheduledAt");
function canPromoteQueuedDispatch(state, now, config) {
  if (!state.queuedPending || state.queuedBlockedByAttention && state.attentionBlockedWindow === null) return false;
  if (sharedRateLimitActive(state, now)) return false;
  if (queuedOverlapsFreshRemainder(state, config)) return false;
  if (queuedOverlapsAttention(state, config)) {
    if (!isolateAttentionTail(state, config, now, true)) {
      parkQueuedAttentionWindow(state);
      return false;
    }
  }
  if (queuedOverlapsReconciliationHold(state, config)) return false;
  if (queuedOverlapsDeferredWork(state, config)) return false;
  return true;
}
__name(canPromoteQueuedDispatch, "canPromoteQueuedDispatch");
function promoteQueuedDispatchSafely(state, now, config) {
  return canPromoteQueuedDispatch(state, now, config) && promoteQueuedDispatch(state, now, config);
}
__name(promoteQueuedDispatchSafely, "promoteQueuedDispatchSafely");
// When a run finishes just before ingestion is due, reserve the older
// ordinary queue first. Otherwise a new notification can overtake it and
// its lookback can cause the earlier tickets to be parked. Never reserve
// ahead of a due retry or a protected range. Promotion keeps the due time.
function canReserveIngestingMail(state, config) {
  if (!config.burstLimit || !config.fastTargetedModeEnabled ||
      state.queuedReason !== "new_message" || state.queuedNotificationWindowStartedAt === null ||
      state.queuedUnavailableRetryCount || state.queuedLifecycleRecoveryRequested ||
      state.queuedBlockedByAttention || queuedOverlapsAttention(state, config) ||
      queuedOverlapsDeferredWork(state, config)) return false;
  return state.queuedDueAt < (state.reconciliationHold?.dueAt ?? Infinity) &&
    state.queuedDueAt < (state.unavailableRetryWindow?.dueAt ?? Infinity);
}
function promoteUnavailableRetryDispatchSafely(state, now, config) {
  if (sharedRateLimitActive(state, now)) return false;
  return promoteUnavailableRetryDispatch(state, now, config);
}
__name(promoteUnavailableRetryDispatchSafely, "promoteUnavailableRetryDispatchSafely");
function promoteOverdueHold(state, now) {
  return state.reconciliationHold !== null && now - state.reconciliationHold.dueAt >= 60000 &&
    promoteReconciliationHold(state, now);
}
function promoteDueDeferredDispatch(state, now, config, includeOrdinaryQueue = true) {
  if (sharedRateLimitActive(state, now)) return false;
  if (promoteOverdueHold(state, now)) return true;
  const queuedIsDue = state.queuedPending && (state.queuedDueAt === null || state.queuedDueAt <= now) &&
    (includeOrdinaryQueue || state.queuedUnavailableRetryCount > 0);
  if (queuedIsDue && promoteQueuedDispatchSafely(state, now, config)) return true;
  if (state.unavailableRetryWindow !== null) {
    if (state.unavailableRetryWindow.dueAt <= now) {
      return promoteUnavailableRetryDispatchSafely(state, now, config);
    }
  }
  if (state.reconciliationHold !== null && state.reconciliationHold.dueAt <= now) {
    return promoteReconciliationHold(state, now);
  }
  return false;
}
__name(promoteDueDeferredDispatch, "promoteDueDeferredDispatch");
function unavailableRetryWindowFromPending(state, retryCount, dueAt) {
  const scope = state.pendingTriggerScope;
  const windowStart = state.pendingNotificationWindowStartedAt;
  if (scope?.mode !== "new-email-tickets" || windowStart === null) return null;
  const scopeEnd = Date.parse(scope.createdTo);
  if (!Number.isFinite(scopeEnd)) return null;
  return {
    scope: { ...scope },
    notificationWindowStartedAt: windowStart,
    notificationWindowEndedAt: scopeEnd,
    notificationLookbackMs: state.pendingNotificationLookbackMs,
    lastNotificationAt: state.lastNotificationAt,
    debounceWindowStartedAt: state.debounceWindowStartedAt,
    retryCount,
    dueAt
  };
}
__name(unavailableRetryWindowFromPending, "unavailableRetryWindowFromPending");
function releaseUnavailableTargetedWindow(state, config, now, retryAfterSeconds) {
  const retryDelay = retryAfterSeconds === void 0 ? UNAVAILABLE_TRIGGER_RETRY_DELAY_MS : Math.min(
    Math.max(1e3, retryAfterSeconds * 1e3),
    config.resultMaxRetryAfterMs
  );
  const nextAt = now + retryDelay;
  const retryCount = Math.min(config.resultMaxRetries, state.retryCount + 1);
  const retryWindow = unavailableRetryWindowFromPending(state, retryCount, nextAt);
  if (retryWindow === null) return void 0;
  if (state.unavailableRetryWindow === null) {
    state.unavailableRetryWindow = retryWindow;
  } else {
    const existingQueuedDueAt = state.queuedDueAt;
    const existingQueuedRetryCount = state.queuedUnavailableRetryCount;
    if (!queueCurrentEmailWindow(state, now)) return void 0;
    state.queuedUnavailableRetryCount = Math.max(existingQueuedRetryCount, retryCount);
    state.queuedDueAt = existingQueuedRetryCount > 0 && existingQueuedDueAt !== null && existingQueuedDueAt > now ? existingQueuedDueAt : Math.max(existingQueuedDueAt ?? nextAt, nextAt);
  }
  resetPendingDispatch(state);
  const deferredAt = nextDeferredAt(state, config);
  markFailure(state, "configuration", now, deferredAt);
  return deferredAt;
}
__name(releaseUnavailableTargetedWindow, "releaseUnavailableTargetedWindow");
function recordUnavailableNeedsAttention(state, scope, now, retryCount, candidateFenceActive) {
  appendNeedsAttentionScope(state, scope);
  state.candidateAttentionFenceActive ||= candidateFenceActive;
  state.needsAttentionAt = now;
  state.needsAttentionRetryCount = retryCount;
  state.needsAttentionCount = Math.min(Number.MAX_SAFE_INTEGER, state.needsAttentionCount + 1);
  markFailure(state, "configuration", now);
  resetPendingDispatch(state);
}
__name(recordUnavailableNeedsAttention, "recordUnavailableNeedsAttention");
function appendNeedsAttentionScope(state, scope) {
  const protectedScope = scope.mode === "new-email-tickets" ? { ...scope } : { ...scope };
  // A later incident with the same bounds supersedes any earlier exception.
  for (const lease of state.runWriteLeases) {
    if (lease.validationRecovery && triageScopesEqual(lease.scope,protectedScope)) delete lease.validationRecovery;
  }
  if (!state.needsAttentionScopes.some((existing) => scopeIdentity(existing) === scopeIdentity(protectedScope))) {
    state.needsAttentionScopes = [...state.needsAttentionScopes, protectedScope].slice(-96);
  }
  state.needsAttentionScope = protectedScope;
  return protectedScope;
}
__name(appendNeedsAttentionScope, "appendNeedsAttentionScope");
function recordReconciliationNeedsAttention(state, scope, now, retryCount) {
  appendNeedsAttentionScope(state, scope);
  state.candidateAttentionFenceActive = true;
  state.needsAttentionAt = now;
  state.needsAttentionRetryCount = retryCount;
  state.needsAttentionCount = Math.min(Number.MAX_SAFE_INTEGER, state.needsAttentionCount + 1);
  markFailure(state, "ambiguous", now);
  resetPendingDispatch(state);
}
__name(recordReconciliationNeedsAttention, "recordReconciliationNeedsAttention");
// Keep the legacy head field so alarm, health and idle guards continue to
// observe every non-empty queue. Holds never combine scopes or increase caps.
const MAX_RECONCILIATION_HOLDS = 8;
function heldRetries(state) {
  return [state.reconciliationHold, ...(state.reconciliationBacklog ?? [])].filter(Boolean);
}
function heldScopes(state) {
  return heldRetries(state).map(hold => hold.scope);
}
function retainRetry(state, hold) {
  const holds = heldRetries(state);
  if (!hold || holds.length >= MAX_RECONCILIATION_HOLDS || holds.some(h => h.triggerId === hold.triggerId)) return false;
  holds.push(hold);
  holds.sort((a, b) => a.dueAt - b.dueAt);
  state.reconciliationHold = holds.shift();
  state.reconciliationBacklog = holds;
  return true;
}
function reconciliationHoldFromPending(state, now) {
  const scope = state.pendingTriggerScope;
  const triggerId = state.pendingTriggerId;
  const windowStartedAt = state.pendingNotificationWindowStartedAt;
  if (scope?.mode !== "new-email-tickets" || typeof triggerId !== "string" || windowStartedAt === null) return null;
  const scopeEnd = Date.parse(scope.createdTo);
  const windowEndedAt = state.pendingNotificationWindowEndedAt ?? scopeEnd;
  if (!Number.isFinite(scopeEnd) || windowEndedAt === null || !Number.isFinite(windowEndedAt)) return null;
  return {
    triggerId,
    scope: { ...scope },
    notificationWindowStartedAt: windowStartedAt,
    notificationWindowEndedAt: windowEndedAt,
    notificationLookbackMs: state.pendingNotificationLookbackMs,
    lastNotificationAt: state.lastNotificationAt,
    debounceWindowStartedAt: state.debounceWindowStartedAt,
    retryCount: state.retryCount,
    dispatchAttempt: state.dispatchAttempt,
    emptyTargetedRecoveryPending: state.emptyTargetedRecoveryPending,
    queueCheckOnly: state.queueCheckOnly,
    dueAt: state.dueAt ?? now
  };
}
__name(reconciliationHoldFromPending, "reconciliationHoldFromPending");
function promoteReconciliationHold(state, now) {
  const hold = state.reconciliationHold;
  if (hold === null || hold.dueAt > now || state.pending || sharedRateLimitActive(state, now)) return false;
  state.pending = true;
  state.pendingDispatchWasQueued = false;
  state.pendingDispatchWaitReason = "reconciliation_hold";
  state.pendingReason = "new_message";
  state.pendingTriggerId = hold.triggerId;
  state.pendingNotificationWindowStartedAt = hold.notificationWindowStartedAt;
  state.pendingNotificationWindowEndedAt = hold.notificationWindowEndedAt;
  state.pendingNotificationLookbackMs = hold.notificationLookbackMs;
  state.lastNotificationAt = hold.lastNotificationAt;
  state.debounceWindowStartedAt = hold.debounceWindowStartedAt;
  state.dueAt = now;
  state.pendingTriggerScope = { ...hold.scope };
  state.executionPhase = "pending_dispatch";
  state.dispatchAttempt = hold.dispatchAttempt;
  state.resultDeadlineAt = null;
  state.retryCount = hold.retryCount;
  state.emptyTargetedRecoveryPending = hold.emptyTargetedRecoveryPending !== false;
  state.queueCheckOnly = hold.queueCheckOnly === true;
  state.reconciliationHold = state.reconciliationBacklog?.shift() ?? null;
  recordDispatchHistory(state, now, {
    event: "reconciliation_released",
    attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
    retryCount: state.retryCount,
    waitReason: "reconciliation_hold",
    nextAt: new Date(now).toISOString()
  }, state.pendingTriggerScope);
  return true;
}
__name(promoteReconciliationHold, "promoteReconciliationHold");
function parkRetryForDisjointQueue(state, now, config) {
  if (!separationEnabled(config) || config.scopeMode !== "new-email-tickets" || !state.pending ||
      state.executionPhase !== "retry_wait" || state.pendingTriggerScope?.mode !== "new-email-tickets" ||
      !state.queuedPending || state.queuedNotificationWindowStartedAt === null || state.dueAt === null ||
      previousRetryRunNeedsDrain(state)) return false;
  const queuedScope = queuedEmailScope(state, config);
  const hold = reconciliationHoldFromPending(state, now);
  if (queuedScope === null || hold === null || !targetedScopesDisjoint(hold.scope, queuedScope)) return false;
  // With a full backlog leave the active retry and queued mail in place.
  if (!retainRetry(state, hold)) return false;
  recordDispatchHistory(state, now, {
    event: "retry_yielded_to_fresh_work",
    attempt: hold.dispatchAttempt > 0 ? hold.dispatchAttempt : void 0,
    retryCount: hold.retryCount,
    waitReason: "reconciliation_hold",
    nextAt: new Date(hold.dueAt).toISOString()
  }, hold.scope);
  resetPendingDispatch(state);
  refreshQueuedAttentionBlock(state, config, now);
  return promoteQueuedDispatchSafely(state, now, config);
}
__name(parkRetryForDisjointQueue, "parkRetryForDisjointQueue");
function recoverStaleAcceptedRun(state, config, now, diagnostics) {
  if (!config.staleRunRecoveryEnabled || !state.pending || state.executionPhase !== "awaiting_result" && state.executionPhase !== "retry_wait" || typeof state.lastAcceptedTrigger?.runId !== "string") {
    return false;
  }
  const ageMs = acceptedRunAgeMs(state, now);
  if (ageMs === null || ageMs < config.acceptedRunMaxAgeMs) return false;
  if (separationEnabled(config) && (diagnostics.status === "queued" || diagnostics.status === "in_progress" || diagnostics.status === "suspended" || diagnostics.status === "unavailable")) return false;
  const scope = state.pendingTriggerScope;
  const failureDiagnostics = staleAcceptedRunFailureDiagnostics(diagnostics, config);
  recordDispatchHistory(state, now, {
    event: "stale_run_recovered",
    failureKind: "ambiguous",
    attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
    retryCount: state.retryCount,
    agentRunIdPresent: true,
    agentRunStatus: diagnostics.status,
    httpStatus: diagnostics.httpStatus,
    errorType: diagnostics.errorType,
    errorCode: diagnostics.errorCode,
    upstreamRequestId: diagnostics.requestId,
    waitReason: "bounded_recovery",
    waitMs: Math.min(ageMs, 1e9),
    failureDiagnostics
  }, scope);
  if (scope?.mode === "new-email-tickets") {
    if (separationEnabled(config)) {
      recordReconciliationNeedsAttention(state, scope, now, state.retryCount);
      refreshQueuedAttentionBlock(state, config);
      promoteQueuedDispatchSafely(state, now, config);
      return true;
    }
    queueCurrentEmailWindow(state, now);
  }
  markFailure(state, "ambiguous", now);
  resetPendingDispatch(state);
  promoteQueuedDispatchSafely(state, now, config);
  return true;
}
__name(recoverStaleAcceptedRun, "recoverStaleAcceptedRun");
// A write lease is independent of diagnostic captures and callback receipts.
// It cannot authorize a plan; the MCP's existing approval/stale/dedupe gates remain.
const RUN_LEASE_PROTOCOL = "triage-run-lease-v1";
const RUN_START_PROTOCOL = "triage-run-start-v1";
const SUBSET_OPERATION_PROTOCOL = "triage-subset-operations-v1";
const QUERY_PARTITION_PROTOCOL = "triage-query-partition-v1";
const PREWRITE_REASSESSMENT_PROTOCOL = "triage-prewrite-reassessment-v1";
function subsetOperationId(triggerId, numbers) {
  let hash = 2166136261;
  for (const c of JSON.stringify([...numbers].sort())) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return `subset-${(hash >>> 0).toString(16).padStart(8,"0")}:${triggerId}`;
}
function operationReferences(lease) {
  return [...new Map([...(lease?.operationReferences ?? []), ...(lease?.operationReference ? [lease.operationReference] : [])]
    .map(ref=>[ref.operationId,ref])).values()].slice(0,10);
}
function correlatedReference(lease, reference) {
  return reference && (reference.operationId === lease.triggerId ||
    Array.isArray(reference.ticketNumbers) && reference.ticketNumbers.length>0 && reference.ticketNumbers.length<=50 &&
    reference.ticketNumbers.every(id=>typeof id==="string" && /^\d{1,24}$/.test(id)) &&
    new Set(reference.ticketNumbers).size===reference.ticketNumbers.length &&
    reference.operationId === subsetOperationId(lease.triggerId,reference.ticketNumbers));
}
// An accepted handoff can keep writing after the Agent returns. Reserve only
// members of a correlated operation (or an item admitted at live pre-write),
// never an entire time window or the other candidates in a mixed query.
function ownsTicket(lease, number) {
  return lease.authorizedItems.includes(number) || operationReferences(lease).some(ref =>
    correlatedReference(lease,ref) && Array.isArray(ref.ticketNumbers) && ref.ticketNumbers.includes(number));
}
function priorOperationOwns(state, triggerId, number) {
  return state.runWriteLeases.some(lease => lease.triggerId !== triggerId && ownsTicket(lease,number));
}
function validQueryCandidates(rows, numbers, scope) {
  const bounds = finiteScopeBounds(scope);
  return bounds && Array.isArray(rows) && rows.length > 0 && rows.length === numbers.length &&
    rows.every((row,i) => isRecord(row) && keysAreBounded(row, ["number","id","created"]) &&
      row.number === numbers[i] && typeof row.id === "string" && /^[1-9]\d{0,23}$/.test(row.id) &&
      Number.isSafeInteger(row.created) && row.created >= bounds.from && row.created < bounds.to) &&
    new Set(rows.map(row=>row.id)).size === rows.length;
}
function freezeQueryPartition(state, lease, body) {
  const {ticketNumbers:numbers, candidates, invocationId} = body;
  if (!Array.isArray(numbers) || numbers.length > 50 ||
      !numbers.every(id=>typeof id==="string" && /^\d{1,24}$/.test(id)) ||
      new Set(numbers).size!==numbers.length) return null;
  const partitioned = body.partitionProtocol===QUERY_PARTITION_PROTOCOL && invocationId &&
    lease.startGuardProtocol===RUN_START_PROTOCOL && !lease.scope.targetTicketNumbers &&
    validQueryCandidates(candidates,numbers,lease.scope);
  // Old bindings may still observe ordinary queries during a rolling deploy.
  // Never drop a candidate on an old binding or change an existing snapshot.
  if (body.partitionProtocol !== undefined && (body.partitionProtocol!==QUERY_PARTITION_PROTOCOL ||
      !validQueryCandidates(candidates,numbers,lease.scope))) return null;
  const excluded = partitioned ? (lease.queryCompleted ? lease.excludedTicketNumbers ?? [] :
    numbers.filter(number=>priorOperationOwns(state,lease.triggerId,number))) : [];
  const effective = numbers.filter(number=>!excluded.includes(number));
  const rows = partitioned ? candidates.filter(row=>!excluded.includes(row.number)) : undefined;
  if (lease.queryTicketNumbers && JSON.stringify(lease.queryTicketNumbers)!==JSON.stringify(effective) ||
      lease.queryCandidates && JSON.stringify(lease.queryCandidates)!==JSON.stringify(rows)) return null;
  if (partitioned && !lease.queryCompleted) {
    lease.queryCandidates = rows;
    lease.excludedTicketNumbers = excluded;
  }
  lease.queryTicketNumbers = effective;
  lease.queryCompleted = true;
  lease.queryInvocationId = invocationId;
  lease.pendingRead = undefined;
  return partitioned ? {observed:true, partitionProtocol:QUERY_PARTITION_PROTOCOL, invocationId,
    ticketNumbers:effective, excludedTicketNumbers:numbers.filter(id=>excluded.includes(id))} : {observed:true};
}
const TERMINAL_READ_RENEWAL_PROTOCOL = "bounded-terminal-read-v1";
function renewableReadFailure(read) {
  return read?.state === "failed" && (read.errorClassification === "HTTP_ERROR" && [401,408,429,500,502,503,504].includes(read.httpStatus) ||
    ["TIMEOUT","NETWORK_ERROR","RATE_LIMITED"].includes(read.errorClassification));
}
function observableReadFailure(read) {
  return renewableReadFailure(read) || read?.state === "failed" && read.errorClassification === "HTTP_ERROR" &&
    Number.isInteger(read.httpStatus) && read.httpStatus >= 400 && read.httpStatus <= 599;
}
function noPossibleAutomaticWrite(state, triggerId) {
  const leases = state.runWriteLeases.filter(lease => lease.triggerId === triggerId);
  return leases.length > 0 && leases.every(lease => !lease.operationReference && !lease.applyIntentObserved &&
    !lease.writeCheckObserved && !lease.preparationObservation && !lease.nonReadWorkObserved && !lease.rejectedCallbackUnsafe && lease.authorizedItems.length === 0);
}
function canRefreshEmptyQuerySnapshot(state, config, previous, attempt) {
  return state.executionPhase === "awaiting_result" && attempt === state.dispatchAttempt &&
    eligibleEmptyQueryRefresh(state, config, previous, attempt);
}
function eligibleEmptyQueryRefresh(state, config, previous, attempt) {
  const scope = state.pendingTriggerScope, oldScope = previous?.scope;
  if (!config.fastTargetedModeEnabled || !state.pending ||
      !state.emptyTargetedRecoveryPending || !(attempt > previous?.attempt) ||
      previous.queryCompleted !== true || !Array.isArray(previous.queryTicketNumbers) || previous.queryTicketNumbers.length !== 0 ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(previous.queryInvocationId ?? "") ||
      scope?.mode !== "new-email-tickets" || oldScope?.mode !== "new-email-tickets" ||
      scope.source !== "EMAIL" || oldScope.source !== scope.source ||
      scope.targetTicketNumbers !== undefined || oldScope.targetTicketNumbers !== undefined ||
      scope.replayOfEventId !== undefined || oldScope.replayOfEventId !== undefined) return false;
  const from = Date.parse(scope.createdFrom), to = Date.parse(scope.createdTo);
  const oldFrom = Date.parse(oldScope.createdFrom), oldTo = Date.parse(oldScope.createdTo);
  if (![from, to, oldFrom, oldTo].every(Number.isFinite) || oldFrom >= oldTo ||
      from > oldFrom || to < oldTo || from === oldFrom && to === oldTo) return false;
  // Only the existing empty-result ingestion retry may acquire a new snapshot.
  // Preserve every previous lease and fail closed after any possible write.
  return noPossibleAutomaticWrite(state, previous.triggerId) && state.runWriteLeases
    .filter(lease => lease.triggerId === previous.triggerId).every(lease =>
      !lease.pendingRead && !lease.intentUnsettled &&
      (lease.operationReferences === undefined || Array.isArray(lease.operationReferences) && lease.operationReferences.length === 0) &&
      (lease.queryTicketNumbers === undefined || Array.isArray(lease.queryTicketNumbers) && lease.queryTicketNumbers.length === 0));
}
function ensureAcceptedWriteLease(state, config) {
  const accepted = state.lastAcceptedTrigger;
  const issuedAt = Date.parse(accepted?.acceptedAt ?? "");
  if (!accepted?.triggerId || state.pendingTriggerId !== accepted.triggerId || !Number.isFinite(issuedAt) || !state.pendingTriggerScope) return;
  const attempt = accepted.attempt ?? state.dispatchAttempt;
  if (state.runWriteLeases.some(lease => lease.triggerId === accepted.triggerId && lease.attempt === attempt)) return;
  const previous = [...state.runWriteLeases].reverse().find(lease => lease.triggerId === accepted.triggerId);
  const freshQuery = canRefreshEmptyQuerySnapshot(state, config, previous, attempt);
  state.runWriteLeases.push({triggerId: accepted.triggerId, attempt, runId: accepted.runId,
    triggerUrl: accepted.triggerUrl, conversationUrl: accepted.conversationUrl,
    scope: {...state.pendingTriggerScope}, issuedAt, expiresAt: Math.min(issuedAt + config.acceptedRunMaxAgeMs,
      previous?.prewriteReassessmentCount ? previous.prewriteReassessmentDeadlineAt : Infinity),
    revokedAt: null, authorizedItems: [],
    assessmentTrackingProtocol: previous ? previous.assessmentTrackingProtocol : PREWRITE_REASSESSMENT_PROTOCOL,
    assessmentOnly: previous ? previous.assessmentOnly : true,
    ...(previous ? {pendingRead: previous.pendingRead, queryCompleted: freshQuery ? undefined : previous.queryCompleted,
      queryTicketNumbers: freshQuery ? undefined : previous.queryTicketNumbers,
      queryCandidates: freshQuery ? undefined : previous.queryCandidates,
      excludedTicketNumbers: freshQuery ? undefined : previous.excludedTicketNumbers,
      queryInvocationId: freshQuery ? undefined : previous.queryInvocationId, operationReference: previous.operationReference,
      operationReferences: previous.operationReferences, subsetProtocol: previous.subsetProtocol,
      intentUnsettled: previous.intentUnsettled,
      applyIntentObserved: previous.applyIntentObserved, writeCheckObserved: previous.writeCheckObserved,
      rejectedCallbackUnsafe: previous.rejectedCallbackUnsafe,
      startupRetryCount: previous.startupRetryCount, startupDeadlineAt: previous.startupDeadlineAt,
      prewriteReassessmentCount: previous.prewriteReassessmentCount, prewriteReassessmentDeadlineAt: previous.prewriteReassessmentDeadlineAt,
      readRenewals: previous.readRenewals, readFailureRetryCount: previous.readFailureRetryCount,
      readFailureDeadlineAt: previous.readFailureDeadlineAt} : {})});
  state.runWriteLeases = state.runWriteLeases.slice(-256);
}
function checkRunWriteLease(state, config, body, now, validatedContinuationLeaseUntil) {
  ensureAcceptedWriteLease(state, config);
  const lease = [...state.runWriteLeases].reverse().find(value => value.triggerId === body.triggerId);
  const denied = {protocol: RUN_LEASE_PROTOCOL, allowed: false, reason: "expired_revoked_or_unknown"};
  if (!lease || lease.revokedAt !== null || now >= (validatedContinuationLeaseUntil ?? lease.expiresAt) ||
      body.attempt !== undefined && body.attempt !== lease.attempt) return denied;
  // Even a rejected write check ends eligibility for first-read-only recovery.
  lease.writeCheckObserved = true;
  // Also fence a stale result, a legacy MCP, or a lost observation response.
  // An existing operation keeps its own item so its receipt can finish.
  const requested = [...(Array.isArray(body.expectedTicketNumbers) ? body.expectedTicketNumbers : []),
    ...(body.itemKey !== undefined ? [body.itemKey] : [])];
  if (requested.some(id=>lease.excludedTicketNumbers?.includes(id) ||
      !ownsTicket(lease,id) && priorOperationOwns(state,lease.triggerId,id)))
    return {...denied, reason:"ticket_owned_by_another_operation"};
  const recovery = lease.scope?.recoveryTicketId;
  if (recovery) {
    const target = lease.scope.targetTicketNumbers?.[0];
    const exact = values => Array.isArray(values) && values.length === 1 && values[0] === target;
    if (!target || !lease.queryCompleted || !exact(lease.queryTicketNumbers) ||
        body.expectedTicketNumbers !== undefined && !exact(body.expectedTicketNumbers) ||
        body.itemKey !== undefined && body.itemKey !== target) return denied;
    if (body.ticketCreatedTime !== undefined || body.ticketSource !== undefined) {
      const proof = body.recoveryProof;
      const updated = proof?.updatedTime;
      const timestamp = typeof updated === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,9})?)?Z?$/.test(updated) ?
        Date.parse(updated.endsWith("Z") ? updated : updated + "Z") : NaN;
      // The first mutation must still see the exact untouched revision.
      // A subsequent private note can follow our own verified field update.
      // The MCP continues to enforce its live per-stage revision checks.
      if (body.itemKey !== target || proof?.ticketId !== recovery || !Number.isFinite(timestamp) ||
          !lease.authorizedItems.includes(target) && timestamp !== Date.parse(lease.scope.createdFrom)) return denied;
    }
  }
  if (body.operationReference !== undefined) {
    const reference = body.operationReference;
    const refs = operationReferences(lease), existing = refs.find(ref=>ref.operationId===reference?.operationId);
    const numbers = body.expectedTicketNumbers ?? existing?.ticketNumbers;
    const selected = {...reference, ...(numbers ? {ticketNumbers:numbers} : {})};
    if (!isRecord(reference) || !correlatedReference(lease,selected) ||
        typeof reference.ownerHash !== "string" || !/^[a-f0-9]{8}(?:[a-f0-9]{56})?$/.test(reference.ownerHash) ||
        refs.some(ref=>ref.ownerHash!==reference.ownerHash) ||
        existing?.ticketNumbers && JSON.stringify(existing.ticketNumbers)!==JSON.stringify(numbers) ||
        reference.operationId!==body.triggerId && (!lease.queryCompleted || !Array.isArray(lease.queryTicketNumbers) ||
          numbers.some(id=>!lease.queryTicketNumbers.includes(id)) ||
          refs.some(ref=>ref.operationId!==reference.operationId && (!ref.ticketNumbers || numbers.some(id=>ref.ticketNumbers.includes(id))))) ||
        !existing && refs.length>=10) return {...denied, reason: "operation_correlation_mismatch"};
    lease.operationReferences = [...refs.filter(ref=>ref.operationId!==reference.operationId),selected];
    if (reference.operationId!==body.triggerId) lease.subsetProtocol = SUBSET_OPERATION_PROTOCOL;
    lease.operationReference ??= selected; // Legacy no-write/recovery fences remain conservative.
    if (body.expectedTicketNumbers) lease.intentUnsettled = false;
  }
  if (body.itemKey !== undefined) {
    if (typeof body.itemKey !== "string" || !/^\d{1,24}$/.test(body.itemKey)) return denied;
    const reference = operationReferences(lease).find(ref=>ref.operationId===body.operationReference?.operationId);
    if (reference?.ticketNumbers && !reference.ticketNumbers.includes(body.itemKey)) return denied;
    if (body.ticketCreatedTime !== undefined || body.ticketSource !== undefined) {
      // These fields come from the MCP's mandatory live pre-write read, not Agent evidence.
      const createdText = body.ticketCreatedTime ?? "";
      const created = Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(createdText) ? createdText + "Z" : createdText);
      const scope = lease.scope;
      if (scope?.mode !== "new-email-tickets" || body.ticketSource !== scope.source ||
          !Number.isFinite(created) || created < Date.parse(scope.createdFrom) || created >= Date.parse(scope.createdTo)) {
        return {...denied, reason: "ticket_outside_frozen_scope"};
      }
      if (!lease.authorizedItems.includes(body.itemKey)) {
        if (lease.authorizedItems.length >= 500) return denied;
        lease.authorizedItems.push(body.itemKey);
      }
    } else if (!lease.authorizedItems.includes(body.itemKey)) return {...denied, reason: "live_scope_check_required"};
  }
  return {protocol: RUN_LEASE_PROTOCOL, allowed: true, expiresAt: validatedContinuationLeaseUntil ?? lease.expiresAt};
}
async function recoverExpiredWriteLease(engine, state, now) {
  const config = engine.deps.config;
  ensureAcceptedWriteLease(state, config);
  const accepted = state.lastAcceptedTrigger;
  const lease = state.runWriteLeases.find(value => value.triggerId === accepted?.triggerId &&
    value.attempt === (accepted?.attempt ?? state.dispatchAttempt));
  if (!config.runLeaseExpiryEnabled || !config.enabled || !state.pending ||
      !["awaiting_result", "retry_wait"].includes(state.executionPhase) ||
      state.pendingTriggerId !== accepted?.triggerId || !accepted?.runId ||
      !lease || now < lease.expiresAt || lease.scope?.mode !== "new-email-tickets") return null;
  // Publishing order is safe: the old coordinator cannot release an active run
  // until the deployed MCP confirms its fail-closed mutation guard is enabled.
  let capability;
  try {
    const response = await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability", {signal: AbortSignal.timeout(5000)}));
    if (response?.ok) capability = await response.json();
  } catch { }
  if (capability?.protocol !== RUN_LEASE_PROTOCOL || capability.enforced !== true) return null;
  lease.revokedAt ??= now;
  // Durably fence before releasing or promoting ANY scope. Existing dispatcher
  // receipts remain reconcilable; this never cancels or replays an accepted write.
  await engine.deps.store.save(state);
  recordDispatchHistory(state, now, {event: "stale_run_recovered", failureKind: "ambiguous",
    attempt: lease.attempt, agentRunIdPresent: true, waitReason: "bounded_recovery",
    failureDiagnostics: {source: "run_write_lease", stage: "expiry", message: "Write permission expired; old scope retained for reconciliation. No replay."}}, lease.scope);
  recordReconciliationNeedsAttention(state, lease.scope, now, state.retryCount);
  refreshQueuedAttentionBlock(state, config, now);
  promoteQueuedDispatchSafely(state, now, config);
  const nextAt = state.pending ? Math.max(state.dueAt ?? now, state.cooldownUntil) : void 0;
  await engine.deps.store.save(state);
  if (nextAt !== void 0) await engine.deps.store.setAlarm(nextAt);
  return {status: "expired_run_quarantined", nextAt};
}
function recoverOrphanedAwaitingResult(state, config, now) {
  if (config.scopeMode !== "new-email-tickets" || !state.pending || state.executionPhase !== "awaiting_result" || typeof state.pendingTriggerId !== "string" || typeof state.lastAcceptedTrigger?.runId === "string") {
    return false;
  }
  if (state.acceptedRunLeaseUnknown) return false;
  const deadline = effectiveResultDeadlineAt(state, config, now);
  if (deadline === null || deadline > now) return false;
  if (state.pendingTriggerScope?.mode === "full-new-calls") {
    recordDispatchHistory(state, now, {
      event: "orphan_recovered",
      failureKind: "ambiguous",
      attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
      retryCount: state.retryCount,
      agentRunIdPresent: false,
      failureDiagnostics: missingCallbackDiagnostics("agent_run_id_missing"),
      waitReason: "result_watchdog"
    }, state.pendingTriggerScope);
    markFailure(state, "ambiguous", now);
    resetPendingDispatch(state);
    return promoteQueuedDispatchSafely(state, now, config);
  }
  if (state.pendingTriggerScope?.mode !== "new-email-tickets" || state.pendingNotificationWindowStartedAt === null) {
    return false;
  }
  recordDispatchHistory(state, now, {
    event: "orphan_recovered",
    failureKind: "ambiguous",
    attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
    retryCount: state.retryCount,
    agentRunIdPresent: false,
    failureDiagnostics: missingCallbackDiagnostics("agent_run_id_missing"),
    waitReason: "result_watchdog"
  }, state.pendingTriggerScope);
  const scope = state.pendingTriggerScope;
  if (scope?.mode === "new-email-tickets" && separationEnabled(config)) {
    keepUnknownAcceptedLease(state, config, now);
    return false;
  }
  queueCurrentEmailWindow(state, now);
  markFailure(state, "ambiguous", now);
  resetPendingDispatch(state);
  return promoteQueuedDispatchSafely(state, now, config);
}
__name(recoverOrphanedAwaitingResult, "recoverOrphanedAwaitingResult");
function recoverStaleRetryState(state, config, now) {
  if (!state.pending || state.executionPhase !== "retry_wait" || state.retryCount <= config.resultMaxRetries) {
    return null;
  }
  const previousRetryCount = state.retryCount;
  recordDispatchHistory(state, now, {
    event: "orphan_recovered",
    failureKind: "ambiguous",
    attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
    retryCount: previousRetryCount,
    waitReason: "bounded_recovery"
  }, state.pendingTriggerScope);
  const scope = state.pendingTriggerScope;
  if (scope?.mode === "new-email-tickets" && separationEnabled(config)) {
    recordReconciliationNeedsAttention(state, scope, now, previousRetryCount);
    refreshQueuedAttentionBlock(state, config);
    return previousRetryCount;
  }
  if (state.pendingNotificationWindowStartedAt !== null) {
    queueCurrentEmailWindow(state, now);
  }
  markFailure(state, "ambiguous", now);
  resetPendingDispatch(state);
  return previousRetryCount;
}
__name(recoverStaleRetryState, "recoverStaleRetryState");
var TERMINAL_OPERATION_STATES = /* @__PURE__ */ new Set([
  "CompletedWithFailures",
  "Failed",
  "Cancelled"
]);
var PENDING_OPERATION_STATES = /* @__PURE__ */ new Set([
  "Running",
  "ContinuationRequired",
  "Rescheduled"
]);
function operationContinuationDisposition(report) {
  const metadata = report.metadata;
  const hasCorrelation = metadata?.operationId !== void 0 || metadata?.resultReference !== void 0;
  const operation = metadata?.operationStatus;
  if (!hasCorrelation && operation === void 0 && metadata?.failureStage !== "operation_continuation") return "not_applicable";
  if (!hasCorrelation || operation === void 0) return "human_reconciliation";
  const unsafeAmbiguity = operation.humanReconciliationRequired === true || (operation.ambiguousWriteCount ?? 0) > 0;
  if (unsafeAmbiguity) return "human_reconciliation";
  const terminal = TERMINAL_OPERATION_STATES.has(operation.state);
  const pending = PENDING_OPERATION_STATES.has(operation.state);
  // Terminal ledger operations cannot accept a repaired plan under the same ID.
  // replaySafe describes write ambiguity; it never authorizes another Agent run.
  if (terminal) return "terminal_failure";
  if (report.status === "complete") {
    if (terminal || operation.continuationRequired === false && operation.pendingCount !== void 0 && operation.pendingCount > 0) {
      return operation.replaySafe === true ? "replayable_failure" : "human_reconciliation";
    }
    if (pending || operation.continuationRequired === true) return "handoff";
    if (operation.state === "Completed" && (operation.failedCount ?? 0) === 0 && (operation.partialWriteCount ?? 0) === 0 && (operation.waitingForRateLimitCount ?? 0) === 0) {
      return "final_success";
    }
    return operation.replaySafe === true ? "replayable_failure" : "human_reconciliation";
  }
  if (report.status !== "terminal_failure") return "human_reconciliation";
  return "human_reconciliation";
}
__name(operationContinuationDisposition, "operationContinuationDisposition");
// Read only the MCP ledger associated by the MCP's own write-lease check. No
// Agent-supplied operation ID or owner identity can select another ledger.
async function readCorrelatedOperation(lease, config) {
  const reference = lease?.operationReference;
  if (!correlatedReference(lease,reference) || !config.operationLedger) return null;
  try {
    const stub = config.operationLedger.get(config.operationLedger.idFromName("owner:" + reference.ownerHash));
    const response = await stub.fetch(new Request("https://operation.local/operations/" + reference.operationId, {signal: AbortSignal.timeout(5000)}));
    if (!response.ok) return null;
    const record = await response.json();
    if (record.operationId !== reference.operationId || record.ownerHash !== reference.ownerHash ||
        record.toolName !== "superops_tickets_apply_triage_plan" || !Array.isArray(record.expectedItems) ||
        record.expectedItems.length > 50 || !record.expectedItems.every(id => typeof id === "string" && /^\d{1,24}$/.test(id)) ||
        !isRecord(record.itemStates) || reference.ticketNumbers &&
          JSON.stringify([...record.expectedItems].sort())!==JSON.stringify([...reference.ticketNumbers].sort())) return null;
    return record;
  } catch { return null; }
}
async function readBatchOperations(lease, config) {
  const refs = operationReferences(lease);
  if (!refs.length) return [];
  const records = await Promise.all(refs.map(reference=>readCorrelatedOperation({...lease,operationReference:reference},config)));
  return records.some(record=>!record) ? null : records;
}
function verifiedOperationItem(item) {
  return item && !item.ambiguousWrite && !item.partialWrite && !item.humanReconciliationRequired &&
    (item.verificationState==="Verified" && item.stage.startsWith("Completed") ||
      ["Skipped","Stale","StaleAfterRateLimitWait"].includes(item.stage) && !item.writeAttempted && !item.writeMayHaveSucceeded);
}
async function correlatedSubsetOperationReport(state, config, suppliedReport) {
  const lease = state.runWriteLeases.find(item=>item.triggerId===state.pendingTriggerId && item.attempt===state.dispatchAttempt);
  if (lease?.subsetProtocol!==SUBSET_OPERATION_PROTOCOL || lease.intentUnsettled || lease.rejectedCallbackUnsafe ||
      !lease.queryCompleted || !Array.isArray(lease.queryTicketNumbers) ||
      suppliedReport && observedTriageDenial(suppliedReport)) return null;
  const records = await readBatchOperations(lease,config);
  if (!records?.length || records.some(record=>record.state!=="Completed" || record.expectedItems.some(id=>
    !lease.queryTicketNumbers.includes(id) || !verifiedOperationItem(record.itemStates[id])))) return null;
  const settled = records.flatMap(record=>record.expectedItems);
  if (new Set(settled).size!==settled.length) return null;
  const priorSkips = (suppliedReport?.metadata?.ticketOutcomes ?? []).filter(item=>
    !settled.includes(item.ticketNumber) && lease.queryTicketNumbers.includes(item.ticketNumber) && isAlreadyHandledOutcome(item));
  if (priorSkips.length && new Set(priorSkips.map(item=>item.ticketNumber)).size===priorSkips.length &&
      isProvenAlreadyHandledCompletion({status:"complete",metadata:{...suppliedReport.metadata,operationStatus:undefined,
        failureStage:"evidence_recovery",ticketOutcomes:priorSkips,ticketsConsidered:priorSkips.length,
        ticketsCompleted:priorSkips.length,ticketsDeferred:0}})) settled.push(...priorSkips.map(item=>item.ticketNumber));
  const ticketOutcomes = lease.queryTicketNumbers.map(ticketNumber=>{
    const item=records.find(record=>record.expectedItems.includes(ticketNumber))?.itemStates[ticketNumber];
    const protectedSkip=item && ["Skipped","Stale","StaleAfterRateLimitWait"].includes(item.stage);
    return {ticketNumber,outcome:protectedSkip?"skipped":settled.includes(ticketNumber)?"completed":"deferred",
      stage:settled.includes(ticketNumber)?"operation_continuation":"evidence_recovery",
      reasonCode:protectedSkip?"stale":settled.includes(ticketNumber)?"unknown":"unavailable"};
  });
  const complete=settled.length===lease.queryTicketNumbers.length;
  return {triggerId:lease.triggerId,attempt:lease.attempt,status:complete?"complete":"retryable_read_pending",metadata:{
    failureStage:complete?"triage_apply":"evidence_recovery",ticketsConsidered:ticketOutcomes.length,
    ticketsCompleted:settled.length,ticketsDeferred:ticketOutcomes.length-settled.length,ticketOutcomes,
    ...(!complete?{failureDiagnostics:[{stage:"evidence_recovery",errorCode:"partial_batch_unfinished"}]}:{})}};
}
// Gate a new Agent on the ORIGINAL read's status. The MCP ledger chooses the
// persisted receipt and makes one GET; no GraphQL is submitted by this wake.
async function waitForPendingRead(engine, state, now) {
  const lease = [...state.runWriteLeases].reverse().find(item => item.triggerId === state.pendingTriggerId);
  const read = lease?.pendingRead;
  if (!read?.journal || lease.queryCompleted || lease.operationReference || lease.applyIntentObserved ||
      lease.writeCheckObserved || lease.rejectedCallbackUnsafe || lease.authorizedItems.length ||
      state.pendingTicketOutcomes?.length || JSON.stringify(lease.scope) !== JSON.stringify(state.pendingTriggerScope)) return null;
  const deadline = Date.parse(read.deadlineAt);
  const terminal = code => engine.stopAutomaticRetry(state, {triggerId: state.pendingTriggerId, attempt: state.dispatchAttempt,
    status: "terminal_failure", metadata: {failureStage: "bounded_query",
      failureDiagnostics: [{stage: "bounded_query", errorCode: code, itemKey: read.requestId}]}}, now);
  if (!Number.isFinite(deadline) || deadline <= now) return terminal("dispatcher_read_recovery_expired");
  let result;
  if (Date.parse(read.nextEligibleAt) <= now) {
    try {
      const {ownerHash, requestId, deadlineAt, journal} = read;
      const name = `dispatcher-reads:${ownerHash}:${journal.workflowHash}:${journal.payloadHash.slice(0, 2)}`;
      const stub = engine.deps.config.operationLedger?.get(engine.deps.config.operationLedger.idFromName(name));
      const response = await stub?.fetch(new Request("https://ledger.internal/dispatcher-reads/status", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ownerHash, requestId, deadlineAt, ...journal}), signal: AbortSignal.timeout(7000),
      }));
      if (response?.ok) result = await response.json();
    } catch { }
  }
  if (result?.requestId !== read.requestId || result?.deadlineAt !== read.deadlineAt) result = undefined;
  if (result?.state === "succeeded") {
    recordDispatchHistory(state, now, {event: "read_receipt_ready", attempt: state.dispatchAttempt, retryCount: state.retryCount,
      failureDiagnostics: [{stage: "bounded_query", errorCode: "original_read_ready", itemKey: read.requestId}]}, state.pendingTriggerScope);
    return null; // Normal guarded Agent still reads/validates the original result.
  }
  if (["failed", "cancelled", "uncertain", "expired"].includes(result?.state)) return terminal("dispatcher_read_terminal");
  const nextAt = Math.min(deadline, Math.max(now + engine.deps.config.resultWatchdogMs,
    Date.parse(read.nextEligibleAt) || 0, safeHistoryTimestamp(result?.nextEligibleAt) ? Date.parse(result.nextEligibleAt) : 0));
  read.nextEligibleAt = new Date(nextAt).toISOString();
  state.dueAt = nextAt;
  recordDispatchHistory(state, now, {event: "read_receipt_wait", attempt: state.dispatchAttempt, retryCount: state.retryCount,
    nextAt: new Date(nextAt).toISOString(), waitMs: nextAt - now, waitReason: "bounded_recovery",
    failureDiagnostics: [{stage: "bounded_query", errorCode: result ? "original_read_pending" : "original_read_status_unavailable", itemKey: read.requestId}]}, state.pendingTriggerScope);
  await engine.deps.store.save(state);
  await engine.deps.store.setAlarm(nextAt);
  return {status: "retry_scheduled", triggerId: state.pendingTriggerId, nextAt};
}
// A typed MCP validation failure is independent of the Agent's callback grammar.
// This reports an observed failure only. It never schedules a retry or authorizes
// a write, and any intent/operation/write uncertainty excludes this projection.
function correlatedPreparationFailureReport(state) {
  const lease = state.runWriteLeases.find(item => item.triggerId === state.pendingTriggerId && item.attempt === state.dispatchAttempt);
  const observation = lease?.preparationObservation;
  const candidates = lease?.queryTicketNumbers;
  if (!lease || lease.startGuardProtocol !== RUN_START_PROTOCOL || !Number.isFinite(lease.mcpWorkStartedAt) ||
      lease.queryCompleted !== true || !Array.isArray(candidates) || !candidates.length || candidates.length > 50 ||
      candidates.some(id => typeof id !== "string" || !/^\d{1,24}$/.test(id)) || new Set(candidates).size !== candidates.length ||
      observation?.state !== "validation_failed" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(observation.invocationId ?? "") ||
      !Array.isArray(observation.ticketNumbers) || !observation.ticketNumbers.length || observation.ticketNumbers.length>50 ||
      new Set(observation.ticketNumbers).size!==observation.ticketNumbers.length ||
      observation.ticketNumbers.some(id => !candidates.includes(id)) ||
      lease.pendingRead || lease.operationReference || lease.applyIntentObserved || lease.writeCheckObserved ||
      lease.rejectedCallbackUnsafe || lease.authorizedItems.length || state.pendingTicketOutcomes?.length) return null;
  return {triggerId: state.pendingTriggerId, attempt: state.dispatchAttempt, status: "terminal_failure", metadata: {
    failureStage: "triage_apply", ticketsConsidered: candidates.length, ticketsCompleted: 0, ticketsDeferred: candidates.length,
    ticketOutcomes: candidates.map(ticketNumber => ({ticketNumber, outcome: "not_attempted", stage: "triage_apply",
      reasonCode: observation.ticketNumbers.includes(ticketNumber) ? "validation" : "unknown"})),
    failureDiagnostics: [{stage: "triage_apply", errorType: "validation", errorCode: "plan_validation_failed"}],
  }};
}
async function correlatedOperationReport(state, config, suppliedReport) {
  const subset = await correlatedSubsetOperationReport(state,config,suppliedReport);
  const lease = state.runWriteLeases.find(item => item.triggerId === state.pendingTriggerId && item.attempt === state.dispatchAttempt);
  if (subset || lease?.subsetProtocol===SUBSET_OPERATION_PROTOCOL &&
      (operationReferences(lease).length>1 || lease.intentUnsettled || lease.rejectedCallbackUnsafe ||
        suppliedReport && observedTriageDenial(suppliedReport))) return subset;
  const reference = lease?.operationReference;
  const record = await readCorrelatedOperation(lease, config);
  if (!record) return null;
  try {
    const terminalStages = new Set(["Completed", "CompletedAfterRetry", "CompletedAfterAmbiguousWriteVerification", "Skipped", "Stale", "StaleAfterRateLimitWait", "FailedBeforeWrite", "FailedAfterPartialWrite", "AmbiguousWriteUnresolved", "RateLimitExceeded"]);
    const items = record.expectedItems.map(id => record.itemStates[id]);
    if (items.some(item => !isRecord(item))) return null;
    const pendingCount = items.filter(item => !terminalStages.has(item.stage)).length;
    const ambiguousWriteCount = items.filter(item => item.ambiguousWrite === true || /Ambiguous/.test(item.stage) && !item.stage.startsWith("CompletedAfter")).length;
    const partialWriteCount = items.filter(item => item.partialWrite === true).length;
    const humanReconciliationRequired = items.some(item => item.humanReconciliationRequired === true);
    const successful = item => item.verificationState === "Verified" && item.stage.startsWith("Completed") ||
      ["Skipped", "Stale", "StaleAfterRateLimitWait"].includes(item.stage) && !item.writeAttempted && !item.writeMayHaveSucceeded && !item.partialWrite;
    const failedCount = items.filter(item => terminalStages.has(item.stage) && !successful(item)).length;
    const complete = record.state === "Completed" && pendingCount === 0 && failedCount === 0 && partialWriteCount === 0 && ambiguousWriteCount === 0 && !humanReconciliationRequired;
    const handoff = PENDING_OPERATION_STATES.has(record.state) && pendingCount > 0 && record.schedulingSucceeded === true && !ambiguousWriteCount && !humanReconciliationRequired;
    const terminal = TERMINAL_OPERATION_STATES.has(record.state) || humanReconciliationRequired || ambiguousWriteCount > 0 ||
      PENDING_OPERATION_STATES.has(record.state) && pendingCount > 0 && record.schedulingSucceeded !== true;
    if (!complete && !handoff && !terminal) return null;
    const candidates = lease.queryTicketNumbers;
    if (!Array.isArray(candidates) || record.expectedItems.some(id => !candidates.includes(id))) return null;
    const previous = suppliedReport?.metadata?.ticketOutcomes ?? [];
    // An operation may be a prepared eligible subset. Missing candidates need
    // their own proven skip; never silently turn deferred/unseen work into success.
    if (candidates.some(id => !record.expectedItems.includes(id) && !previous.some(item => item.ticketNumber === id && item.outcome === "skipped" && ["already_handled", "stale"].includes(item.reasonCode)))) return null;
    const ticketOutcomes = candidates.map(ticketNumber => {
      const item = record.itemStates[ticketNumber];
      if (!item) return previous.find(entry => entry.ticketNumber === ticketNumber);
      const protectedSkip = ["Skipped", "Stale", "StaleAfterRateLimitWait"].includes(item.stage) && successful(item);
      return {ticketNumber, outcome: protectedSkip ? "skipped" : successful(item) ? "completed" : terminalStages.has(item.stage) ? "failed" : "deferred",
        stage: "operation_continuation", reasonCode: protectedSkip ? "stale" : "unknown"};
    });
    const ticketsCompleted = ticketOutcomes.filter(item => ["completed", "skipped"].includes(item.outcome)).length;
    return {triggerId: state.pendingTriggerId, attempt: state.dispatchAttempt, status: complete || handoff ? "complete" : "terminal_failure", metadata: {
      ...(suppliedReport?.metadata?.mcpExecution ? {mcpExecution: suppliedReport.metadata.mcpExecution} : {}),
      operationId: reference.operationId, resultReference: reference.operationId,
      failureStage: "operation_continuation", ticketsConsidered: candidates.length, ticketsCompleted,
      ticketsDeferred: candidates.length - ticketsCompleted, ticketOutcomes,
      operationStatus: {state: record.state, continuationRequired: handoff, pendingCount, failedCount, partialWriteCount,
        ambiguousWriteCount, humanReconciliationRequired, continuationCount: record.continuationCount, ticketNumbers: record.expectedItems},
    }};
  } catch { return null; }
}
// A provider's terminal status cannot prove a write outcome. This fallback is
// eligible only while the MCP's exact first read is still durably pending and
// no successful query, apply intent, write check or unsafe callback was seen.
function schedulePendingFirstReadRecovery(state, config, now, diagnostics) {
  const lease = state.runWriteLeases.find(item => item.triggerId === state.pendingTriggerId && item.attempt === state.dispatchAttempt);
  const read = lease?.pendingRead;
  if (!config.enabled || !config.resultCallbackEnabled || config.scopeMode !== "new-email-tickets" ||
      diagnostics.status !== "completed" || diagnostics.errorType || diagnostics.errorCode ||
      !state.pending || state.executionPhase !== "awaiting_result" || !lease || lease.revokedAt !== null ||
      lease.queryCompleted || lease.operationReference || lease.applyIntentObserved || lease.writeCheckObserved ||
      lease.rejectedCallbackUnsafe || lease.authorizedItems.length || state.pendingTicketOutcomes?.length ||
      !read || !/^[A-Za-z0-9_-]{1,160}$/.test(read.requestId ?? "") ||
      !/^[a-f0-9]{8}(?:[a-f0-9]{56})?$/.test(read.ownerHash ?? "") ||
      lease.scope?.mode !== "new-email-tickets" ||
      JSON.stringify(lease.scope) !== JSON.stringify(state.pendingTriggerScope) ||
      state.retryCount >= config.resultMaxRetries) return null;
  const deadline = Date.parse(read.deadlineAt), eligible = Date.parse(read.nextEligibleAt);
  const nextAt = Math.max(now + config.resultWatchdogMs, eligible);
  if (!Number.isFinite(deadline) || !Number.isFinite(eligible) || deadline <= nextAt ||
      deadline > lease.issuedAt + config.acceptedRunMaxAgeMs + 900_000) return null;
  // Persist revocation and the next exact-window wake together; late tools from
  // the old attempt can only inspect receipts, never start a new mutation.
  lease.revokedAt = now;
  state.retryCount += 1;
  state.executionPhase = "retry_wait";
  state.resultDeadlineAt = null;
  state.dueAt = nextAt;
  markFailure(state, "transient", now, nextAt);
  const details = {attempt: state.dispatchAttempt, retryCount: state.retryCount,
    resultStatus: "retryable_read_pending", failureStage: "bounded_query",
    agentRunStatus: "completed", agentRunIdPresent: true, nextAt: new Date(nextAt).toISOString(),
    waitMs: nextAt - now, waitReason: "bounded_recovery",
    failureDiagnostics: [{stage: "bounded_query", errorType: "DispatcherReadPending",
      errorCode: "missing_callback_pending_first_read", itemKey: read.requestId}]};
  state.lastResultReport = {triggerId: state.pendingTriggerId,attempt: state.dispatchAttempt,
    status: "retryable_read_pending",recordedAt: new Date(now).toISOString(),
    metadata: {failureStage: "bounded_query",ticketsConsidered: 0,ticketsCompleted: 0,ticketsDeferred: 0,
      failureDiagnostics: details.failureDiagnostics}};
  recordDispatchHistory(state, now, {event: "read_pending_recovered", ...details}, state.pendingTriggerScope);
  recordDispatchHistory(state, now, {event: "retry_scheduled", ...details}, state.pendingTriggerScope);
  return {status: "retry_scheduled", nextAt, triggerId: state.pendingTriggerId};
}
function startupLeaseUntouched(lease) {
  return Boolean(lease && lease.mcpWorkStartedAt === undefined && !lease.queryCompleted && lease.queryTicketNumbers === undefined &&
    !lease.pendingRead && !lease.applyIntentObserved && !lease.writeCheckObserved && !lease.operationReference &&
    !lease.rejectedCallbackUnsafe && !lease.failedRead && !lease.readRenewals?.length && lease.authorizedItems.length === 0);
}
async function scheduleTerminalReadRecovery(engine, state, report, now) {
  const config = engine.deps.config;
  const lease = state.runWriteLeases.find(item => item.triggerId === report.triggerId && item.attempt === report.attempt);
  if (report.status !== "terminal_failure") return null;
  if (!lease?.failedRead) {
    // A guarded read cannot be renewed without an independently recorded
    // receipt. Stop instead of spending generic Agent retries on the same
    // terminal failure when an observation was lost or unsupported.
    if (lease?.startGuardProtocol === RUN_START_PROTOCOL && Number.isFinite(lease.mcpWorkStartedAt) && !lease.pendingRead &&
        ["bounded_query","evidence_recovery","triage_apply"].includes(report.metadata?.failureStage) &&
        noPossibleAutomaticWrite(state,report.triggerId) && !report.metadata?.operationId && !report.metadata?.operationStatus) {
      return await engine.stopAutomaticRetry(state,{...report,metadata:{...report.metadata,
        failureDiagnostics:[...report.metadata?.failureDiagnostics ?? [],{stage:report.metadata?.failureStage ?? "bounded_query",
          errorCode:"failed_read_observation_unavailable"}].slice(-32)}},now);
    }
    return null;
  }
  const count = lease.readFailureRetryCount ?? 0;
  const deadline = lease.readFailureDeadlineAt ?? Math.min(lease.issuedAt + 600_000, Date.parse(lease.failedRead.deadlineAt));
  const nextAt = Math.max(now + 30_000 * 2 ** count, state.cooldownUntil);
  const stop = () => engine.stopAutomaticRetry(state, {...report,metadata:{...report.metadata,
    failureDiagnostics:[...report.metadata?.failureDiagnostics ?? [],{stage:report.metadata?.failureStage ?? "bounded_query",
      errorCode:"terminal_read_recovery_blocked",itemKey:lease.failedRead.requestId}].slice(-32)}},now);
  if (!config.startupRecoveryEnabled || config.scopeMode !== "new-email-tickets" || lease.revokedAt !== null || lease.expiresAt <= now ||
      lease.startGuardProtocol !== RUN_START_PROTOCOL || !Number.isFinite(lease.mcpWorkStartedAt) ||
      JSON.stringify(lease.scope) !== JSON.stringify(state.pendingTriggerScope) || !renewableReadFailure(lease.failedRead) ||
      !noPossibleAutomaticWrite(state,report.triggerId) || observedTriageDenial(report) ||
      report.metadata?.operationId || report.metadata?.operationStatus || !Number.isInteger(count) || count < 0 || count >= 2 ||
      state.retryCount >= config.resultMaxRetries || !Number.isFinite(deadline) || nextAt >= deadline) return await stop();
  let capability;
  try { const response = await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
    if (response?.ok) capability = await response.json(); } catch { }
  if (capability?.enforced !== true || capability.startGuardEnforced !== true || capability.startProtocol !== RUN_START_PROTOCOL ||
      capability.terminalReadRenewalProtocol !== TERMINAL_READ_RENEWAL_PROTOCOL) return await stop();
  const read = lease.failedRead;
  const grant = {protocol:TERMINAL_READ_RENEWAL_PROTOCOL,requestId:read.requestId,ownerHash:read.ownerHash,
    workflowHash:read.workflowHash,payloadHash:read.payloadHash,deadlineAt:new Date(deadline).toISOString()};
  lease.readRenewals = [...(lease.readRenewals ?? []).filter(value => value.workflowHash !== read.workflowHash || value.payloadHash !== read.payloadHash),grant].slice(-2);
  lease.readFailureRetryCount = count + 1;
  lease.readFailureDeadlineAt = deadline;
  lease.revokedAt = now;
  state.retryCount += 1;
  state.executionPhase = "retry_wait";
  state.resultDeadlineAt = null;
  state.dueAt = nextAt;
  markFailure(state,"transient",now,nextAt);
  recordDispatchHistory(state,now,{event:"retry_scheduled",...resultHistoryDetails(report),failureKind:"transient",
    nextAt:new Date(nextAt).toISOString(),waitMs:nextAt-now,waitReason:"bounded_recovery",
    failureDiagnostics:[{stage:report.metadata?.failureStage ?? "bounded_query",errorCode:"known_failed_read_renewal",
      itemKey:read.requestId,httpStatus:read.httpStatus}]},state.pendingTriggerScope);
  await engine.deps.store.save(state);
  await engine.deps.store.setAlarm(nextAt);
  return {status:"retry_scheduled",triggerId:report.triggerId,nextAt};
}
function completedQueryCallbackConflict(state, report, now) {
  const lease = state.runWriteLeases.find(item => item.triggerId === report.triggerId && item.attempt === report.attempt);
  if (!["retryable_read_pending", "retryable_rate_limit"].includes(report.status) ||
      report.metadata?.failureStage !== "bounded_query" ||
      (report.metadata.ticketsConsidered ?? 0) !== 0 || (report.metadata.ticketsCompleted ?? 0) !== 0 ||
      (report.metadata.ticketsDeferred ?? 0) !== 0 || report.metadata.operationId || report.metadata.operationStatus ||
      lease?.queryCompleted !== true || lease.pendingRead || lease.revokedAt !== null || lease.expiresAt <= now ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(lease.queryInvocationId ?? "") ||
      !Array.isArray(lease.queryTicketNumbers)) return null;
  return {status: "query_already_completed", triggerId: report.triggerId,
    queryInvocationId: lease.queryInvocationId, ticketNumbers: lease.queryTicketNumbers,
    instruction: "The latest server-observed bounded query completed successfully. Continue this attempt using that frozen query result and the normal evidence, preparation and apply safeguards. Do not repeat the query or report its older pending diagnostics. Report any actual later-stage failure, or the verified final outcome."};
}
async function scheduleStartupRecovery(engine, state, now, diagnostics) {
  const config = engine.deps.config;
  const lease = state.runWriteLeases.find(item => item.triggerId === state.pendingTriggerId && item.attempt === state.dispatchAttempt);
  if (!config.startupRecoveryEnabled || !config.enabled || !config.resultCallbackEnabled ||
      config.scopeMode !== "new-email-tickets" || diagnostics.status !== "failed" || diagnostics.httpStatus !== 200 ||
      diagnostics.errorCode !== "dispatch_failed" || state.executionPhase !== "awaiting_result" ||
      !state.pending || !startupLeaseUntouched(lease) || lease.revokedAt !== null ||
      lease.startGuardProtocol !== RUN_START_PROTOCOL || lease.scope?.mode !== "new-email-tickets" ||
      JSON.stringify(lease.scope) !== JSON.stringify(state.pendingTriggerScope) || state.pendingTicketOutcomes?.length ||
      state.lastResultReport?.triggerId === state.pendingTriggerId && state.lastResultReport.attempt === state.dispatchAttempt ||
      state.dispatchHistory.some(event => event.batchSequence === batchSequenceFromTriggerId(state.pendingTriggerId) &&
        event.attempt === state.dispatchAttempt && ["in_progress", "suspended"].includes(event.agentRunStatus))) return null;
  const count = lease.startupRetryCount ?? 0, deadline = lease.startupDeadlineAt;
  const nextAt = Math.max(now + 30_000 * 2 ** count, state.cooldownUntil);
  if (!Number.isInteger(count) || count < 0 || count >= 2 || state.retryCount >= config.resultMaxRetries ||
      !Number.isFinite(deadline) || deadline > lease.issuedAt + 600_000 || nextAt >= deadline) return null;
  let capability;
  try { const response = await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
    if (response?.ok) capability = await response.json(); } catch { }
  if (capability?.protocol !== RUN_LEASE_PROTOCOL || capability.enforced !== true ||
      capability.startProtocol !== RUN_START_PROTOCOL || capability.startGuardEnforced !== true) return null;
  lease.revokedAt = now;
  lease.startupRetryCount = count + 1;
  state.retryCount += 1;
  state.executionPhase = "retry_wait";
  state.resultDeadlineAt = null;
  state.dueAt = nextAt;
  markFailure(state,"transient",now,nextAt);
  state.lastResultReport = {triggerId:state.pendingTriggerId,attempt:state.dispatchAttempt,status:"terminal_failure",
    recordedAt:new Date(now).toISOString(),metadata:{failureStage:"agent_callback",ticketsConsidered:0,ticketsCompleted:0,ticketsDeferred:0,
      failureDiagnostics:[{stage:"agent_callback",errorCode:"provider_dispatch_failed_before_work"}]}};
  recordDispatchHistory(state,now,{event:"startup_retry_scheduled",attempt:state.dispatchAttempt,retryCount:state.retryCount,
    agentRunStatus:"failed",agentRunIdPresent:true,errorCode:"dispatch_failed",nextAt:new Date(nextAt).toISOString(),
    waitMs:nextAt-now,waitReason:"bounded_recovery",
    failureDiagnostics:[{stage:"agent_callback",errorCode:"provider_dispatch_failed_before_work"}]},state.pendingTriggerScope);
  return {status:"retry_scheduled",nextAt,triggerId:state.pendingTriggerId};
}
function prewriteReassessmentProof(state, config, now, diagnostics) {
  const lease = state.runWriteLeases.find(item=>item.triggerId===state.pendingTriggerId && item.attempt===state.dispatchAttempt);
  const observation = lease?.preparationObservation, candidates = lease?.queryTicketNumbers;
  const leases = state.runWriteLeases.filter(item=>item.triggerId===state.pendingTriggerId);
  if (!config.enabled || !config.resultCallbackEnabled || !config.prewriteReassessmentEnabled ||
      config.scopeMode!=="new-email-tickets" || !state.pending || state.executionPhase!=="awaiting_result" ||
      state.pendingTriggerScope?.mode!=="new-email-tickets" || diagnostics.status!=="failed" ||
      diagnostics.httpStatus!==200 || diagnostics.errorCode!=="run_failed" || !lease ||
      diagnostics.runId!==lease.runId || diagnostics.runId!==state.lastAcceptedTrigger?.runId ||
      !/^apirun_[A-Za-z0-9_-]{1,128}$/.test(lease.runId ?? "") || lease.revokedAt!==null || now>=lease.expiresAt ||
      lease.startGuardProtocol!==RUN_START_PROTOCOL || !Number.isFinite(lease.mcpWorkStartedAt) ||
      JSON.stringify(lease.scope)!==JSON.stringify(state.pendingTriggerScope) ||
      lease.queryCompleted!==true || !Array.isArray(candidates) || candidates.length<1 || candidates.length>50 ||
      candidates.some(id=>typeof id!=="string" || !/^\d{1,24}$/.test(id)) || new Set(candidates).size!==candidates.length ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(lease.queryInvocationId ?? "") ||
      observation?.state!=="ready" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(observation.invocationId ?? "") ||
      !Array.isArray(observation.ticketNumbers) || JSON.stringify([...observation.ticketNumbers].sort())!==JSON.stringify([...candidates].sort()) ||
      state.pendingTicketOutcomes?.length || state.lastResultReport?.triggerId===state.pendingTriggerId && state.lastResultReport.attempt===state.dispatchAttempt ||
      leases.some(item=>item.assessmentTrackingProtocol!==PREWRITE_REASSESSMENT_PROTOCOL || item.assessmentOnly!==true ||
        item.applyIntentObserved || item.intentUnsettled || item.writeCheckObserved || operationReferences(item).length ||
        item.rejectedCallbackUnsafe || item.authorizedItems.length || item.pendingRead) ||
      observedTriageDenial({metadata:{failureDiagnostics:[diagnostics]}}) ||
      state.dispatchHistory.some(event=>event.batchSequence===batchSequenceFromTriggerId(state.pendingTriggerId) && observedTriageDenial({metadata:event}))) return null;
  const count = lease.prewriteReassessmentCount ?? 0;
  const deadline = lease.prewriteReassessmentDeadlineAt ?? lease.issuedAt + 600000;
  const nextAt = Math.max(now + 30000 * 2 ** count,state.cooldownUntil);
  if (!Number.isInteger(count) || count<0 || count>=2 || state.retryCount>=config.resultMaxRetries ||
      !Number.isFinite(deadline) || deadline>lease.issuedAt+600000 || nextAt>=deadline) return null;
  return {lease,count,deadline,nextAt};
}
async function schedulePrewriteReassessment(engine, state, now, diagnostics) {
  if (!prewriteReassessmentProof(state,engine.deps.config,now,diagnostics)) return null;
  let capability;
  try { const response=await engine.deps.config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
    if (response?.ok) capability=await response.json(); } catch { }
  if (capability?.enforced!==true || capability.protocol!==RUN_LEASE_PROTOCOL || capability.startGuardEnforced!==true ||
      capability.startProtocol!==RUN_START_PROTOCOL || capability.reassessmentProtocol!==PREWRITE_REASSESSMENT_PROTOCOL) return null;
  const current=normalizeState(await engine.deps.store.load());
  if (current.pendingTriggerId!==state.pendingTriggerId || current.dispatchAttempt!==state.dispatchAttempt) return {status:"awaiting_result",stateChanged:true};
  Object.assign(state,current);
  const proof=prewriteReassessmentProof(current,engine.deps.config,now,diagnostics);
  if (!proof) return null;
  const {lease,count,deadline,nextAt}=proof;
  lease.revokedAt=now;
  lease.prewriteReassessmentCount=count+1;
  lease.prewriteReassessmentDeadlineAt=deadline;
  state.retryCount+=1;
  state.executionPhase="retry_wait";
  state.resultDeadlineAt=null;
  state.dueAt=nextAt;
  markFailure(state,"transient",now,nextAt);
  recordDispatchHistory(state,now,{event:"prewrite_reassessment_scheduled",attempt:state.dispatchAttempt,retryCount:state.retryCount,
    agentRunStatus:"failed",errorCode:"provider_failed_before_write",nextAt:new Date(nextAt).toISOString(),
    waitMs:nextAt-now,waitReason:"bounded_recovery",
    failureDiagnostics:[{stage:"agent_callback",errorCode:"fresh_prewrite_reassessment"}]},state.pendingTriggerScope);
  return {status:"retry_scheduled",nextAt,triggerId:state.pendingTriggerId};
}
function completionReportIsConsistent(report) {
  if (report.status !== "complete" || !report.metadata) return true;
  const metadata = report.metadata;
  const ticketOutcomes = metadata.ticketOutcomes;
  if (ticketOutcomes !== void 0 && ticketOutcomes.length > 0) {
    if (metadata.ticketsConsidered === void 0 || metadata.ticketsCompleted === void 0 || metadata.ticketsDeferred === void 0 || metadata.ticketsConsidered !== ticketOutcomes.length || metadata.ticketsCompleted + metadata.ticketsDeferred !== metadata.ticketsConsidered) return false;
    if (metadata.mcpExecution === void 0 && ticketOutcomes.some(isAlreadyHandledOutcome)) return false;
  }
  const continuationDisposition = operationContinuationDisposition(report);
  if (metadata.failureStage === "operation_continuation") {
    return continuationDisposition === "handoff" || continuationDisposition === "final_success";
  }
  if (isProvenAlreadyHandledCompletion(report)) return true;
  const successfulApply = metadata.failureStage === "triage_apply" && metadata.ticketsConsidered !== void 0 && metadata.ticketsConsidered > 0 && metadata.ticketsCompleted !== void 0 && metadata.ticketsDeferred !== void 0 && metadata.ticketsCompleted + metadata.ticketsDeferred === metadata.ticketsConsidered && metadata.ticketsDeferred === 0;
  if (successfulApply) return true;
  if (metadata.failureStage !== void 0) {
    return false;
  }
  if ((metadata.ticketsDeferred ?? 0) > 0) return false;
  if (metadata.ticketsConsidered !== void 0 && (metadata.ticketsCompleted ?? 0) < metadata.ticketsConsidered) {
    return false;
  }
  return true;
}
__name(completionReportIsConsistent, "completionReportIsConsistent");
function isEmptyTargetedQueryCompletion(report) {
  const ticketOutcomes = report.metadata?.ticketOutcomes;
  if (report.status !== "complete" || report.metadata?.failureStage !== "bounded_query" || report.metadata.ticketsConsidered !== 0 || report.metadata.ticketsCompleted !== 0 || (report.metadata.ticketsDeferred ?? 0) !== 0) return false;
  if (ticketOutcomes !== void 0 && ticketOutcomes.length > 0) return false;
  return true;
}
__name(isEmptyTargetedQueryCompletion, "isEmptyTargetedQueryCompletion");
function hasUnfinishedTargetedWork(report) {
  if (!report.metadata) return false;
  const continuationDisposition = operationContinuationDisposition(report);
  if (continuationDisposition === "human_reconciliation" || continuationDisposition === "terminal_failure" || continuationDisposition === "handoff") return false;
  if (continuationDisposition === "replayable_failure") {
    return report.status === "terminal_failure" && ((report.metadata.ticketsConsidered ?? 0) > 0 || (report.metadata.operationStatus?.failedCount ?? 0) > 0);
  }
  if (report.status !== "terminal_failure") return false;
  const metadata = report.metadata;
  if (metadata.failureStage !== "bounded_query" && metadata.failureStage !== "evidence_recovery" && metadata.failureStage !== "triage_apply" && metadata.failureStage !== "operation_continuation") return false;
  const considered = metadata.ticketsConsidered;
  const completed = metadata.ticketsCompleted;
  const deferred = metadata.ticketsDeferred;
  if (considered === void 0 || completed === void 0 || deferred === void 0) {
    return true;
  }
  if (considered <= 0) return false;
  if (completed === considered && deferred === 0) return false;
  return completed < considered || deferred > 0;
}
__name(hasUnfinishedTargetedWork, "hasUnfinishedTargetedWork");
function targetedReconciliationRetryAt(state, config, now) {
  const report = state.lastResultReport;
  if (config.scopeMode !== "new-email-tickets" || state.pendingTriggerScope?.mode !== "new-email-tickets" || state.executionPhase !== "retry_wait" || state.retryCount <= 0 || report?.status !== "terminal_failure" || report.metadata?.failureStage === void 0 || !["bounded_query", "evidence_recovery", "triage_apply", "operation_continuation"].includes(
    report.metadata.failureStage
  )) return void 0;
  return now + targetedReconciliationRetryDelayMs(state.retryCount);
}
__name(targetedReconciliationRetryAt, "targetedReconciliationRetryAt");
function previousRetryRunNeedsDrain(state) {
  const report = state.lastResultReport;
  const accepted = state.lastAcceptedTrigger;
  if (state.pendingDispatchWaitReason === "unavailable_retry" || state.executionPhase !== "retry_wait" || report === null || report.status === "complete" || accepted === null || typeof accepted.runId !== "string" || report.triggerId !== accepted.triggerId || report.attempt !== state.dispatchAttempt) return false;
  const batchSequence = batchSequenceFromTriggerId(accepted.triggerId) ?? (state.pending ? state.triggerSequence : null);
  const lastStatus = [...state.dispatchHistory].reverse().find((entry) =>
    entry.event === "agent_run_status_checked" && entry.attempt === state.dispatchAttempt && entry.batchSequence === batchSequence
  );
  if (lastStatus?.agentRunStatus === "completed" || lastStatus?.agentRunStatus === "failed") return false;
  return true;
}
__name(previousRetryRunNeedsDrain, "previousRetryRunNeedsDrain");
// Only the named, read-only MCP binding can supply an empty-list decision.
// The Worker never receives note text or makes a direct SuperOps request.
async function readQueueService(config, id) {
  const unavailable = {status: "unavailable"};
  try {
    const path = id === undefined ? "/queue" : "/marker/" + id;
    const response = await config.queueReader.fetch(new Request("https://triage.internal" + path,
      {signal: AbortSignal.timeout(7250), redirect: "manual"}));
    if (response.status === 429) {
      const delay = Number(response.headers.get("Retry-After"));
      return {status: "throttled", delay: Number.isFinite(delay) && delay > 0 ? Math.min(86400, delay) * 1000 : 60000};
    }
    if (response.status !== 200) return unavailable;
    const data = await response.json();
    if (data?.status !== "complete") return unavailable;
    if (id !== undefined) return ["present", "absent"].includes(data.marker) ?
      {status:"complete",marker:data.marker, noNotes:data.noNotes === true && data.marker === "absent"} : unavailable;
    if (!Array.isArray(data.rows) || data.rows.length > 100) return unavailable;
    const ids = new Set(), numbers = new Set(), rows = [];
    for (const row of data.rows) {
      if (!row || typeof row.id !== "string" || !/^[1-9]\d{0,23}$/.test(row.id) ||
          typeof row.number !== "string" || !/^[1-9]\d{0,23}$/.test(row.number) ||
          ids.has(row.id) || numbers.has(row.number) ||
          !Number.isSafeInteger(row.created) || row.created <= 0 || row.created > 8640000000000000 ||
          !(row.updated === null || Number.isSafeInteger(row.updated))) return unavailable;
      ids.add(row.id);
      numbers.add(row.number);
      rows.push({id:row.id, number:row.number, created:row.created, updated:row.updated, untouched:row.untouched === true});
    }
    return {status:"complete", rows};
  } catch {
    return unavailable;
  }
}
async function queueDecision(config, scope, delayed, state) {
  const list = await readQueueService(config);
  if (list.status !== "complete") return list;
  const from = Date.parse(scope.createdFrom), to = Date.parse(scope.createdTo);
  const matching = list.rows.filter(row => row.created >= from && row.created < to &&
    !priorOperationOwns(state,state.pendingTriggerId,row.number));
  if (!matching.length) return {status:"empty",rows:list.rows};
  // Only check a small repeat window for existing notes. Fresh candidates
  // should reach the normal Agent without an additional marker lookup.
  if (delayed && matching.length <= 2) {
    for (const row of matching) {
      const proof = await readQueueService(config, row.id);
      if (proof.status !== "complete") return proof;
      if (proof.marker !== "present") return {status:"match"};
    }
    return {status:"marked",rows:list.rows};
  }
  return {status:"match",matching};
}
// Split only before the very first lease, using a complete inventory. Keep
// the remainder as ONE durable, exact interval. Re-check it on promotion so
// new staff activity, late visibility and other queued mail cannot be lost.
function partitionFreshEmail(state,config,scope,matching,now) {
  const max = config.burstLimit;
  if (!Number.isSafeInteger(max) || max < 1 || !Array.isArray(matching) || matching.length <= max ||
      state.pendingTriggerScope !== scope || scope.mode !== "new-email-tickets" || scope.source !== "EMAIL" ||
      scope.targetTicketNumbers || scope.replayOfEventId !== undefined || scope.recoveryTicketId ||
      state.dispatchAttempt || state.retryCount || state.pendingTicketOutcomes?.length ||
      state.runWriteLeases.some(l => l.triggerId === state.pendingTriggerId) ||
      heldRetries(state).length >= MAX_RECONCILIATION_HOLDS || state.acceptedRunLeaseUnknown ||
      state.pendingDispatchWaitReason === "unavailable_retry" || !finiteScopeBounds(scope) ||
      scopeOverlapsAttention(state,config,scope) || heldScopes(state).some(other=>targetedScopesOverlap(scope,other))) return false;
  const from = Date.parse(scope.createdFrom), to = Date.parse(scope.createdTo);
  const times = matching.map(t=>t.created).sort((a,b)=>a-b);
  if (times.some(t=>!Number.isSafeInteger(t)||t<from||t>=to) || to>now) return false;
  // No two tickets created in the same millisecond may be separated. If the
  // first timestamp alone exceeds the limit, give that group its own turn.
  let count = max;
  while (count>0 && times[count]===times[count-1]) count--;
  if (!count) count=times.findIndex(t=>t!==times[0]);
  if (count<1) return false;
  const cut = times[count], boundary = new Date(cut).toISOString();
  const suffix = reconciliationHoldFromPending(state,now);
  if (!suffix) return false;
  const sequence = state.triggerSequence;
  Object.assign(suffix,{triggerId:nextPendingTriggerId(state),scope:{...scope,createdFrom:boundary},
    notificationWindowStartedAt:cut,notificationWindowEndedAt:to,notificationLookbackMs:0,
    queueCheckOnly:false,emptyTargetedRecoveryPending:true,burstRemainder:true,dueAt:now});
  if (!retainRetry(state,suffix)) {
    state.triggerSequence=sequence;
    return false;
  }
  // A slice is already final. Empty/stale rechecks must not widen across
  // the cut or turn a retained slice into a new lookback window.
  scope.createdTo=boundary;
  state.pendingNotificationWindowStartedAt=from;
  state.pendingNotificationWindowEndedAt=cut;
  state.pendingNotificationLookbackMs=0;
  state.queueCheckOnly=false;
  state.emptyTargetedRecoveryPending=true;
  recordDispatchHistory(state,now,{event:"queue_check_split",attempt:1,
    discoveredCount:matching.length,acceptedCount:count},scope);
  return true;
}
const CLIENT_PREPARATION_ISSUES = new Set(["expected_client_missing", "expected_client_mismatch",
  "assigned_client_incomplete", "client_data_unavailable"]);
function validValidationPartition(lease, observation) {
  const p = observation?.partition, numbers = lease.queryTicketNumbers;
  if (observation?.state!=="unavailable" || !isRecord(p) || !keysAreBounded(p,["protocol","eligible","blocked"]) ||
      p.protocol!==QUERY_PARTITION_PROTOCOL || !Array.isArray(p.eligible) || !p.eligible.length ||
      !Array.isArray(p.blocked) || !p.blocked.length || !Array.isArray(numbers) || numbers.length>50 ||
      p.eligible.length+p.blocked.length!==numbers.length || !Array.isArray(observation.ticketNumbers) ||
      observation.ticketNumbers.length!==numbers.length || new Set(observation.ticketNumbers).size!==numbers.length ||
      !observation.ticketNumbers.every(n=>numbers.includes(n)) ||
      !validQueryCandidates(lease.queryCandidates,numbers,lease.scope)) return false;
  const seen = new Set();
  for (const row of p.eligible) {
    if (!isRecord(row) || !keysAreBounded(row,["number","id","updated"]) || seen.has(row.number) ||
        !Number.isSafeInteger(row.updated) ||
        !lease.queryCandidates.some(q=>q.number===row.number && q.id===row.id)) return false;
    seen.add(row.number);
  }
  for (const n of p.blocked) {
    if (!numbers.includes(n) || seen.has(n)) return false;
    seen.add(n);
  }
  return true;
}
function assessmentWithoutWrite(lease) {
  return lease?.assessmentTrackingProtocol===PREWRITE_REASSESSMENT_PROTOCOL && lease.assessmentOnly===true &&
    lease.startGuardProtocol===RUN_START_PROTOCOL && Number.isFinite(lease.mcpWorkStartedAt) &&
    lease.queryCompleted===true && lease.scope?.mode==="new-email-tickets" && !lease.scope.targetTicketNumbers &&
    !lease.applyIntentObserved && !lease.intentUnsettled && !lease.writeCheckObserved && !operationReferences(lease).length &&
    !lease.rejectedCallbackUnsafe && !lease.authorizedItems.length && !lease.pendingRead &&
    [lease.queryInvocationId,lease.preparationObservation?.invocationId].every(id=>
      /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id ?? "")) &&
    validValidationPartition(lease,lease.preparationObservation);
}
function unattemptedValidationMembers(state,config,report,now) {
  const m=report.metadata, diagnostics=m?.failureDiagnostics ?? [];
  const telemetry=m?.mcpExecution;
  if (!queueRecoveryEnabled(config) || report.status!=="terminal_failure" || m?.failureStage!=="triage_apply" ||
      state.retryCount || state.dispatchAttempt!==1 || report.attempt!==1 || state.pendingTriggerId!==report.triggerId ||
      m.operationId || m.resultReference || m.operationStatus || observedTriageDenial(report) ||
      !diagnostics.some(d=>d.stage==="triage_apply" && d.errorCode==="plan_validation_failed" && d.errorType==="validation") ||
      !diagnostics.every(d=>d.stage==="triage_apply" && d.errorCode==="plan_validation_failed" && d.errorType==="validation" ||
        d.stage==="agent_callback" && d.errorCode==="mcp_execution_missing" && d.errorType==="callback_contract" ||
        d.stage==="agent_run_status" && d.httpStatus===200 && !d.errorCode && !d.errorType && !d.message)) return;
  const leases=state.runWriteLeases.filter(l=>l.triggerId===report.triggerId);
  const lease=leases[0], obs=lease?.preparationObservation, numbers=lease?.queryTicketNumbers;
  if (leases.length!==1 || !assessmentWithoutWrite(lease) || lease.attempt!==report.attempt ||
      lease.revokedAt!==null || now>=lease.expiresAt || !lease.runId || lease.runId!==state.lastAcceptedTrigger?.runId ||
      JSON.stringify(lease.scope)!==JSON.stringify(state.pendingTriggerScope) || scopeOverlapsAttention(state,config,lease.scope) ||
      telemetry && (telemetry.toolName!=="superops_tickets_prepare_triage_plan" ||
        telemetry.invocationId!==obs.invocationId || telemetry.requestsByType?.write || telemetry.requestsByType?.fallbackWrite ||
        telemetry.requestTrace?.some(r=>r.operationType==="mutation" || r.type==="write" || r.type==="fallbackWrite")) ||
      m.ticketsConsidered!==numbers.length || m.ticketsDeferred!==numbers.length || m.ticketsCompleted!==0 ||
      !Array.isArray(m.ticketOutcomes) || m.ticketOutcomes.length!==numbers.length ||
      new Set(m.ticketOutcomes.map(t=>t.ticketNumber)).size!==numbers.length ||
      !m.ticketOutcomes.every(t=>numbers.includes(t.ticketNumber) && t.stage==="triage_apply" &&
        t.reasonCode==="validation" && ["not_attempted","deferred"].includes(t.outcome)) ||
      state.dispatchHistory.some(e=>e.batchSequence===batchSequenceFromTriggerId(report.triggerId) &&
        observedTriageDenial({metadata:e}))) return;
  const eligible=obs.partition.eligible.filter(row=>
    m.ticketOutcomes.some(t=>t.ticketNumber===row.number && t.outcome==="not_attempted") &&
    lease.queryCandidates.some(q=>q.number===row.number && q.created===row.updated)).map(row=>row.number);
  if (eligible.length) return {lease,eligible};
}
function validationRecoveryOrigin(state,scope) {
  if (!scope?.recoveryTicketId || scope.targetTicketNumbers?.length!==1 ||
      Date.parse(scope.createdTo)-Date.parse(scope.createdFrom)!==1) return;
  const number=scope.targetTicketNumbers[0];
  return state.runWriteLeases.find(lease=>{
    const grant=lease.validationRecovery;
    return grant && Number.isFinite(lease.revokedAt) && grant.revokedAt===lease.revokedAt &&
      grant.invocationId===lease.preparationObservation?.invocationId &&
      Array.isArray(grant.eligible) && grant.eligible.includes(number) && assessmentWithoutWrite(lease) &&
      attentionScopes(state).some(f=>triageScopesEqual(f,lease.scope)) &&
      lease.preparationObservation.partition.eligible.some(t=>t.number===number && t.id===scope.recoveryTicketId &&
        t.updated===Date.parse(scope.createdFrom)) &&
      lease.queryCandidates.some(q=>q.number===number && q.id===scope.recoveryTicketId && q.created===Date.parse(scope.createdFrom));
  });
}
function observedClientIssue(lease) {
  const observation = lease?.preparationObservation;
  if (observation?.state !== "unavailable" || !CLIENT_PREPARATION_ISSUES.has(observation.clientIssue) ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(observation.invocationId ?? "") ||
      lease.queryCompleted !== true || !Array.isArray(lease.queryTicketNumbers) || lease.queryTicketNumbers.length !== 1 ||
      !Array.isArray(observation.ticketNumbers) || observation.ticketNumbers.length !== 1 ||
      observation.ticketNumbers[0] !== lease.queryTicketNumbers[0]) return;
  return observation.clientIssue;
}
function clientFailureDetails(state, report) {
  const lease = state.runWriteLeases.find(l => l.triggerId === report.triggerId && l.attempt === report.attempt);
  const code = observedClientIssue(lease);
  const m = report.metadata;
  if (!code || report.status !== "terminal_failure" || m?.failureStage !== "triage_apply" ||
      m.ticketsConsidered !== 1 || m.ticketsCompleted !== 0 || m.ticketOutcomes?.length !== 1 ||
      m.ticketOutcomes[0].ticketNumber !== lease.queryTicketNumbers[0] ||
      m.ticketOutcomes[0].outcome !== "not_attempted" || m.ticketOutcomes[0].reasonCode !== "validation" ||
      m.mcpExecution?.toolName !== "superops_tickets_prepare_triage_plan" ||
      m.mcpExecution.invocationId !== lease.preparationObservation.invocationId) return [];
  return [{stage:"preparationValidation", errorCode:code, itemKey:lease.queryTicketNumbers[0]}];
}
// A failed preparation still gets its normal reassessment. If that Agent
// reports zero, the subsequent ingestion recheck can use a complete list.
// This path cannot skip a nonempty window, even with a pre-existing note.
function emptyAfterClientRecheck(state, scope, triggerId) {
  const last = state.lastResultReport;
  if (!state.emptyTargetedRecoveryPending || state.retryCount !== 2 || state.dispatchAttempt !== 2 ||
      state.pendingTicketOutcomes?.length || last?.triggerId !== triggerId || last.attempt !== 2 ||
      !isEmptyTargetedQueryCompletion(last) || observedTriageDenial(last) || last.metadata.operationId ||
      last.metadata.operationStatus || last.metadata.resultReference ||
      (last.metadata.mcpExecution !== undefined && last.metadata.mcpExecution?.toolName !== "superops_tickets_query") ||
      last.metadata.failureDiagnostics?.length || last.metadata.mcpExecution?.failureDiagnostics?.length) return false;
  const leases = state.runWriteLeases.filter(l => l.triggerId === triggerId);
  const [first, second] = leases;
  if (leases.length !== 2 || first.attempt !== 1 || second.attempt !== 2 ||
      !observedClientIssue(first) || second.preparationObservation || second.nonReadWorkObserved ||
      second.queryCompleted !== true || !Array.isArray(second.queryTicketNumbers) ||
      second.queryTicketNumbers.some(id=>id !== first.queryTicketNumbers[0]) ||
      first.scope?.createdFrom !== second.scope?.createdFrom || first.scope?.createdTo !== second.scope?.createdTo ||
      !leases.every(l => l.startGuardProtocol === RUN_START_PROTOCOL && Number.isFinite(l.mcpWorkStartedAt) &&
        l.assessmentTrackingProtocol === PREWRITE_REASSESSMENT_PROTOCOL && l.assessmentOnly === true &&
        l.scope?.mode === "new-email-tickets" && l.scope.source === "EMAIL" && finiteScopeBounds(l.scope) &&
        Date.parse(l.scope.createdFrom) >= Date.parse(scope.createdFrom) && Date.parse(l.scope.createdTo) <= Date.parse(scope.createdTo) &&
        l.scope.targetTicketNumbers === undefined && l.scope.replayOfEventId === undefined &&
        !l.pendingRead && !l.intentUnsettled && !l.operationReference && !l.applyIntentObserved && !l.writeCheckObserved &&
        (l.operationReferences === undefined || Array.isArray(l.operationReferences) && !l.operationReferences.length) &&
        !l.authorizedItems.length && !l.rejectedCallbackUnsafe)) return false;
  const failed = state.dispatchHistory.find(e=>e.batchSequence === batchSequenceFromTriggerId(triggerId) &&
    e.event === "result_callback_received" && e.attempt === 1 && e.resultStatus === "terminal_failure");
  return failed?.mcpExecution?.toolName === "superops_tickets_prepare_triage_plan" &&
    failed.mcpExecution.invocationId === first.preparationObservation.invocationId &&
    failed.ticketOutcomes?.length === 1 && failed.ticketOutcomes[0].ticketNumber === first.queryTicketNumbers[0] &&
    failed.ticketOutcomes[0].outcome === "not_attempted" && failed.ticketOutcomes[0].reasonCode === "validation" &&
    failed.failureDiagnostics?.some(d => d.stage === "preparationValidation" && d.errorCode === observedClientIssue(first));
}
// Extra time is for finding a missed row, never for granting a wider write
// scope. Only a complete private queue and an empty notes list can qualify.
const RECOVERY_MAX_AGE = 72 * 3600000;
const MAX_RECOVERY_CLAIMS = 256;
function queueRecoveryEnabled(config) {
  return Boolean(config.enabled && config.queueRecoveryEnabled && config.queueReader &&
    config.queueCheckEnabled && config.queueReviewEnabled && config.fastTargetedModeEnabled &&
    config.resultCallbackEnabled && config.scopeMode === "new-email-tickets" &&
    config.startupRecoveryEnabled && config.runLeaseExpiryEnabled && separationEnabled(config));
}
function recoveryScope(row) {
  return {mode:"new-email-tickets", createdFrom:new Date(row.created).toISOString(),
    createdTo:new Date(row.created + 1).toISOString(), source:"EMAIL",
    targetTicketNumbers:[row.number], recoveryTicketId:row.id};
}
function recoveryClaims(state, now) {
  return (state.emailRecoveryClaims ?? []).filter(item => item.created >= now - RECOVERY_MAX_AGE);
}
function recoveryEligible(state, config, row, rows, now) {
  if (!queueRecoveryEnabled(config) || !row?.untouched || row.updated !== row.created ||
      row.created < now - RECOVERY_MAX_AGE || row.created > now - config.newEmailLookbackMs ||
      rows.some(other => other.created === row.created && other.id !== row.id) ||
      state.acceptedRunLeaseUnknown || state.queuedPending || state.queuedBlockedByAttention ||
      state.unavailableRetryWindow || heldRetries(state).length || sharedRateLimitActive(state, now)) return false;
  const scope = recoveryScope(row);
  const claims = recoveryClaims(state, now);
  if (claims.length >= MAX_RECOVERY_CLAIMS || claims.some(c => c.id === row.id || c.number === row.number) ||
      scopeOverlapsAttention(state, config, scope)) return false;
  // Do not re-open a query candidate, an operation, a failed run with unknown
  // candidates or work older than our retained coverage. A complete earlier
  // query for a different ticket can overlap a late ticket's timestamp.
  const leases = state.runWriteLeases;
  if (leases.length >= 256 && row.created <= leases[0].issuedAt) return false;
  const origin = validationRecoveryOrigin(state,scope);
  return !leases.some(lease =>
    (lease!==origin && lease.queryTicketNumbers?.includes(row.number)) || lease.authorizedItems.includes(row.number) ||
    lease.scope?.targetTicketNumbers?.includes(row.number) ||
    operationReferences(lease).some(ref => ref.ticketNumbers?.includes(row.number)) ||
    (!lease.queryCompleted || !Array.isArray(lease.queryTicketNumbers)) &&
      (lease.scope?.mode === "new-email-tickets" ? targetedScopesOverlap(lease.scope,scope) :
        !Number.isFinite(lease.expiresAt) || lease.expiresAt >= row.created));
}
function scheduleQueueRecovery(state, config, review, now) {
  // A complete inventory can have more note lists than this tick's budget.
  // Only a fresh, proven absence may proceed in that case. A failed read
  // anywhere in this pass still defers recovery.
  const budgetOnly = review.status === "partial" && review.budgetOnly === true;
  if (!queueRecoveryEnabled(config) || review.status !== "complete" && !budgetOnly || !review.missing ||
      now < review.at || now - review.at > 30000 || state.pending || state.pendingTriggerId ||
      state.executionPhase !== null || state.lifecycleRecoveryRequested || state.cooldownUntil > now) return false;
  const candidate = review.cache.filter(row => row.marker === "absent" && row.noNotes && (!budgetOnly || row.checked === review.at) &&
    row.created <= now - REVIEW_AGE && recoveryEligible(state,config,row,review.cache,now))
    .sort((a,b) => a.created - b.created)[0];
  if (!candidate) return false;
  const scope = recoveryScope(candidate);
  resetPendingDispatch(state);
  state.pending = true;
  state.pendingReason = "new_message";
  state.pendingTriggerId = nextPendingTriggerId(state);
  state.pendingNotificationWindowStartedAt = candidate.created;
  state.pendingNotificationWindowEndedAt = candidate.created + 1;
  state.pendingNotificationLookbackMs = 0;
  state.pendingTriggerScope = scope;
  state.executionPhase = "pending_dispatch";
  state.dueAt = now;
  recordDispatchHistory(state, now, {event:"queue_recovery_scheduled",source:"cron_maintenance"}, scope);
  return true;
}
function recoverySummary(state, config, review, now) {
  if (!queueRecoveryEnabled(config)) return "disabled";
  if (state.pendingTriggerScope?.recoveryTicketId) return "in_progress";
  if (!review || !Array.isArray(review.cache) || !["complete","partial"].includes(review.status)) return "unavailable";
  if (!review.missing) return review.unchecked ? "unchecked" : "clear";
  const missed = review.cache.filter(t=>t.marker === "absent");
  const claims = recoveryClaims(state,now);
  if (missed.length && missed.every(t=>claims.some(c=>c.id === t.id))) return "already_attempted";
  if (review.status !== "complete" && !review.budgetOnly) return "unchecked";
  if (!missed.some(t=>t.untouched && t.noNotes && t.created >= now - RECOVERY_MAX_AGE)) return "needs_review";
  if (state.pending || state.queuedPending || state.cooldownUntil > now || sharedRateLimitActive(state,now) ||
      state.unavailableRetryWindow || heldRetries(state).length) return "busy";
  return missed.some(t=>t.noNotes && recoveryEligible(state,config,t,review.cache,now)) ? "awaiting_check" : "protected";
}
async function stopQueueRecovery(engine, state, now, delay) {
  const {store,config} = engine.deps, triggerId = state.pendingTriggerId;
  if (delay) setSharedRateLimitGate(state,config,{status:"retryable_rate_limit"},now,delay);
  recordDispatchHistory(state,now,{event:"queue_recovery_stopped",...(delay ? {waitMs:delay} : {})},state.pendingTriggerScope);
  const nextAt = engine.finishCurrent(state,now);
  await store.save(state);
  if (nextAt !== undefined) await store.setAlarm(nextAt);
  return {status:"complete",nextAt,triggerId};
}
async function checkRecoveryDispatch(engine, state, now, listed) {
  const {config} = engine.deps, scope = state.pendingTriggerScope;
  if (state.dispatchAttempt || state.retryCount ||
      recoveryClaims(state,now).some(c=>c.id === scope.recoveryTicketId)) {
    // A dispatch may have succeeded even when its HTTP acknowledgement
    // was lost. Keep that work fenced instead of starting a second Agent.
    return engine.stopAutomaticRetry(state,null,now);
  }
  if (!queueRecoveryEnabled(config) || !normalizedTriageRunScope(scope) || state.queuedPending)
    return stopQueueRecovery(engine,state,now);
  const list = listed ? {status:"complete",rows:listed} : await readQueueService(config);
  const row = list.rows?.find(t => t.id === scope.recoveryTicketId && t.number === scope.targetTicketNumbers[0] &&
    t.created === Date.parse(scope.createdFrom));
  if (list.status !== "complete" || !recoveryEligible(state,config,row,list.rows,now))
    return stopQueueRecovery(engine,state,engine.now(),list.delay);
  const proof = await readQueueService(config,row.id);
  const checkedAt = engine.now();
  if (proof.status !== "complete" || !proof.noNotes || checkedAt - now > 30000 ||
      checkedAt - row.created > RECOVERY_MAX_AGE)
    return stopQueueRecovery(engine,state,checkedAt,proof.delay);
  // processAlarm persists this claim in the same state write as dispatch_started,
  // before the Agent POST. Claims outlive list churn and failed reads.
  state.emailRecoveryClaims = [...recoveryClaims(state,checkedAt),
    {id:row.id, number:row.number, created:row.created, started:checkedAt}];
}
async function checkBeforeDispatch(engine, state, now) {
  const {config, store} = engine.deps;
  const scope = state.pendingTriggerScope, triggerId = state.pendingTriggerId;
  if (scope?.recoveryTicketId !== undefined) return checkRecoveryDispatch(engine,state,now);
  if (!config.queueCheckEnabled || !config.queueReader || !config.fastTargetedModeEnabled ||
      !config.resultCallbackEnabled || !separationEnabled(config) || !config.runLeaseExpiryEnabled ||
      state.queueCheckBypass || state.acceptedRunLeaseUnknown || state.pendingReason !== "new_message" ||
      scope?.mode !== "new-email-tickets" || scope.source !== "EMAIL" || scope.targetTicketNumbers !== undefined ||
      scope.replayOfEventId !== undefined || !triggerId || !finiteScopeBounds(scope) || Date.parse(scope.createdTo) > now) return;
  const previous = [...state.runWriteLeases].reverse().find(lease => lease.triggerId === triggerId);
  const fresh = !previous && !state.dispatchAttempt && !state.retryCount &&
    state.pendingDispatchWaitReason !== "unavailable_retry" && !state.pendingTicketOutcomes?.length;
  const repeat = previous && previous.attempt === state.dispatchAttempt &&
    eligibleEmptyQueryRefresh(state, config, previous, state.dispatchAttempt + 1);
  const afterClient = !fresh && !repeat && emptyAfterClientRecheck(state, scope, triggerId);
  if (!fresh && !repeat && !afterClient) return;
  const fixedRemainder = fresh && state.emptyTargetedRecoveryPending && !state.queueCheckOnly;
  const delayed = !!repeat || state.queueCheckOnly || afterClient || fixedRemainder;
  // Only an as-yet undispatched check may use the late-ingestion grace.
  // Never claim future mail while it waits, or grow into an intervening
  // notification, an active hold, or a previous failure.
  if (fresh && state.queueCheckOnly && !state.queuedPending &&
      batchSequenceFromTriggerId(triggerId) === state.triggerSequence) {
    const end = Math.min(now, Date.parse(scope.createdTo) + retryDelayMs(1) + config.fastIngestionGraceMs);
    const extended = {...scope, createdTo: new Date(end).toISOString()};
    if (!scopeOverlapsAttention(state, config, extended)) {
      scope.createdTo = extended.createdTo;
      state.pendingNotificationWindowEndedAt = end;
    }
  }
  // Leave an existing retry in place, even at capacity. A full queue simply
  // means we take the original Agent path for a new notification.
  if (!delayed && heldRetries(state).length >= MAX_RECONCILIATION_HOLDS) return;
  const start = engine.now();
  const decision = await queueDecision(config, scope, delayed && !afterClient, state);
  const checkedAt = engine.now();
  const details = {durationMs: Math.max(0, checkedAt - start), attempt: state.dispatchAttempt + 1};
  // Only a never-dispatched, delayed check may use the older portion of the
  // complete list. Normal fast windows, retries and manual replays stay fixed.
  if (fresh && state.queueCheckOnly && decision.rows && state.pendingNotificationWindowStartedAt !== null &&
      queueRecoveryEnabled(config) && checkedAt - start <= 30000) {
    const lower = state.pendingNotificationWindowStartedAt - config.delayedEmailLookbackMs;
    const upper = Math.min(Date.parse(scope.createdFrom), state.pendingNotificationWindowStartedAt - config.newEmailLookbackMs);
    const row = decision.rows.filter(t => t.created >= lower && t.created < upper &&
      recoveryEligible(state,config,t,decision.rows,checkedAt)).sort((a,b)=>b.created-a.created)[0];
    if (row) {
      Object.assign(scope,recoveryScope(row));
      state.pendingNotificationWindowStartedAt = row.created;
      state.pendingNotificationWindowEndedAt = row.created + 1;
      state.pendingNotificationLookbackMs = 0;
      recordDispatchHistory(state,checkedAt,{event:"delayed_email_recovery_scheduled",...details},scope);
      return checkRecoveryDispatch(engine,state,checkedAt,decision.rows);
    }
  }
  if (decision.status === "throttled") {
    const nextAt = checkedAt + decision.delay;
    state.queueCheckBypass = true;
    setSharedRateLimitGate(state, config, {status:"retryable_rate_limit"}, checkedAt, decision.delay);
    state.dueAt = nextAt;
    recordDispatchHistory(state, checkedAt, {event:"queue_check_throttled", ...details,
      nextAt:new Date(nextAt).toISOString(), waitMs:decision.delay}, scope);
    await store.save(state);
    await store.setAlarm(nextAt);
    return {status:"retry_scheduled", nextAt, triggerId};
  }
  if (decision.status === "unavailable" || decision.status === "match") {
    if (fresh && decision.status==="match" && checkedAt-start<=30000 &&
        partitionFreshEmail(state,config,scope,decision.matching,checkedAt)) {
      // Save both sides together before any external Agent request.
      await store.save(state);
    }
    recordDispatchHistory(state, checkedAt, {event:"queue_check_" + decision.status, ...details}, scope);
    return;
  }
  if (!delayed) {
    // Give delayed ingestion the time formerly occupied by a full empty
    // search plus its one-minute retry. No lease or Agent attempt is spent.
    const retryAt = checkedAt + 2 * retryDelayMs(1);
    const hold = reconciliationHoldFromPending(state, checkedAt);
    if (!hold) return;
    const recovery = {...state, pendingTriggerScope: {...scope}};
    widenTargetedEmailScopeForRecovery(recovery, config);
    hold.scope = recovery.pendingTriggerScope;
    hold.notificationWindowEndedAt = Date.parse(hold.scope.createdTo);
    hold.notificationLookbackMs = recovery.pendingNotificationLookbackMs;
    hold.dueAt = retryAt;
    hold.queueCheckOnly = true;
    hold.emptyTargetedRecoveryPending = true;
    if (!retainRetry(state, hold)) return;
    recordDispatchHistory(state, checkedAt, {event:"queue_check_deferred", ...details,
      nextAt:new Date(retryAt).toISOString(), waitMs: retryAt - checkedAt}, scope);
  } else {
    // This is a read-only result, never a fabricated Agent callback or
    // ticket completion. Only an empty window or proven markers stop here.
    if (decision.status !== "empty" && decision.status !== "marked") return;
    recordDispatchHistory(state, checkedAt, {event:"queue_check_" + decision.status, ...details}, scope);
  }
  const nextAt = engine.finishCurrent(state, checkedAt);
  await store.save(state);
  if (nextAt !== undefined) await store.setAlarm(nextAt);
  return {status: delayed ? "complete" : "retry_scheduled", nextAt, triggerId};
}
// Read outside the lock on the existing maintenance tick. Admission uses
// newly loaded coordinator state under the lock. Publish totals only.
const QUEUE_REVIEW_KEY = "email-queue-review-v1";
const REVIEW_PERIOD = 5 * 60000;
const REVIEW_AGE = 10 * 60000;
const REVIEW_REFRESH = 60 * 60000;
function publicQueueReview(review) {
  if (!review || !Number.isSafeInteger(review.at)) return null;
  const available = ["complete", "partial"].includes(review.status);
  return {
    status: review.status,
    checkedAt: new Date(review.at).toISOString(),
    lastCompleteAt: review.lastComplete ? new Date(review.lastComplete).toISOString() : null,
    lastMissingAt: review.lastMissing ? new Date(review.lastMissing).toISOString() : null,
    total: available ? review.total : null,
    overTenMinutes: available ? review.overTenMinutes : null,
    missing: available ? review.missing : null,
    noteReads: available ? review.noteReads ?? null : null,
    reused: available ? review.reused ?? null : null,
    reusedMissing: available ? review.cachedMissing ?? null : null,
    oldestNoteCheckAt: available && review.oldestNoteCheck ? new Date(review.oldestNoteCheck).toISOString() : null,
    unchecked: available ? review.unchecked : null
  };
}
async function reviewQueue(config, prior, now) {
  const review = {
    at:now, due:now + REVIEW_PERIOD, status:"unavailable", cache:[],
    lastComplete:prior?.lastComplete ?? null, lastMissing:prior?.lastMissing ?? null
  };
  const list = await readQueueService(config);
  if (list.status !== "complete") {
    // A list outage must not restart a long review. Preserve only recent
    // checks, never queue counts or admission. A fresh complete inventory
    // must still match the original identity, revision and untouched flag.
    if (Array.isArray(prior?.cache)) {
      review.cache = prior.cache.filter(t => t.updated !== null &&
        Number.isSafeInteger(t.checked) && t.checked > 0 && t.checked <= now &&
        now - t.checked < REVIEW_REFRESH && ["present","absent"].includes(t.marker));
    }
    if (list.status === "throttled") {
      review.status = "throttled";
      review.due = Math.max(review.due, now + list.delay);
    }
    return review;
  }
  const previous = new Map((prior?.cache ?? []).map(entry => [entry.id,entry]));
  // Verify a new absence again on the next pass. Once confirmed, use the
  // same one-hour bound as a positive. Never advance a cached read's age.
  const waiting = list.rows.filter(t => now - t.created >= REVIEW_AGE).map(t => {
    const old = previous.get(t.id);
    const same = old && old.number === t.number && old.created === t.created &&
      old.updated === t.updated && Boolean(old.untouched) === t.untouched;
    const checked = same && Number.isSafeInteger(old.checked) && old.checked <= now ? old.checked : 0;
    const confirmed = checked && now - checked < REVIEW_REFRESH && t.updated !== null &&
      (old.marker === "present" || old.marker === "absent" && old.repeatMissing === true);
    return {...t, checked, marker:confirmed ? old.marker : "unknown",
      repeatMissing:!!confirmed && old.marker === "absent",noNotes:!!confirmed && old.noNotes === true};
  }).sort((a,b) => a.checked - b.checked || a.created - b.created);
  review.reused = waiting.filter(row => row.marker !== "unknown").length;
  review.cachedMissing = waiting.filter(row => row.marker === "absent").length;
  review.noteReads = 0;
  let failedRead = false;
  const outstanding = waiting.filter(row => row.marker === "unknown");
  // A large queue used to rotate an unconfirmed absence out of the next
  // pass, losing the first read forever. Finish the pair while the revision
  // is still current. Failed or revisionless reads rotate as before.
  if (outstanding.length > 3) {
    const confirm = t => t.updated!==null && t.checked>0 && now-t.checked<REVIEW_REFRESH &&
      previous.get(t.id)?.marker==="absent" && !previous.get(t.id)?.repeatMissing;
    outstanding.sort((a,b)=>Number(confirm(b))-Number(confirm(a)));
  }
  for (const t of outstanding.slice(0,3)) {
    review.noteReads++;
    const result = await readQueueService(config, t.id);
    const old = previous.get(t.id);
    t.repeatMissing = result.marker === "absent" && t.checked > 0 && t.checked < now &&
      old?.marker === "absent" && old.noNotes === result.noNotes;
    t.noNotes = result.noNotes === true;
    t.checked = now;
    if (result.status !== "complete") {
      failedRead = true;
      if (result.status === "throttled") review.due = Math.max(review.due, now + result.delay);
      break;
    }
    t.marker = result.marker;
  }
  review.total = list.rows.length;
  review.overTenMinutes = waiting.length;
  review.missing = waiting.filter(t => t.marker === "absent").length;
  review.unchecked = waiting.filter(t => t.marker === "unknown").length;
  review.oldestNoteCheck = waiting.filter(t => t.marker !== "unknown")
    .reduce((oldest,row) => Math.min(oldest ?? now,row.checked),null);
  review.cache = waiting;
  review.status = review.unchecked ? "partial" : "complete";
  review.budgetOnly = review.unchecked > 0 && !failedRead && review.noteReads === 3;
  // Use the next existing minute tick while clearing a bounded backlog.
  // A real error or throttle keeps the usual backoff. Never exceed three
  // note reads per pass or shorten the configured freshness period.
  if (review.budgetOnly && review.overTenMinutes > 9 &&
      outstanding.some(t=>t.updated!==null)) review.due=now+50000;
  if (!review.unchecked) review.lastComplete = now;
  if (review.missing) review.lastMissing = now;
  return review;
}
var CoordinatorEngine = class {
  constructor(deps) {
    this.deps = deps;
    this.now = deps.now ?? Date.now;
  }
  deps;
  static {
    __name(this, "CoordinatorEngine");
  }
  now;
  async accept(collection) {
    const now = this.now();
    const state = normalizeState(await this.deps.store.load());
    migrateLegacyAttentionBlockedQueue(state);
    clearExpiredSharedRateLimit(state, now);
    recoverOrphanedAwaitingResult(state, this.deps.config, now);
    recoverStaleRetryState(state, this.deps.config, now);
    if (!state.pending) {
      promoteDueDeferredDispatch(state, now, this.deps.config, false);
    }
    const wasFrozen = currentBatchIsFrozen(state);
    const result = registerNotifications(
      state,
      collection,
      this.deps.config.graphWebhookClientState,
      this.deps.config,
      now,
      this.deps.config.fastTargetedModeEnabled ? this.deps.config.fastNewEmailLookbackMs : this.deps.config.newEmailLookbackMs
    );
    blockPendingIfAttentionOverlaps(state, this.deps.config, now);
    refreshQueuedAttentionBlock(state, this.deps.config);
    parkRetryForDisjointQueue(state, now, this.deps.config);
    recordNotificationRegistration(state, this.deps.config, result, wasFrozen, now);
    refreshQueuedAttentionBlock(state, this.deps.config);
    await this.deps.store.save(state);
    const nextAt = nextScheduledAt(state, now, this.deps.config);
    if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
    this.deps.logger?.info("coordinator_notification_state", {
      phase: state.executionPhase,
      queuedPending: state.queuedPending,
      dispatchAttempt: state.dispatchAttempt,
      retryCount: state.retryCount,
      nextAt: nextScheduledAt(state, now, this.deps.config) === void 0 ? null : new Date(nextScheduledAt(state, now, this.deps.config)).toISOString(),
      notificationReceivedAt: state.pendingNotificationWindowStartedAt === null ? null : new Date(state.pendingNotificationWindowStartedAt).toISOString(),
      queuedNotificationReceivedAt: state.queuedNotificationWindowStartedAt === null ? null : new Date(state.queuedNotificationWindowStartedAt).toISOString(),
      notificationAgeMs: state.pendingNotificationWindowStartedAt === null ? null : Math.max(0, now - state.pendingNotificationWindowStartedAt),
      queuedNotificationAgeMs: state.queuedNotificationWindowStartedAt === null ? null : Math.max(0, now - state.queuedNotificationWindowStartedAt),
      acceptedNotificationCount: state.acceptedNotificationCount,
      rejectedNotificationCount: state.rejectedNotificationCount,
      duplicateNotificationCount: state.duplicateNotificationCount
    });
    return result;
  }
  async sweepRecentMessages() {
    const empty = {
      discovered: 0,
      accepted: 0,
      duplicates: 0,
      rejected: 0,
      partial: false
    };
    if (!this.deps.config.enabled || !this.deps.config.graphSweepEnabled) {
      return { status: "disabled", ...empty };
    }
    if (!this.deps.graph || missingGraphConfiguration(this.deps.config).length > 0) {
      return { status: "not_configured", ...empty };
    }
    const now = this.now();
    const state = normalizeState(await this.deps.store.load());
    migrateLegacyAttentionBlockedQueue(state);
    clearExpiredSharedRateLimit(state, now);
    const overlapMs = Math.max(
      12e4,
      this.deps.config.debounceMs + this.deps.config.fastIngestionGraceMs
    );
    const config = this.deps.config;
    const targets = graphInboxes(state, config);
    const reads = await Promise.allSettled(targets.map(async ({ inbox, upn }) => {
      // Start the second Inbox with the normal overlap, never a historical replay.
      const initialMs = inbox === state ? config.graphSweepLookbackMs : Math.min(overlapMs, config.graphSweepLookbackMs);
      const since = Math.max(0, inbox.lastGraphSweepAt === null ? now - initialMs : inbox.lastGraphSweepAt - overlapMs);
      return this.deps.graph.listRecentEmailNotifications(since, config.graphSweepMaxMessages, upn);
    }));
    const failed = reads.find(read => read.status === "rejected");
    const anyRead = reads.some(read => read.status === "fulfilled");
    const result = { ...empty, partial: Boolean(failed && anyRead) };
    if (anyRead) {
      recoverOrphanedAwaitingResult(state, config, now);
      recoverStaleRetryState(state, config, now);
      if (!state.pending) promoteDueDeferredDispatch(state, now, config, false);
    }
    const wasFrozen = currentBatchIsFrozen(state);
    for (const [index, read] of reads.entries()) {
      const { inbox } = targets[index];
      if (read.status === "rejected") {
        inbox.lastGraphSweepErrorAt = now;
        inbox.lastGraphSweepErrorStatus = read.reason instanceof GraphApiError ? read.reason.status : null;
        continue;
      }
      const sweep = read.value;
      const registered = registerNotifications(state, { value: sweep.notifications },
        config.graphWebhookClientState, config, now, config.newEmailLookbackMs, inbox);
      inbox.lastGraphSweepAt = now;
      inbox.lastGraphSweepMessageCount = sweep.notifications.length;
      inbox.lastGraphSweepPartial = sweep.partial;
      inbox.lastGraphSweepErrorAt = null;
      inbox.lastGraphSweepErrorStatus = null;
      result.discovered += sweep.notifications.length;
      result.accepted += registered.accepted;
      result.duplicates += registered.duplicates;
      result.rejected += registered.rejected;
      result.partial ||= sweep.partial;
    }
    if (anyRead) {
      blockPendingIfAttentionOverlaps(state, config, now);
      refreshQueuedAttentionBlock(state, config);
      parkRetryForDisjointQueue(state, now, config);
      recordNotificationRegistration(state, config, result, wasFrozen, now);
      refreshQueuedAttentionBlock(state, config);
    }
    if (failed) markFailure(state, "subscription", now);
    await this.deps.store.save(state);
    const scheduledAt = nextScheduledAt(state, now, config);
    if (scheduledAt !== void 0) await this.deps.store.setAlarm(scheduledAt);
    if (failed) {
      this.deps.logger?.warn("graph_message_sweep_failed", {
        status: failed.reason instanceof GraphApiError ? failed.reason.status : null, partial: result.partial
      });
      return { status: "failed", ...result, ...graphFailureHistoryDetails(failed.reason) };
    }
    this.deps.logger?.info("graph_message_sweep_completed", { ...result, scheduledAtPresent: scheduledAt !== void 0 });
    return { status: "updated", ...result };
  }
  async maintainSubscription() {
    const config = this.deps.config;
    if (!config.enabled) return { status: "disabled" };
    if (!this.deps.graph || missingGraphConfiguration(config).length > 0) {
      return { status: "not_configured" };
    }
    const now = this.now();
    const state = normalizeState(await this.deps.store.load());
    const targets = graphInboxes(state, config);
    const updates = await Promise.allSettled(targets.map(async ({ inbox, upn }) => {
      const existing = inbox.pendingGraphLifecycle === "subscriptionRemoved" ? null : inbox.subscription;
      return this.deps.graph.ensure(existing, now, inbox.pendingGraphLifecycle === "reauthorizationRequired", upn);
    }));
    for (const [index, update] of updates.entries()) {
      const { inbox } = targets[index];
      if (update.status === "rejected") {
        inbox.lastSubscriptionErrorAt = now;
        inbox.lastSubscriptionErrorStatus = update.reason instanceof GraphApiError ? update.reason.status : null;
        continue;
      }
      inbox.subscription = update.value;
      inbox.pendingGraphLifecycle = null;
      inbox.lastSubscriptionErrorAt = null;
      inbox.lastSubscriptionErrorStatus = null;
      if (inbox === state) state.lifecycleRecoveryRequested = false;
    }
    const failed = updates.find(update => update.status === "rejected");
    if (failed) markFailure(state, "subscription", now);
    else state.lastFailure = null;
    await this.deps.store.save(state);
    if (failed) {
      this.deps.logger?.warn("graph_subscription_maintenance_failed", {
        reason: failed.reason instanceof GraphConfigurationError ? "configuration" : "request",
        status: failed.reason instanceof GraphApiError ? failed.reason.status : null
      });
      return { status: "failed", ...graphFailureHistoryDetails(failed.reason) };
    }
    return { status: "updated" };
  }
  async processAlarm() {
    let now = this.now();
    const state = normalizeState(await this.deps.store.load());
    const leaseRecovery = await recoverExpiredWriteLease(this, state, now);
    if (leaseRecovery) return leaseRecovery;
    const readLease = state.runWriteLeases.find(lease => lease.triggerId === state.pendingTriggerId && lease.attempt === state.dispatchAttempt);
    if (readLease?.readFailureDeadlineAt && readLease.readFailureDeadlineAt <= now) {
      return await this.stopAutomaticRetry(state,{triggerId:state.pendingTriggerId,attempt:state.dispatchAttempt,status:"terminal_failure",
        metadata:{failureStage:"bounded_query",failureDiagnostics:[{stage:"bounded_query",errorCode:"terminal_read_recovery_expired"}]}},now);
    }
    if (state.executionPhase === "retry_wait" && readLease?.startupRetryCount > 0 && readLease.startupDeadlineAt <= now) {
      return await this.stopAutomaticRetry(state,{triggerId:state.pendingTriggerId,attempt:state.dispatchAttempt,status:"terminal_failure",
        metadata:{failureStage:"agent_callback",failureDiagnostics:[{stage:"agent_callback",errorCode:"startup_recovery_deadline_expired"}]}},now);
    }
    if (state.executionPhase === "retry_wait" && readLease?.pendingRead && !readLease.queryCompleted &&
        !readLease.operationReference && !readLease.applyIntentObserved && !readLease.writeCheckObserved &&
        Date.parse(readLease.pendingRead.deadlineAt) <= now) {
      return await this.stopAutomaticRetry(state,{triggerId:state.pendingTriggerId,attempt:state.dispatchAttempt,status:"terminal_failure",
        metadata:{failureStage:"bounded_query",failureDiagnostics:[{stage:"bounded_query",errorCode:"dispatcher_read_recovery_expired"}]}},now);
    }
    migrateLegacyAttentionBlockedQueue(state);
    clearExpiredSharedRateLimit(state, now);
    const scheduledAt = nextScheduledAt(state, now, this.deps.config);
    recoverOrphanedAwaitingResult(state, this.deps.config, now);
    const staleRetryCount = recoverStaleRetryState(state, this.deps.config, now);
    refreshQueuedAttentionBlock(state, this.deps.config, now);
    if (this.deps.config.enabled && state.executionPhase === "retry_wait" &&
        (operationContinuationDisposition(state.lastResultReport ?? {}) === "terminal_failure" ||
         state.retryCount > this.deps.config.resultMaxRetries ||
         state.retryCount >= this.deps.config.resultMaxRetries && state.dispatchAttempt > this.deps.config.resultMaxRetries)) {
      return await this.stopAutomaticRetry(state, state.lastResultReport, now);
    }
    parkRetryForDisjointQueue(state, now, this.deps.config);
    if (staleRetryCount !== null) {
      this.deps.logger?.warn("stale_retry_state_recovered", {
        previousRetryCount: staleRetryCount,
        retryCount: state.retryCount,
        pending: state.pending,
        queuedPending: state.queuedPending
      });
    }
    this.deps.logger?.info("coordinator_state_checked", {
      pending: state.pending,
      phase: state.executionPhase,
      scopeMode: state.pendingTriggerScope?.mode ?? null,
      acceptedRunIdPresent: state.executionPhase === "awaiting_result" && typeof state.lastAcceptedTrigger?.runId === "string",
      resultDeadlineExpired: (effectiveResultDeadlineAt(state, this.deps.config, now) ?? Number.POSITIVE_INFINITY) <= now,
      queuedPending: state.queuedPending,
      notificationReceivedAt: state.pendingNotificationWindowStartedAt === null ? null : new Date(state.pendingNotificationWindowStartedAt).toISOString(),
      queuedNotificationReceivedAt: state.queuedNotificationWindowStartedAt === null ? null : new Date(state.queuedNotificationWindowStartedAt).toISOString(),
      nextAt: nextScheduledAt(state, now, this.deps.config) === void 0 ? null : new Date(nextScheduledAt(state, now, this.deps.config)).toISOString(),
      notificationAgeMs: state.pendingNotificationWindowStartedAt === null ? null : Math.max(0, now - state.pendingNotificationWindowStartedAt),
      queuedNotificationAgeMs: state.queuedNotificationWindowStartedAt === null ? null : Math.max(0, now - state.queuedNotificationWindowStartedAt),
      staleRetryRecovered: staleRetryCount !== null,
      pendingDispatchWaitReason: state.pendingDispatchWaitReason
    });
    if (!state.pending) {
      if (!promoteDueDeferredDispatch(state, now, this.deps.config)) {
        const nextAt = nextScheduledAt(state, now, this.deps.config);
        if (nextAt !== void 0) {
          await this.deps.store.save(state);
          await this.deps.store.setAlarm(nextAt);
          return { status: "retry_scheduled", nextAt };
        }
      }
    }
    recoverStaleBroadScope(state, this.deps.config, now);
    if (!state.pending) {
      await this.deps.store.save(state);
      return { status: "idle" };
    }
    if (!this.deps.config.enabled) {
      await this.deps.store.save(state);
      return { status: "disabled" };
    }
    if (state.executionPhase === "retry_wait" &&
        (operationContinuationDisposition(state.lastResultReport ?? {}) === "terminal_failure" ||
         state.retryCount > this.deps.config.resultMaxRetries ||
         state.retryCount >= this.deps.config.resultMaxRetries && state.dispatchAttempt > this.deps.config.resultMaxRetries)) {
      return await this.stopAutomaticRetry(state, state.lastResultReport, now);
    }
    if (sharedRateLimitActive(state, now) && state.executionPhase !== "awaiting_result") {
      const nextAt = nextScheduledAt(state, now, this.deps.config);
      await this.deps.store.save(state);
      if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
      return { status: "retry_scheduled", nextAt };
    }
    if (state.executionPhase === "retry_wait" && state.retryCount > 0 && !state.emptyTargetedRecoveryPending && this.deps.config.scopeMode === "new-email-tickets" && state.pendingTriggerScope?.mode === "new-email-tickets" && state.lastResultReport !== null && isEmptyTargetedQueryCompletion(state.lastResultReport)) {
      recordDispatchHistory(state, now, {
        event: "batch_completed",
        ...resultHistoryDetails(state.lastResultReport)
      }, state.pendingTriggerScope);
      const nextAt = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
      return {
        status: "complete",
        triggerId: state.lastResultReport.triggerId,
        nextAt
      };
    }
    if (state.executionPhase === "awaiting_result") {
      const deadline = effectiveResultDeadlineAt(state, this.deps.config, now);
      if (deadline !== null && deadline > now) {
        recordDispatchHistory(state, now, {
          event: "active_run_wait",
          attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
          retryCount: state.retryCount,
          agentRunIdPresent: typeof state.lastAcceptedTrigger?.runId === "string",
          nextAt: new Date(deadline).toISOString(),
          waitMs: deadline - now,
          waitReason: "result_watchdog"
        }, state.pendingTriggerScope);
        await this.deps.store.save(state);
        await this.deps.store.setAlarm(deadline);
        return {
          status: "awaiting_result",
          nextAt: deadline,
          triggerId: state.pendingTriggerId ?? void 0
        };
      }
      if (state.lastAcceptedTrigger?.runId) {
        const statusPollStartedAt = this.deps.config.agentTimingTelemetryEnabled ? this.now() : void 0;
        const diagnostics = await this.deps.agent.getRunDiagnostics(state.lastAcceptedTrigger.runId, state.lastAcceptedTrigger.triggerUrl);
        const runStatus = diagnostics.status;
        const statusPollDurationMs = statusPollStartedAt === void 0 ? void 0 : boundedAgentTimingMs(this.now() - statusPollStartedAt);
        const statusPollNumber = statusPollStartedAt === void 0 ? void 0 : agentStatusPollCount(
          state,
          state.pendingTriggerId,
          state.dispatchAttempt
        ) + 1;
        recordDispatchHistory(state, now, {
          event: "agent_run_status_checked",
          attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
          retryCount: state.retryCount,
          agentRunIdPresent: true,
          agentRunStatus: runStatus,
          httpStatus: diagnostics.httpStatus,
          errorType: diagnostics.errorType,
          errorCode: diagnostics.errorCode,
          upstreamRequestId: diagnostics.requestId,
          failureDiagnostics: agentRunFailureDiagnostics(diagnostics),
          ...statusPollNumber === void 0 ? {} : { agentStatusPollCount: statusPollNumber },
          ...statusPollDurationMs === void 0 ? {} : { agentStatusPollDurationMs: statusPollDurationMs }
        }, state.pendingTriggerScope);
        this.deps.logger?.info("agent_run_status_checked", { status: runStatus });
        if (runStatus === "completed" || runStatus === "failed") {
          const recovered = await correlatedOperationReport(state, this.deps.config);
          if (recovered?.status === "retryable_read_pending") {
            const lease = state.runWriteLeases.find(item=>item.triggerId===state.pendingTriggerId && item.attempt===state.dispatchAttempt);
            lease.revokedAt ??= now;
            recordDispatchHistory(state,now,{event:"operation_status_recovered",...resultHistoryDetails(recovered),agentRunStatus:runStatus},state.pendingTriggerScope);
            await this.deps.store.save(state);
            return this.reportResult(recovered);
          }
          if (recovered?.status === "complete") {
            recordDispatchHistory(state, now, {event: "operation_status_recovered", ...resultHistoryDetails(recovered),
              agentRunStatus: runStatus, agentRunIdPresent: true, waitReason: "result_watchdog"}, state.pendingTriggerScope);
            state.lastResultReport = {...recovered, recordedAt: new Date(now).toISOString()};
            recordDispatchHistory(state, now, {event: "batch_completed", ...resultHistoryDetails(recovered)}, state.pendingTriggerScope);
            const nextAt = this.finishCurrent(state, now);
            await this.deps.store.save(state);
            if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
            return {status: "complete", triggerId: recovered.triggerId, nextAt};
          }
          const preparationFailure = correlatedPreparationFailureReport(state);
          if (preparationFailure) {
            const lease = state.runWriteLeases.find(item => item.triggerId === state.pendingTriggerId && item.attempt === state.dispatchAttempt);
            lease.revokedAt ??= now;
            state.lastResultReport = {...preparationFailure, recordedAt: new Date(now).toISOString()};
            recordDispatchHistory(state, now, {event: "preparation_failure_reported", ...resultHistoryDetails(preparationFailure),
              failureKind: "permanent", agentRunStatus: runStatus, agentRunIdPresent: true, waitReason: "result_watchdog"}, state.pendingTriggerScope);
            // Preserve attention and release only unrelated queued work. This is
            // terminal reporting, not a new automatic construction-recovery path.
            if (state.pendingTriggerScope?.mode === "new-email-tickets") recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
            markFailure(state, "permanent", now);
            const nextAt = this.finishCurrent(state, now);
            await this.deps.store.save(state);
            if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
            return {status: "terminal_failure", triggerId: preparationFailure.triggerId, nextAt};
          }
          const pendingReadRecovery = schedulePendingFirstReadRecovery(state, this.deps.config, now, diagnostics);
          if (pendingReadRecovery) {
            await this.deps.store.save(state);
            await this.deps.store.setAlarm(pendingReadRecovery.nextAt);
            return pendingReadRecovery;
          }
          const reassessment = await schedulePrewriteReassessment(this,state,now,diagnostics);
          if (reassessment) {
            if (reassessment.stateChanged) return reassessment;
            await this.deps.store.save(state);
            await this.deps.store.setAlarm(reassessment.nextAt);
            return reassessment;
          }
          const startupRecovery = await scheduleStartupRecovery(this,state,now,diagnostics);
          if (startupRecovery) {
            await this.deps.store.save(state);
            await this.deps.store.setAlarm(startupRecovery.nextAt);
            return startupRecovery;
          }
          if (this.deps.config.startupRecoveryEnabled && runStatus === "failed") {
            recordDispatchHistory(state,now,{event:"startup_recovery_blocked",attempt:state.dispatchAttempt,retryCount:state.retryCount,
              agentRunStatus:runStatus,errorCode:diagnostics.errorCode,
              failureDiagnostics:[{stage:"agent_callback",errorCode:diagnostics.errorCode === "run_failed"
                ? "operator_startup_proof_required" : "startup_recovery_ineligible_or_exhausted"}]},state.pendingTriggerScope);
          }
          recordDispatchHistory(state, now, {
            event: "orphan_recovered",
            failureKind: "ambiguous",
            attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
            retryCount: state.retryCount,
            agentRunIdPresent: true,
            agentRunStatus: runStatus,
            failureDiagnostics: missingCallbackDiagnostics("result_callback_missing"),
            waitReason: "result_watchdog"
          }, state.pendingTriggerScope);
          const terminalScope = state.pendingTriggerScope;
          if (terminalScope?.mode === "new-email-tickets" && separationEnabled(this.deps.config)) {
            recordReconciliationNeedsAttention(state, terminalScope, now, state.retryCount);
            refreshQueuedAttentionBlock(state, this.deps.config);
          } else {
            if (terminalScope?.mode === "new-email-tickets") {
              queueCurrentEmailWindow(state, now);
            }
            markFailure(state, "ambiguous", now);
          }
          const nextAt3 = this.finishCurrent(state, now);
          await this.deps.store.save(state);
          if (nextAt3 !== void 0) await this.deps.store.setAlarm(nextAt3);
          return {
            status: nextAt3 === void 0 ? "permanent_failure" : "retry_scheduled",
            nextAt: nextAt3
          };
        }
        const acceptedRunAge = acceptedRunAgeMs(state, now);
        if (recoverStaleAcceptedRun(state, this.deps.config, now, diagnostics)) {
          const nextAt3 = state.pending ? Math.max(state.dueAt ?? now, state.cooldownUntil) : void 0;
          await this.deps.store.save(state);
          if (nextAt3 !== void 0) await this.deps.store.setAlarm(nextAt3);
          this.deps.logger?.warn("stale_agent_run_recovered", {
            status: runStatus,
            ageMs: acceptedRunAge ?? null,
            maxAgeMs: this.deps.config.acceptedRunMaxAgeMs,
            queuedPending: state.queuedPending
          });
          return {
            status: nextAt3 === void 0 ? "permanent_failure" : "retry_scheduled",
            nextAt: nextAt3,
            triggerId: state.pendingTriggerId ?? void 0
          };
        }
        const nextAt2 = now + this.deps.config.resultWatchdogMs;
        recordDispatchHistory(state, now, {
          event: "active_run_wait",
          attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
          retryCount: state.retryCount,
          agentRunIdPresent: true,
          agentRunStatus: runStatus,
          httpStatus: diagnostics.httpStatus,
          errorType: diagnostics.errorType,
          errorCode: diagnostics.errorCode,
          upstreamRequestId: diagnostics.requestId,
          nextAt: new Date(nextAt2).toISOString(),
          waitMs: nextAt2 - now,
          waitReason: "result_watchdog"
        }, state.pendingTriggerScope);
        state.dueAt = nextAt2;
        if (runStatus !== "queued" && runStatus !== "in_progress") {
          markFailure(state, "ambiguous", now, nextAt2);
        }
        await this.deps.store.save(state);
        await this.deps.store.setAlarm(nextAt2);
        return {
          status: "result_overdue",
          nextAt: nextAt2,
          triggerId: state.pendingTriggerId ?? void 0
        };
      }
      const nextAt = now + this.deps.config.resultWatchdogMs;
      recordDispatchHistory(state, now, {
        event: "active_run_wait",
        attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
        retryCount: state.retryCount,
        agentRunIdPresent: false,
        nextAt: new Date(nextAt).toISOString(),
        waitMs: nextAt - now,
        waitReason: "result_watchdog"
      }, state.pendingTriggerScope);
      state.dueAt = nextAt;
      markFailure(state, "ambiguous", now, nextAt);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt);
      return {
        status: "result_overdue",
        nextAt,
        triggerId: state.pendingTriggerId ?? void 0
      };
    }
    const acceleratedRetryAt = targetedReconciliationRetryAt(state, this.deps.config, now);
    if (acceleratedRetryAt !== void 0 && (state.dueAt === null || state.dueAt > acceleratedRetryAt)) {
      state.dueAt = acceleratedRetryAt;
      markFailure(state, "transient", now, acceleratedRetryAt);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
        retryCount: state.retryCount,
        failureKind: "transient",
        failureStage: state.lastResultReport?.metadata?.failureStage,
        nextAt: new Date(acceleratedRetryAt).toISOString(),
        waitMs: acceleratedRetryAt - now,
        waitReason: "bounded_recovery"
      }, state.pendingTriggerScope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(acceleratedRetryAt);
      this.deps.logger?.info("targeted_retry_accelerated", {
        retryCount: state.retryCount,
        failureStage: state.lastResultReport?.metadata?.failureStage ?? null,
        nextAt: new Date(acceleratedRetryAt).toISOString()
      });
      return {
        status: "retry_scheduled",
        nextAt: acceleratedRetryAt,
        triggerId: state.pendingTriggerId ?? void 0
      };
    }
    const dueAt = state.dueAt;
    const queuedWorkDue = state.queuedPending && state.queuedDueAt !== null && state.queuedDueAt <= now;
    if (queuedWorkDue && previousRetryRunNeedsDrain(state) && state.lastAcceptedTrigger?.runId) {
      const diagnostics = await this.deps.agent.getRunDiagnostics(state.lastAcceptedTrigger.runId, state.lastAcceptedTrigger.triggerUrl);
      const failureDiagnostics = agentRunFailureDiagnostics(diagnostics);
      recordDispatchHistory(state, now, {
        event: "agent_run_status_checked",
        attempt: state.dispatchAttempt,
        retryCount: state.retryCount,
        agentRunIdPresent: true,
        agentRunStatus: diagnostics.status,
        httpStatus: diagnostics.httpStatus,
        errorType: diagnostics.errorType,
        errorCode: diagnostics.errorCode,
        upstreamRequestId: diagnostics.requestId,
        failureDiagnostics,
        waitReason: "fresh_queue_drain_check"
      }, state.pendingTriggerScope);
      if ((diagnostics.status === "completed" || diagnostics.status === "failed") &&
          terminalApplyFailureNeedsHumanReconciliation(state.lastResultReport)) {
        recordDispatchHistory(state, now, {
          event: "batch_failed",
          ...resultHistoryDetails(state.lastResultReport),
          failureKind: "ambiguous"
        }, state.pendingTriggerScope);
        recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
        const nextAt = this.finishCurrent(state, now);
        await this.deps.store.save(state);
        if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
        return { status: "terminal_failure", triggerId: state.lastResultReport?.triggerId, nextAt };
      }
      if (diagnostics.status === "completed" || diagnostics.status === "failed") {
        if (parkRetryForDisjointQueue(state, now, this.deps.config)) {
          const nextAt = Math.max(state.dueAt ?? now, state.cooldownUntil);
          state.dueAt = nextAt;
          await this.deps.store.save(state);
          await this.deps.store.setAlarm(nextAt);
          return { status: "fresh_work_promoted", nextAt, triggerId: state.pendingTriggerId ?? void 0 };
        }
      } else {
        const nextAt = now + 15e3;
        recordDispatchHistory(state, now, {
          event: "active_run_wait",
          attempt: state.dispatchAttempt,
          retryCount: state.retryCount,
          agentRunIdPresent: true,
          nextAt: new Date(nextAt).toISOString(),
          waitMs: nextAt - now,
          waitReason: "active_agent_run"
        }, state.pendingTriggerScope);
        await this.deps.store.save(state);
        await this.deps.store.setAlarm(nextAt);
        return { status: "awaiting_result", nextAt, triggerId: state.pendingTriggerId ?? void 0 };
      }
    }
    if (dueAt !== null && dueAt > now) {
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(dueAt);
      return {
        status: state.executionPhase === "retry_wait" ? "retry_scheduled" : "cooldown",
        nextAt: dueAt,
        triggerId: state.pendingTriggerId ?? void 0
      };
    }
    if (previousRetryRunNeedsDrain(state)) {
      const statusPollStartedAt = this.deps.config.agentTimingTelemetryEnabled ? this.now() : void 0;
      const diagnostics = await this.deps.agent.getRunDiagnostics(state.lastAcceptedTrigger.runId, state.lastAcceptedTrigger.triggerUrl);
      const statusPollDurationMs = statusPollStartedAt === void 0 ? void 0 : boundedAgentTimingMs(this.now() - statusPollStartedAt);
      const statusPollNumber = statusPollStartedAt === void 0 ? void 0 : agentStatusPollCount(
        state,
        state.pendingTriggerId,
        state.dispatchAttempt
      ) + 1;
      recordDispatchHistory(state, now, {
        event: "agent_run_status_checked",
        attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
        retryCount: state.retryCount,
        agentRunIdPresent: true,
        agentRunStatus: diagnostics.status,
        httpStatus: diagnostics.httpStatus,
        errorType: diagnostics.errorType,
        errorCode: diagnostics.errorCode,
        upstreamRequestId: diagnostics.requestId,
        failureDiagnostics: agentRunFailureDiagnostics(diagnostics),
        ...statusPollNumber === void 0 ? {} : { agentStatusPollCount: statusPollNumber },
        ...statusPollDurationMs === void 0 ? {} : { agentStatusPollDurationMs: statusPollDurationMs }
      }, state.pendingTriggerScope);
      const acceptedRunAge = acceptedRunAgeMs(state, now);
      // This branch is entered only for a correlated, recorded retry callback.
      // Once its run is terminal, continue the already-approved same-window
      // retry; it is neither a missing callback nor a stale ambiguous run.
      // Active/unknown runs must still drain before any new dispatch.
      const retryRunTerminal = diagnostics.status === "completed" || diagnostics.status === "failed";
      // Migrate a retry persisted by an older version only after its accepted
      // run has drained. A denial is never permission for another dispatch.
      if (retryRunTerminal && terminalApplyFailureNeedsHumanReconciliation(state.lastResultReport)) {
        const triggerId = state.pendingTriggerId;
        recordDispatchHistory(state, now, {
          event: "batch_failed",
          ...resultHistoryDetails(state.lastResultReport),
          failureKind: "ambiguous"
        }, state.pendingTriggerScope);
        recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
        const nextAt = this.finishCurrent(state, now);
        await this.deps.store.save(state);
        if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
        return { status: "terminal_failure", triggerId, nextAt };
      }
      if (!retryRunTerminal && !exhaustedZeroWorkConfiguration(state, this.deps.config) && recoverStaleAcceptedRun(state, this.deps.config, now, diagnostics)) {
        const nextAt = state.pending ? Math.max(state.dueAt ?? now, state.cooldownUntil) : void 0;
        await this.deps.store.save(state);
        if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
        this.deps.logger?.warn("stale_agent_run_recovered", {
          status: diagnostics.status,
          ageMs: acceptedRunAge ?? null,
          maxAgeMs: this.deps.config.acceptedRunMaxAgeMs,
          queuedPending: state.queuedPending
        });
        return {
          status: nextAt === void 0 ? "permanent_failure" : "retry_scheduled",
          nextAt,
          triggerId: state.pendingTriggerId ?? void 0
        };
      }
      if (diagnostics.status !== "completed" && diagnostics.status !== "failed") {
        const nextAt = now + 15e3;
        recordDispatchHistory(state, now, {
          event: "active_run_wait",
          attempt: state.dispatchAttempt > 0 ? state.dispatchAttempt : void 0,
          retryCount: state.retryCount,
          agentRunIdPresent: true,
          agentRunStatus: diagnostics.status,
          httpStatus: diagnostics.httpStatus,
          errorType: diagnostics.errorType,
          errorCode: diagnostics.errorCode,
          upstreamRequestId: diagnostics.requestId,
          nextAt: new Date(nextAt).toISOString(),
          waitMs: nextAt - now,
          waitReason: "active_agent_run"
        }, state.pendingTriggerScope);
        state.dueAt = nextAt;
        if (diagnostics.status !== "queued" && diagnostics.status !== "in_progress") {
          markFailure(state, "ambiguous", now, nextAt);
        }
        await this.deps.store.save(state);
        await this.deps.store.setAlarm(nextAt);
        this.deps.logger?.warn("previous_agent_run_still_active", {
          status: diagnostics.status,
          nextAt: new Date(nextAt).toISOString(),
          retryCount: state.retryCount
        });
        return {
          status: "retry_scheduled",
          nextAt,
          triggerId: state.pendingTriggerId ?? void 0
        };
      }
    }
    if (exhaustedZeroWorkConfiguration(state, this.deps.config)) {
      const scope2 = state.pendingTriggerScope;
      recordDispatchHistory(state, now, {
        event: "batch_failed",
        ...resultHistoryDetails(state.lastResultReport),
        failureKind: "configuration",
        errorCode: "configuration_retry_exhausted",
        retryCount: state.retryCount
      }, scope2);
      appendNeedsAttentionScope(state, scope2);
      state.needsAttentionAt = now;
      state.needsAttentionRetryCount = state.retryCount;
      state.needsAttentionCount = Math.min(Number.MAX_SAFE_INTEGER, state.needsAttentionCount + 1);
      markFailure(state, "configuration", now);
      const nextAt = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
      return { status: "permanent_failure", nextAt };
    }
    makeDueForDispatch(state, now);
    if (state.cooldownUntil > now) {
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(state.cooldownUntil);
      return { status: "cooldown", nextAt: state.cooldownUntil };
    }
    if (state.lifecycleRecoveryRequested && this.deps.graph && missingGraphConfiguration(this.deps.config).length === 0) {
      try {
        state.subscription = await this.deps.graph.recoverLifecycle(
          state.subscription,
          state.lastLifecycleEvent ?? "missed",
          now
        );
        state.lifecycleRecoveryRequested = false;
      } catch {
        markFailure(state, "subscription", now);
      }
    }
    const triggerId = state.pendingTriggerId;
    if (!triggerId) {
      resetPendingDispatch(state);
      await this.deps.store.save(state);
      return { status: "idle" };
    }
    if (!state.pendingTriggerScope) {
      state.pendingTriggerScope = createPendingTriggerScope(state, this.deps.config, now);
      if (!state.pendingTriggerScope) {
        resetPendingDispatch(state);
        await this.deps.store.save(state);
        return { status: "idle" };
      }
      await this.deps.store.save(state);
    }
    const scope = state.pendingTriggerScope;
    // Old persisted scopes and attention tails can have an empty/reversed
    // interval. Such a scope contains no approved work and must never reach
    // the Agent or enter its retry loop. Preserve the independent queued tail.
    if (scope.mode === "new-email-tickets" && finiteScopeBounds(scope) === null) {
      recordDispatchHistory(state, now, {
        event: "batch_failed", failureKind: "configuration", errorCode: "invalid_created_window",
        failureDiagnostics: [{stage: "bounded_query", errorType: "configuration", errorCode: "invalid_created_window"}]
      }, scope);
      markFailure(state, "configuration", now);
      const nextAt = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
      return {status: "terminal_failure", triggerId, nextAt};
    }
    // A held startup retry may have been promoted into pending_dispatch after
    // fresh work. Its original deadline still applies immediately before POST.
    const startupLease = [...state.runWriteLeases].reverse().find(lease => lease.triggerId === triggerId);
    if (startupLease?.readFailureDeadlineAt && startupLease.readFailureDeadlineAt <= now) {
      return await this.stopAutomaticRetry(state,{triggerId,attempt:state.dispatchAttempt,status:"terminal_failure",
        metadata:{failureStage:"bounded_query",failureDiagnostics:[{stage:"bounded_query",errorCode:"terminal_read_recovery_expired"}]}},now);
    }
    if (startupLease?.startupRetryCount > 0 && startupLease.startupDeadlineAt <= now) {
      return await this.stopAutomaticRetry(state,{triggerId,attempt:state.dispatchAttempt,status:"terminal_failure",
        metadata:{failureStage:"agent_callback",failureDiagnostics:[{stage:"agent_callback",errorCode:"startup_recovery_deadline_expired"}]}},now);
    }
    const pendingReadWait = await waitForPendingRead(this, state, now);
    if (pendingReadWait) return pendingReadWait;
    const checked = await checkBeforeDispatch(this, state, now);
    if (checked) return checked;
    now = this.now();
    state.queueCheckOnly = false;
    state.queueCheckBypass = false;
    const dispatchAttempt = state.dispatchAttempt + 1;
    const dispatchWasQueued = state.pendingDispatchWasQueued === true;
    const dispatchWaitReason = queuedDispatchWaitReason(state, dispatchWasQueued);
    recordDispatchHistory(state, now, {
      event: "dispatch_started",
      attempt: dispatchAttempt,
      retryCount: state.retryCount,
      waitMs: state.pendingNotificationWindowStartedAt === null ? void 0 : Math.max(0, now - state.pendingNotificationWindowStartedAt),
      scheduledAt: scheduledAt === void 0 ? void 0 : new Date(scheduledAt).toISOString(),
      alarmLatenessMs: scheduledAt === void 0 ? void 0 : Math.max(0, now - scheduledAt),
      waitReason: dispatchWaitReason
    }, scope);
    state.pendingDispatchWasQueued = false;
    state.pendingDispatchWaitReason = null;
    await this.deps.store.save(state);
    this.deps.logger?.info("triage_dispatch_started", {
      scopeMode: scope.mode,
      dispatchAttempt,
      notificationToDispatchMs: state.pendingNotificationWindowStartedAt === null ? null : Math.max(0, now - state.pendingNotificationWindowStartedAt),
      queuedNotificationToDispatchMs: state.queuedNotificationWindowStartedAt === null ? null : Math.max(0, now - state.queuedNotificationWindowStartedAt),
      createdFrom: scope.mode === "new-email-tickets" ? scope.createdFrom : null,
      createdTo: scope.mode === "new-email-tickets" ? scope.createdTo : null
    });
    const attempt = await this.deps.agent.trigger(
      triggerId,
      scope,
      dispatchAttempt,
      this.deps.config.resultCallbackEnabled,
      (()=>{const lease=[...state.runWriteLeases].reverse().find(item=>item.triggerId===triggerId);
        return lease?.prewriteReassessmentCount ? {generation:lease.prewriteReassessmentCount} : undefined;})()
    );
    return this.recordAttempt(state, attempt, triggerId, scope, dispatchAttempt, now);
  }
  async reportResult(report) {
    if (!this.deps.config.resultCallbackEnabled) return { status: "callback_disabled" };
    const now = this.now();
    const state = normalizeState(await this.deps.store.load());
    const last = state.lastResultReport;
    if (last?.triggerId === report.triggerId && last.attempt === report.attempt && last.status === report.status) {
      return {
        status: "duplicate",
        triggerId: report.triggerId,
        nextAt: state.dueAt ?? void 0
      };
    }
    if (!state.pending || state.executionPhase !== "awaiting_result" || state.pendingTriggerId !== report.triggerId || state.dispatchAttempt !== report.attempt) {
      return { status: "stale_or_unauthorized" };
    }
    let effectiveReport = report;
    const authoritative = await correlatedOperationReport(state, this.deps.config, report);
    if (authoritative) {
      recordDispatchHistory(state, now, {event: "operation_status_recovered", ...resultHistoryDetails(authoritative)}, state.pendingTriggerScope);
      report = authoritative;
      effectiveReport = authoritative;
    }
    const queryConflict = completedQueryCallbackConflict(state, report, now);
    if (queryConflict) {
      recordDispatchHistory(state, now, {event: "result_callback_rejected", attempt: report.attempt,
        failureDiagnostics: [{stage: "bounded_query", errorCode: "query_already_completed"}]}, state.pendingTriggerScope);
      await this.deps.store.save(state);
      return queryConflict;
    }
    if (report.status !== "complete" && state.lastAcceptedTrigger?.runId) {
      const diagnostics = await this.deps.agent.getRunDiagnostics(state.lastAcceptedTrigger.runId, state.lastAcceptedTrigger.triggerUrl);
      if (["retryable_read_pending", "retryable_rate_limit"].includes(report.status) && report.metadata?.failureStage === "bounded_query") {
        // The query observer can finish while the provider lookup is in flight.
        // Recheck durable state before committing an older pending callback.
        const latest = normalizeState(await this.deps.store.load());
        if (!latest.pending || latest.executionPhase !== "awaiting_result" || latest.pendingTriggerId !== report.triggerId ||
            latest.dispatchAttempt !== report.attempt) return {status: "stale_or_unauthorized"};
        const conflict = completedQueryCallbackConflict(latest, report, this.now());
        if (conflict) {
          recordDispatchHistory(latest, this.now(), {event: "result_callback_rejected", attempt: report.attempt,
            failureDiagnostics: [{stage: "bounded_query", errorCode: "query_already_completed"}]}, latest.pendingTriggerScope);
          await this.deps.store.save(latest);
          return conflict;
        }
      }
      const runFailureDiagnostics = report.status === "terminal_failure" ? agentRunFailureDiagnostics(diagnostics) : [];
      if (runFailureDiagnostics.length > 0) {
        effectiveReport = {
          ...report,
          metadata: {
            ...report.metadata ?? {},
            failureDiagnostics: [
              ...report.metadata?.failureDiagnostics ?? [],
              ...runFailureDiagnostics
            ].slice(0, 32)
          }
        };
      }
      recordDispatchHistory(state, now, {
        event: "agent_run_status_checked",
        attempt: report.attempt,
        retryCount: state.retryCount,
        agentRunIdPresent: true,
        agentRunStatus: diagnostics.status,
        httpStatus: diagnostics.httpStatus,
        errorType: diagnostics.errorType,
        errorCode: diagnostics.errorCode,
        upstreamRequestId: diagnostics.requestId,
        failureDiagnostics: runFailureDiagnostics,
        waitReason: "callback_drain_check"
      }, state.pendingTriggerScope);
      this.deps.logger?.info("agent_callback_run_diagnostics", {
        status: diagnostics.status,
        errorType: diagnostics.errorType ?? null,
        errorCode: diagnostics.errorCode ?? null,
        errorMessagePresent: diagnostics.errorMessage !== void 0,
        requestIdPresent: diagnostics.requestId !== void 0
      });
    }
    effectiveReport = enrichReportDiagnostics(effectiveReport);
    if (effectiveReport.metadata?.ticketOutcomes !== void 0) {
      state.pendingTicketOutcomes = effectiveReport.metadata.ticketOutcomes;
    }
    const agentResultTiming = agentResultTimingHistoryDetails(
      state,
      this.deps.config,
      report.triggerId,
      report.attempt,
      now
    );
    state.lastResultReport = {
      ...effectiveReport,
      recordedAt: new Date(now).toISOString()
    };
    recordDispatchHistory(state, now, {
      event: "result_callback_received",
      ...resultHistoryDetails(effectiveReport, clientFailureDetails(state, effectiveReport)),
      ...agentResultTiming
    }, state.pendingTriggerScope);
    const staleBroadScope = this.deps.config.scopeMode === "new-email-tickets" && state.pendingTriggerScope?.mode === "full-new-calls";
    const firstEmptyTargetedQuery = !state.emptyTargetedRecoveryPending && this.deps.config.fastTargetedModeEnabled && state.pendingTriggerScope?.mode === "new-email-tickets" && state.pendingTriggerScope.targetTicketNumbers === void 0 && isEmptyTargetedQueryCompletion(report);
    const settledEmptyTargetedRetry = !firstEmptyTargetedQuery && (state.retryCount > 0 || state.emptyTargetedRecoveryPending) && this.deps.config.scopeMode === "new-email-tickets" && state.pendingTriggerScope?.mode === "new-email-tickets" && isEmptyTargetedQueryCompletion(report);
    const continuationDisposition = operationContinuationDisposition(effectiveReport);
    const terminalReadRecovery = await scheduleTerminalReadRecovery(this,state,effectiveReport,now);
    if (terminalReadRecovery) return terminalReadRecovery;
    if (continuationDisposition === "terminal_failure" ||
        report.status !== "complete" && state.retryCount >= this.deps.config.resultMaxRetries) {
      return await this.stopAutomaticRetry(state, effectiveReport, now);
    }
    if (report.status === "complete" && continuationDisposition === "human_reconciliation") {
      recordDispatchHistory(state, now, {
        event: "batch_failed",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "ambiguous"
      }, state.pendingTriggerScope);
      if (state.pendingTriggerScope !== null) recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
      markFailure(state, "ambiguous", now);
      const nextAt2 = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return { status: "terminal_failure", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    if (report.status === "complete" && (firstEmptyTargetedQuery || !completionReportIsConsistent(report)) && !settledEmptyTargetedRetry) {
      if (firstEmptyTargetedQuery) {
        const targetedScope = state.pendingTriggerScope;
        if (targetedScope?.mode === "new-email-tickets") {
          const currentEnd = Date.parse(targetedScope.createdTo);
          if (Number.isFinite(currentEnd) && currentEnd <= now) {
            const extendedEnd = now + this.deps.config.fastIngestionGraceMs;
            targetedScope.createdTo = new Date(
              Math.max(currentEnd, extendedEnd)
            ).toISOString();
            state.pendingNotificationWindowEndedAt = Math.max(
              state.pendingNotificationWindowEndedAt ?? currentEnd,
              extendedEnd
            );
          }
        }
        widenTargetedEmailScopeForRecovery(state, this.deps.config);
      }
      if (state.retryCount >= this.deps.config.resultMaxRetries) {
        recordDispatchHistory(state, now, {
          event: "batch_failed",
          ...resultHistoryDetails(effectiveReport),
          failureKind: "permanent"
        }, state.pendingTriggerScope);
        markFailure(state, "permanent", now);
        const nextAt3 = this.finishCurrent(state, now);
        await this.deps.store.save(state);
        if (nextAt3 !== void 0) await this.deps.store.setAlarm(nextAt3);
        return { status: "terminal_failure", triggerId: report.triggerId, nextAt: nextAt3 };
      }
      if (firstEmptyTargetedQuery) {
        state.emptyTargetedRecoveryPending = true;
      }
      state.retryCount += 1;
      const nextAt2 = now + retryDelayMs(state.retryCount);
      state.executionPhase = "retry_wait";
      state.resultDeadlineAt = null;
      state.dueAt = nextAt2;
      markFailure(state, "transient", now, nextAt2);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "transient",
        nextAt: new Date(nextAt2).toISOString(),
        waitMs: nextAt2 - now,
        waitReason: "bounded_recovery"
      }, state.pendingTriggerScope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt2);
      return { status: "retry_scheduled", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    if (report.status === "complete") {
      recordDispatchHistory(state, now, {
        event: "batch_completed",
        ...resultHistoryDetails(effectiveReport),
        ...agentResultTiming
      }, state.pendingTriggerScope);
      const nextAt2 = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return { status: "complete", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    const mixedValidation = effectiveReport.status==="terminal_failure" && effectiveReport.metadata?.failureStage==="triage_apply" &&
      state.runWriteLeases.some(l=>l.triggerId===report.triggerId && l.attempt===report.attempt && l.preparationObservation?.partition);
    const verified = mixedValidation && unattemptedValidationMembers(state,this.deps.config,effectiveReport,now);
    if (mixedValidation || terminalApplyFailureNeedsHumanReconciliation(effectiveReport)) {
      recordDispatchHistory(state, now, {
        event: "batch_failed",
        ...resultHistoryDetails(effectiveReport,verified ? verified.eligible.map(itemKey=>({
          stage:"preparationValidation",errorCode:"validated_without_apply",itemKey
        })) : []),
        failureKind: verified ? "permanent" : "ambiguous"
      }, state.pendingTriggerScope);
      if (state.pendingTriggerScope !== null) {
        recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
      }
      if (verified) {
        // Revoke this attempt atomically with parking the failed window.
        // The existing one-shot, leave-only review owns any future dispatch.
        verified.lease.revokedAt=now;
        verified.lease.validationRecovery={revokedAt:now, invocationId:verified.lease.preparationObservation.invocationId,
          eligible:verified.eligible};
      }
      markFailure(state, verified ? "permanent" : "ambiguous", now);
      const nextAt2 = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return { status: "terminal_failure", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    const retryableTargetedConfiguration = report.status === "terminal_failure" && this.deps.config.scopeMode === "new-email-tickets" && state.pendingTriggerScope?.mode === "new-email-tickets" && report.metadata?.failureStage === "configuration";
    if (retryableTargetedConfiguration) {
      if (state.retryCount < this.deps.config.resultMaxRetries) {
        state.retryCount += 1;
      }
      const nextAt2 = now + targetedConfigurationRetryDelayMs(state.retryCount);
      state.executionPhase = "retry_wait";
      state.resultDeadlineAt = null;
      state.dueAt = nextAt2;
      markFailure(state, "transient", now, nextAt2);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "transient",
        nextAt: new Date(nextAt2).toISOString(),
        waitMs: nextAt2 - now,
        waitReason: "callback_retry"
      }, state.pendingTriggerScope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt2);
      if (state.retryCount >= this.deps.config.resultMaxRetries) {
        this.deps.logger?.warn("targeted_configuration_retry_cap_reached", {
          retryCount: state.retryCount,
          nextAt: new Date(nextAt2).toISOString(),
          queuedPending: state.queuedPending
        });
      }
      return { status: "retry_scheduled", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    const queryLease = state.runWriteLeases.find(lease => lease.triggerId === report.triggerId && lease.attempt === report.attempt);
    const retryableEmptyTargetedQuery = report.status === "terminal_failure" && queryLease?.queryCompleted === true &&
      Array.isArray(queryLease.queryTicketNumbers) && queryLease.queryTicketNumbers.length === 0 && queryLease.queryInvocationId &&
      !effectiveReport.metadata?.failureDiagnostics?.length && !effectiveReport.metadata?.mcpExecution?.failureDiagnostics?.length &&
      !state.emptyTargetedRecoveryPending && this.deps.config.fastTargetedModeEnabled && state.pendingTriggerScope?.mode === "new-email-tickets" &&
      !state.pendingTriggerScope.targetTicketNumbers && report.metadata?.failureStage === "bounded_query" && (report.metadata.ticketsConsidered ?? 0) === 0 && (report.metadata.ticketsCompleted ?? 0) === 0 && (report.metadata.ticketsDeferred ?? 0) === 0;
    if (retryableEmptyTargetedQuery) {
      widenTargetedEmailScopeForRecovery(state, this.deps.config);
      state.emptyTargetedRecoveryPending = true;
      state.retryCount += 1;
      const nextAt2 = now + retryDelayMs(state.retryCount);
      state.executionPhase = "retry_wait";
      state.resultDeadlineAt = null;
      state.dueAt = nextAt2;
      markFailure(state, "transient", now, nextAt2);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "transient",
        nextAt: new Date(nextAt2).toISOString(),
        waitMs: nextAt2 - now,
        waitReason: "bounded_recovery"
      }, state.pendingTriggerScope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt2);
      return { status: "retry_scheduled", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    const unfinishedTargetedWork = hasUnfinishedTargetedWork(report);
    if (unfinishedTargetedWork) {
      if (state.retryCount < this.deps.config.resultMaxRetries) {
        state.retryCount += 1;
      }
      const retryDelay = this.deps.config.scopeMode === "new-email-tickets" && state.pendingTriggerScope?.mode === "new-email-tickets" ? targetedReconciliationRetryDelayMs(Math.max(1, state.retryCount)) : retryDelayMs(Math.max(1, state.retryCount));
      const nextAt2 = now + retryDelay;
      state.executionPhase = "retry_wait";
      state.resultDeadlineAt = null;
      state.dueAt = nextAt2;
      markFailure(state, "transient", now, nextAt2);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "transient",
        nextAt: new Date(nextAt2).toISOString(),
        waitMs: nextAt2 - now,
        waitReason: "bounded_recovery"
      }, state.pendingTriggerScope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt2);
      if (state.retryCount >= this.deps.config.resultMaxRetries) {
        this.deps.logger?.warn("targeted_incomplete_retry_cap_reached", {
          retryCount: state.retryCount,
          nextAt: new Date(nextAt2).toISOString(),
          failureStage: report.metadata?.failureStage ?? null,
          queuedPending: state.queuedPending
        });
      }
      return { status: "retry_scheduled", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    if (report.status === "terminal_failure") {
      recordDispatchHistory(state, now, {
        event: "batch_failed",
        ...resultHistoryDetails(effectiveReport),
        failureKind: continuationDisposition === "human_reconciliation" ? "ambiguous" : "permanent"
      }, state.pendingTriggerScope);
      const failureKind = continuationDisposition === "human_reconciliation" ? "ambiguous" : "permanent";
      if (continuationDisposition === "human_reconciliation" && state.pendingTriggerScope !== null) {
        recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
      }
      markFailure(state, failureKind, now);
      const nextAt2 = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return { status: "terminal_failure", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    if (staleBroadScope) {
      recordDispatchHistory(state, now, {
        event: "batch_failed",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "transient"
      }, state.pendingTriggerScope);
      markFailure(state, "transient", now);
      const nextAt2 = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return {
        status: nextAt2 === void 0 ? "terminal_failure" : "retry_scheduled",
        triggerId: report.triggerId,
        nextAt: nextAt2
      };
    }
    if (state.retryCount >= this.deps.config.resultMaxRetries) {
      if (report.status === "retryable_rate_limit" && this.deps.config.scopeMode === "new-email-tickets" && state.pendingTriggerScope?.mode === "new-email-tickets") {
        const requestedRetryMs2 = report.retryAfterSeconds === void 0 ? void 0 : Math.max(1e3, report.retryAfterSeconds * 1e3);
        const delayMs2 = requestedRetryMs2 === void 0 ? retryDelayMs(this.deps.config.resultMaxRetries) : Math.min(requestedRetryMs2, this.deps.config.resultMaxRetryAfterMs);
        setSharedRateLimitGate(state, this.deps.config, effectiveReport, now, delayMs2);
        const nextAt3 = Math.max(now + delayMs2, state.sharedRateLimitUntil ?? 0);
        state.executionPhase = "retry_wait";
        state.resultDeadlineAt = null;
        state.dueAt = nextAt3;
        markFailure(state, "transient", now, nextAt3);
        recordDispatchHistory(state, now, {
          event: "retry_scheduled",
          ...resultHistoryDetails(effectiveReport),
          failureKind: "transient",
          nextAt: new Date(nextAt3).toISOString(),
          waitMs: nextAt3 - now,
          waitReason: "callback_retry"
        }, state.pendingTriggerScope);
        await this.deps.store.save(state);
        await this.deps.store.setAlarm(nextAt3);
        this.deps.logger?.warn("targeted_rate_limit_retry_cap_reached", {
          retryCount: state.retryCount,
          nextAt: new Date(nextAt3).toISOString(),
          queuedPending: state.queuedPending,
          retryAfterSeconds: report.retryAfterSeconds ?? null
        });
        return { status: "retry_scheduled", triggerId: report.triggerId, nextAt: nextAt3 };
      }
      recordDispatchHistory(state, now, {
        event: "batch_failed",
        ...resultHistoryDetails(effectiveReport),
        failureKind: "permanent"
      }, state.pendingTriggerScope);
      markFailure(state, "permanent", now);
      const nextAt2 = this.finishCurrent(state, now);
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return { status: "terminal_failure", triggerId: report.triggerId, nextAt: nextAt2 };
    }
    state.retryCount += 1;
    const requestedRetryMs = report.retryAfterSeconds === void 0 ? void 0 : Math.max(1e3, report.retryAfterSeconds * 1e3);
    const delayMs = requestedRetryMs === void 0 ? retryDelayMs(state.retryCount) : Math.min(requestedRetryMs, this.deps.config.resultMaxRetryAfterMs);
    setSharedRateLimitGate(state, this.deps.config, effectiveReport, now, delayMs);
    const nextAt = Math.max(now + delayMs, state.sharedRateLimitUntil ?? 0);
    state.executionPhase = "retry_wait";
    state.resultDeadlineAt = null;
    state.dueAt = nextAt;
    markFailure(state, "transient", now, nextAt);
    recordDispatchHistory(state, now, {
      event: "retry_scheduled",
      ...resultHistoryDetails(effectiveReport),
      failureKind: "transient",
      nextAt: new Date(nextAt).toISOString(),
      waitMs: nextAt - now,
      waitReason: "callback_retry"
    }, state.pendingTriggerScope);
    await this.deps.store.save(state);
    await this.deps.store.setAlarm(nextAt);
    return { status: "retry_scheduled", triggerId: report.triggerId, nextAt };
  }
  async stopAutomaticRetry(state, report, now) {
    report = report ?? { triggerId: state.pendingTriggerId, attempt: state.dispatchAttempt, status: "terminal_failure", metadata: { failureStage: "configuration" } };
    recordDispatchHistory(state, now, {
      event: "batch_failed", ...resultHistoryDetails(report), failureKind: "permanent"
    }, state.pendingTriggerScope);
    if (state.pendingTriggerScope !== null) {
      recordReconciliationNeedsAttention(state, state.pendingTriggerScope, now, state.retryCount);
    }
    markFailure(state, "permanent", now);
    const nextAt = this.finishCurrent(state, now);
    await this.deps.store.save(state);
    if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
    return { status: "terminal_failure", triggerId: report?.triggerId, nextAt };
  }
  finishCurrent(state, now) {
    resetPendingDispatch(state);
    clearExpiredSharedRateLimit(state, now);
    if (sharedRateLimitActive(state, now)) {
      return nextScheduledAt(state, now, this.deps.config);
    }
    // A stream of disjoint new notifications must not starve a due retry.
    if (promoteOverdueHold(state, now)) {
      state.dueAt = Math.max(now, state.cooldownUntil);
      return state.dueAt;
    }
    if (state.queuedPending && (state.queuedDueAt === null || state.queuedDueAt <= now) &&
        promoteQueuedDispatchSafely(state, now, this.deps.config)) {
      const nextAt = Math.max(state.dueAt ?? now, state.cooldownUntil);
      state.dueAt = nextAt;
      return nextAt;
    }
    const unavailableDueAt = state.unavailableRetryWindow?.dueAt ?? null;
    if (unavailableDueAt !== null && unavailableDueAt <= now) {
      promoteUnavailableRetryDispatchSafely(state, now, this.deps.config);
    } else if (state.reconciliationHold !== null && state.reconciliationHold.dueAt <= now) {
      promoteReconciliationHold(state, now);
    } else if (state.queuedPending && (state.queuedDueAt === null || state.queuedDueAt <= now ||
        canReserveIngestingMail(state, this.deps.config))) {
      if (!promoteQueuedDispatchSafely(state, now, this.deps.config)) {
        return nextScheduledAt(state, now, this.deps.config);
      }
    } else {
      return nextScheduledAt(state, now, this.deps.config);
    }
    const nextAt = Math.max(state.dueAt ?? now, state.cooldownUntil);
    state.dueAt = nextAt;
    return nextAt;
  }
  async recordAttempt(state, attempt, triggerId, scope, dispatchAttempt, now) {
    if (attempt.kind === "accepted") {
      recordDispatchHistory(state, now, {
        event: "agent_accepted",
        batchSequence: batchSequenceFromTriggerId(triggerId),
        scopeMode: scope.mode,
        attempt: dispatchAttempt,
        retryCount: state.retryCount,
        agentRunIdPresent: attempt.runId !== void 0
      }, scope);
      let nextAt2;
      if (this.deps.config.resultCallbackEnabled) {
        nextAt2 = markAcceptedAwaitingResult(
          state,
          now,
          { triggerId, attempt: dispatchAttempt, scopeMode: scope.mode, ...attempt },
          this.deps.config.cooldownMs,
          this.deps.config.resultWatchdogMs
        );
      } else {
        markAccepted(
          state,
          now,
          { triggerId, scopeMode: scope.mode, ...attempt },
          this.deps.config.cooldownMs
        );
      }
      ensureAcceptedWriteLease(state, this.deps.config);
      const acceptedLease = state.runWriteLeases.find(lease => lease.triggerId === triggerId && lease.attempt === dispatchAttempt);
      if (acceptedLease && this.deps.config.startupRecoveryEnabled) {
        acceptedLease.startGuardProtocol = RUN_START_PROTOCOL;
        acceptedLease.startupDeadlineAt ??= now + 600_000;
        acceptedLease.startupRetryCount ??= 0;
      }
      await this.deps.store.save(state);
      if (nextAt2 !== void 0) await this.deps.store.setAlarm(nextAt2);
      return { status: "accepted", triggerId, nextAt: nextAt2 };
    }
    if (attempt.kind === "configuration" && attempt.channelUnavailable && scope.mode === "new-email-tickets") {
      const failureDiagnostics = agentTriggerFailureDiagnostics(attempt);
      recordDispatchHistory(state, now, {
        event: "agent_trigger_failed",
        batchSequence: batchSequenceFromTriggerId(triggerId),
        scopeMode: scope.mode,
        attempt: dispatchAttempt,
        retryCount: state.retryCount,
        failureKind: "configuration",
        httpStatus: attempt.httpStatus,
        errorType: attempt.errorType,
        errorCode: attempt.errorCode,
        retryAfterSeconds: attempt.retryAfterSeconds,
        upstreamRequestId: attempt.requestId,
        failureDiagnostics
      }, scope);
      const priorRetryCount = state.retryCount;
      const nextUnavailableRetryCount = Math.min(
        this.deps.config.resultMaxRetries,
        priorRetryCount + 1
      );
      if (nextUnavailableRetryCount >= this.deps.config.resultMaxRetries && state.pendingNotificationWindowStartedAt !== null) {
        recordUnavailableNeedsAttention(
          state,
          scope,
          now,
          nextUnavailableRetryCount,
          separationEnabled(this.deps.config)
        );
        recordDispatchHistory(state, now, {
          event: "batch_failed",
          batchSequence: batchSequenceFromTriggerId(triggerId),
          scopeMode: scope.mode,
          attempt: dispatchAttempt,
          retryCount: nextUnavailableRetryCount,
          failureKind: "configuration",
          httpStatus: attempt.httpStatus,
          errorType: attempt.errorType,
          errorCode: attempt.errorCode,
          retryAfterSeconds: attempt.retryAfterSeconds,
          upstreamRequestId: attempt.requestId,
          failureDiagnostics
        }, scope);
        const nextAt3 = nextDeferredAt(state, this.deps.config);
        await this.deps.store.save(state);
        if (nextAt3 !== void 0) await this.deps.store.setAlarm(nextAt3);
        this.deps.logger?.warn("agent_trigger_channel_unavailable_needs_attention", {
          retryCount: nextUnavailableRetryCount,
          queuedPending: state.queuedPending,
          unavailableRetryPending: state.unavailableRetryWindow !== null,
          nextAt: nextAt3 === void 0 ? null : new Date(nextAt3).toISOString()
        });
        return { status: "configuration", triggerId, nextAt: nextAt3 };
      }
      const nextAt2 = releaseUnavailableTargetedWindow(
        state,
        this.deps.config,
        now,
        attempt.retryAfterSeconds
      );
      if (nextAt2 !== void 0) {
        recordDispatchHistory(state, now, {
          event: "retry_scheduled",
          batchSequence: batchSequenceFromTriggerId(triggerId),
          scopeMode: scope.mode,
          attempt: dispatchAttempt,
          retryCount: nextUnavailableRetryCount,
          failureKind: "configuration",
          retryAfterSeconds: attempt.retryAfterSeconds,
          nextAt: new Date(nextAt2).toISOString(),
          waitMs: nextAt2 - now,
          waitReason: "transport_retry",
          failureDiagnostics
        }, scope);
        await this.deps.store.save(state);
        await this.deps.store.setAlarm(nextAt2);
        this.deps.logger?.warn("agent_trigger_channel_unavailable_requeued", {
          nextAt: new Date(nextAt2).toISOString(),
          queuedPending: state.queuedPending,
          unavailableRetryPending: state.unavailableRetryWindow !== null
        });
        return { status: "configuration", triggerId, nextAt: nextAt2 };
      }
    }
    if (attempt.kind === "authentication" || attempt.kind === "configuration") {
      if (state.retryCount >= this.deps.config.resultMaxRetries) return await this.stopAutomaticRetry(state, null, now);
      state.retryCount += 1;
      const nextAt2 = now + 15 * 60 * 1e3;
      recordDispatchHistory(state, now, {
        event: "agent_trigger_failed",
        batchSequence: batchSequenceFromTriggerId(triggerId),
        scopeMode: scope.mode,
        attempt: dispatchAttempt,
        retryCount: state.retryCount,
        failureKind: attempt.kind,
        httpStatus: attempt.httpStatus,
        errorType: attempt.errorType,
        errorCode: attempt.errorCode,
        retryAfterSeconds: attempt.retryAfterSeconds,
        upstreamRequestId: attempt.requestId,
        failureDiagnostics: agentTriggerFailureDiagnostics(attempt)
      }, scope);
      state.executionPhase = "retry_wait";
      state.resultDeadlineAt = null;
      state.dueAt = nextAt2;
      markFailure(state, attempt.kind, now, nextAt2);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        batchSequence: batchSequenceFromTriggerId(triggerId),
        scopeMode: scope.mode,
        attempt: dispatchAttempt,
        retryCount: state.retryCount,
        failureKind: attempt.kind,
        nextAt: new Date(nextAt2).toISOString(),
        waitMs: nextAt2 - now,
        waitReason: "transport_retry",
        failureDiagnostics: agentTriggerFailureDiagnostics(attempt)
      }, scope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt2);
      return {
        status: attempt.kind === "authentication" ? "authentication_required" : "configuration",
        triggerId,
        nextAt: nextAt2
      };
    }
    if (attempt.kind === "transient" || attempt.kind === "ambiguous") {
      if (state.retryCount >= this.deps.config.resultMaxRetries) {
        return await this.stopAutomaticRetry(state, null, now);
      }
      const nextRetryCount = Math.min(
        this.deps.config.resultMaxRetries,
        state.retryCount + 1
      );
      state.retryCount = nextRetryCount;
      const nextAt2 = now + transportRetryDelayMs(
        this.deps.config,
        state.retryCount,
        attempt.retryAfterSeconds
      );
      recordDispatchHistory(state, now, {
        event: "agent_trigger_failed",
        batchSequence: batchSequenceFromTriggerId(triggerId),
        scopeMode: scope.mode,
        attempt: dispatchAttempt,
        retryCount: state.retryCount,
        failureKind: attempt.kind,
        httpStatus: attempt.httpStatus,
        errorType: attempt.errorType,
        errorCode: attempt.errorCode,
        retryAfterSeconds: attempt.retryAfterSeconds,
        upstreamRequestId: attempt.requestId,
        failureDiagnostics: agentTriggerFailureDiagnostics(attempt)
      }, scope);
      state.executionPhase = "retry_wait";
      state.dueAt = nextAt2;
      markFailure(state, attempt.kind, now, nextAt2);
      recordDispatchHistory(state, now, {
        event: "retry_scheduled",
        batchSequence: batchSequenceFromTriggerId(triggerId),
        scopeMode: scope.mode,
        attempt: dispatchAttempt,
        retryCount: state.retryCount,
        failureKind: attempt.kind,
        retryAfterSeconds: attempt.retryAfterSeconds,
        nextAt: new Date(nextAt2).toISOString(),
        waitMs: nextAt2 - now,
        waitReason: "transport_retry",
        failureDiagnostics: agentTriggerFailureDiagnostics(attempt)
      }, scope);
      await this.deps.store.save(state);
      await this.deps.store.setAlarm(nextAt2);
      return { status: "retry_scheduled", nextAt: nextAt2, triggerId };
    }
    recordDispatchHistory(state, now, {
      event: "agent_trigger_failed",
      batchSequence: batchSequenceFromTriggerId(triggerId),
      scopeMode: scope.mode,
      attempt: dispatchAttempt,
      retryCount: state.retryCount,
      failureKind: "permanent",
      httpStatus: attempt.httpStatus,
      errorType: attempt.errorType,
      errorCode: attempt.errorCode,
      upstreamRequestId: attempt.requestId,
      failureDiagnostics: agentTriggerFailureDiagnostics(attempt)
    }, scope);
    recordDispatchHistory(state, now, {
      event: "batch_failed",
      batchSequence: batchSequenceFromTriggerId(triggerId),
      scopeMode: scope.mode,
      attempt: dispatchAttempt,
      retryCount: state.retryCount,
      failureKind: "permanent",
      failureDiagnostics: agentTriggerFailureDiagnostics(attempt)
    }, scope);
    markFailure(state, "permanent", now);
    const nextAt = this.finishCurrent(state, now);
    await this.deps.store.save(state);
    if (nextAt !== void 0) await this.deps.store.setAlarm(nextAt);
    return { status: "permanent_failure", triggerId, nextAt };
  }
};

// src/mcp.ts
var MCP_PROTOCOL_VERSION = "2025-06-18";
var TOOL_NAME = "triage_result_report";
var APPLY_INTENT_TOOL_NAME = "triage_apply_intent_report";
var TRIGGER_ID_PATTERN = /^triage-\d+-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
var SAFE_REFERENCE_PATTERN2 = /^[A-Za-z0-9._:-]{1,128}$/;
var PRIVATE_CAPTURE_SECRET_KEY_PATTERN = /(authorization|bearer|api[_-]?(?:key|token)|access[_-]?token|refresh[_-]?token|client[_-]?secret|private[_-]?key|password|secret)/i;
var PRIVATE_CAPTURE_SECRET_VALUE_PATTERN = /\b(?:Bearer\s+[A-Za-z0-9._~+/=-]{16,}|sk-[A-Za-z0-9]{20,})\b/i;
var RESULT_STATUSES = /* @__PURE__ */ new Set([
  "complete",
  "retryable_rate_limit",
  "retryable_read_pending",
  "terminal_failure"
]);
var FAILURE_STAGES = /* @__PURE__ */ new Set([
  "bounded_query",
  "evidence_recovery",
  "triage_apply",
  "operation_continuation",
  "configuration"
]);
function isRecord5(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord5, "isRecord");
function validId(value) {
  return value === null || typeof value === "string" || typeof value === "number";
}
__name(validId, "validId");
function rpcResult(id, result) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
__name(rpcResult, "rpcResult");
function rpcError(id, code, message, status = 200) {
  return new Response(JSON.stringify({
    jsonrpc: "2.0",
    id,
    error: { code, message }
  }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
__name(rpcError, "rpcError");
function keysAreBounded2(value, allowed) {
  const allowedSet = new Set(allowed);
  return Object.keys(value).every((key) => allowedSet.has(key));
}
__name(keysAreBounded2, "keysAreBounded");
function parseSafeInteger(value, maximum) {
  if (value === void 0) return void 0;
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= maximum ? Number(value) : null;
}
__name(parseSafeInteger, "parseSafeInteger");
function parseSafeMetadata(value) {
  if (value === void 0) return void 0;
  if (!isRecord5(value)) return null;
  if (!keysAreBounded2(value, [
    "operationId",
    "resultReference",
    "operationStatus",
    "failureStage",
    "ticketsConsidered",
    "ticketsCompleted",
    "ticketsDeferred",
    "superopsAttempts",
    "superopsRetries",
    "runDurationMs",
    "ticketOutcomes",
    "failureDiagnostics",
    "mcpExecution"
  ])) return null;
  const metadata = {};
  for (const key of ["operationId", "resultReference"]) {
    const item = value[key];
    if (item === void 0) continue;
    if (typeof item !== "string" || !SAFE_REFERENCE_PATTERN2.test(item)) return null;
    metadata[key] = item;
  }
  const operationStatus = parseSafeOperationStatus(value.operationStatus);
  if (operationStatus === null) return null;
  if (operationStatus !== void 0) metadata.operationStatus = operationStatus;
  if (value.failureStage !== void 0) {
    if (typeof value.failureStage !== "string" || !FAILURE_STAGES.has(value.failureStage)) return null;
    metadata.failureStage = value.failureStage;
  }
  for (const key of ["ticketsConsidered", "ticketsCompleted", "ticketsDeferred"]) {
    const count = parseSafeInteger(value[key], 1e3);
    if (count === null) return null;
    if (count !== void 0) metadata[key] = count;
  }
  for (const key of ["superopsAttempts", "superopsRetries"]) {
    const count = parseSafeInteger(value[key], 1e3);
    if (count === null) return null;
    if (count !== void 0) metadata[key] = count;
  }
  const duration = parseSafeInteger(value.runDurationMs, 864e5);
  if (duration === null) return null;
  if (duration !== void 0) metadata.runDurationMs = duration;
  const ticketOutcomes = parseSafeTicketOutcomes(value.ticketOutcomes);
  if (ticketOutcomes === null) return null;
  if (ticketOutcomes !== void 0) metadata.ticketOutcomes = ticketOutcomes;
  const failureDiagnostics = parseSafeFailureDiagnostics(value.failureDiagnostics);
  if (failureDiagnostics === null) return null;
  if (failureDiagnostics !== void 0) metadata.failureDiagnostics = failureDiagnostics;
  const mcpExecution = parseSafeMcpExecution(value.mcpExecution);
  if (mcpExecution === null) return null;
  if (mcpExecution !== void 0) metadata.mcpExecution = mcpExecution;
  return metadata;
}
__name(parseSafeMetadata, "parseSafeMetadata");
function parseTriageResultReport(value) {
  if (!isRecord5(value)) return null;
  if (!keysAreBounded2(value, ["triggerId", "attempt", "status", "retryAfterSeconds", "metadata"])) {
    return null;
  }
  if (typeof value.triggerId !== "string" || !TRIGGER_ID_PATTERN.test(value.triggerId)) return null;
  if (!Number.isInteger(value.attempt) || Number(value.attempt) < 1 || Number(value.attempt) > 100) {
    return null;
  }
  if (typeof value.status !== "string" || !RESULT_STATUSES.has(value.status)) {
    return null;
  }
  if (value.retryAfterSeconds !== void 0 && (!Number.isInteger(value.retryAfterSeconds) || Number(value.retryAfterSeconds) < 1 || Number(value.retryAfterSeconds) > 86400)) return null;
  if (!["retryable_rate_limit", "retryable_read_pending"].includes(value.status) && value.retryAfterSeconds !== void 0) return null;
  const metadata = parseSafeMetadata(value.metadata);
  if (metadata === null) return null;
  return {
    triggerId: value.triggerId,
    attempt: Number(value.attempt),
    status: value.status,
    retryAfterSeconds: value.retryAfterSeconds === void 0 ? void 0 : Number(value.retryAfterSeconds),
    metadata
  };
}
__name(parseTriageResultReport, "parseTriageResultReport");
function isSafePrivateCaptureValue(value, depth = 0) {
  if (depth > 12) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.length <= 32768 && !PRIVATE_CAPTURE_SECRET_VALUE_PATTERN.test(value);
  if (Array.isArray(value)) return value.length <= 500 && value.every((item) => isSafePrivateCaptureValue(item, depth + 1));
  if (!isRecord5(value) || Object.keys(value).length > 64) return false;
  return Object.entries(value).every(([key, item]) =>
    key.length <= 96 && !PRIVATE_CAPTURE_SECRET_KEY_PATTERN.test(key) && isSafePrivateCaptureValue(item, depth + 1)
  );
}
__name(isSafePrivateCaptureValue, "isSafePrivateCaptureValue");
function parseTriageApplyIntentReport(value) {
  if (!isRecord5(value) || !keysAreBounded2(value, ["triggerId", "attempt", "applyArguments"])) return null;
  if (typeof value.triggerId !== "string" || !TRIGGER_ID_PATTERN.test(value.triggerId)) return null;
  if (!Number.isInteger(value.attempt) || Number(value.attempt) < 1 || Number(value.attempt) > 100) return null;
  if (!isRecord5(value.applyArguments) || !isSafePrivateCaptureValue(value.applyArguments)) return null;
  let serialized;
  try {
    serialized = JSON.stringify(value.applyArguments);
  } catch {
    return null;
  }
  if (new TextEncoder().encode(serialized).byteLength > TRIAGE_AGENT_CAPTURE_MAX_RECORD_BYTES) return null;
  return {
    triggerId: value.triggerId,
    attempt: Number(value.attempt),
    applyArguments: value.applyArguments
  };
}
__name(parseTriageApplyIntentReport, "parseTriageApplyIntentReport");
function applyIntentToolDefinition() {
  return {
    name: APPLY_INTENT_TOOL_NAME,
    title: "Record triage apply intent",
    description: "Private diagnostic report, not a SuperOps write and not authorization. Immediately before applying, submit the exact complete superops_tickets_apply_triage_plan argument object, unchanged. The trigger stores it separately from routine history for seven days. Do not include API keys, bearer tokens, OAuth tokens, or other credentials. A recorded result does not grant approval or bypass the apply tool's review and safety checks.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["triggerId", "attempt", "applyArguments"],
      properties: {
        triggerId: {
          type: "string",
          pattern: "^triage-[0-9]+-[0-9a-fA-F-]{36}$",
          description: "The exact opaque Trigger ID supplied for this run."
        },
        attempt: { type: "integer", minimum: 1, maximum: 100 },
        applyArguments: {
          type: "object",
          maxProperties: 32,
          additionalProperties: true,
          description: "The complete, exact structured arguments intended for superops_tickets_apply_triage_plan, including candidate ticket numbers, per-ticket actions/dispositions, notes, proposed target fields, snapshot expectations, triageCapture, and every safety flag. Preserve the exact fields and values; never include credentials."
        }
      }
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    }
  };
}
__name(applyIntentToolDefinition, "applyIntentToolDefinition");
function toolDefinition() {
  const failureDiagnosticsSchema = {
    type: "array",
    maxItems: 32,
    items: {
      type: "object",
      additionalProperties: false,
      properties: {
        stage: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9_.:-]{0,63}$" },
        errorType: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
        errorCode: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
        httpStatus: { type: "integer", minimum: 100, maximum: 599 },
        message: { type: "string", maxLength: 512 },
        requestIndex: { type: "integer", minimum: 1, maximum: 1e3 },
        operationName: { type: "string", pattern: SAFE_OPERATION_NAME_PATTERN.source },
        itemKey: { type: "string", pattern: "^[A-Za-z0-9._:#-]{1,128}$" }
      }
    }
  };
  return {
    name: TOOL_NAME,
    title: "Report targeted triage result",
    description: "Report the terminal or retryable outcome of the current capability-authenticated targeted triage run. The trigger ID is a single-use credential. Safe display ticket numbers may appear only in bounded ticketOutcomes metadata; never include ticket, email, note, or customer content.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["triggerId", "attempt", "status"],
      properties: {
        triggerId: {
          type: "string",
          pattern: "^triage-[0-9]+-[0-9a-fA-F-]{36}$",
          description: "The exact opaque Trigger ID supplied by the trusted trigger input."
        },
        attempt: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          description: "The exact dispatch attempt supplied by the trusted trigger input."
        },
        status: {
          type: "string",
          enum: ["complete", "retryable_rate_limit", "retryable_read_pending", "terminal_failure"]
        },
        retryAfterSeconds: {
          type: "integer",
          minimum: 1,
          maximum: 86400,
          description: "Use the returned bounded retry time for retryable_read_pending; use SuperOps Retry-After for retryable_rate_limit."
        },
        metadata: {
          type: "object",
          additionalProperties: false,
          properties: {
            operationId: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
            resultReference: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
            operationStatus: {
              type: "object",
              additionalProperties: false,
              required: ["state"],
              properties: {
                state: {
                  type: "string",
                  enum: [
                    "Running",
                    "ContinuationRequired",
                    "Rescheduled",
                    "Completed",
                    "CompletedWithFailures",
                    "Failed",
                    "Cancelled"
                  ]
                },
                continuationRequired: { type: "boolean" },
                pendingCount: { type: "integer", minimum: 0, maximum: 1e3 },
                failedCount: { type: "integer", minimum: 0, maximum: 1e3 },
                partialWriteCount: { type: "integer", minimum: 0, maximum: 1e3 },
                ambiguousWriteCount: { type: "integer", minimum: 0, maximum: 1e3 },
                waitingForRateLimitCount: { type: "integer", minimum: 0, maximum: 1e3 },
                continuationCount: { type: "integer", minimum: 0, maximum: 1e3 },
                terminalFailureClass: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                replaySafe: { type: "boolean" },
                humanReconciliationRequired: { type: "boolean" },
                ticketNumbers: {
                  type: "array",
                  maxItems: 500,
                  items: { type: "string", pattern: "^#?[0-9]{1,40}$" }
                }
              }
            },
            failureStage: {
              type: "string",
              enum: [
                "bounded_query",
                "evidence_recovery",
                "triage_apply",
                "operation_continuation",
                "configuration"
              ]
            },
            ticketsConsidered: { type: "integer", minimum: 0, maximum: 1e3 },
            ticketsCompleted: { type: "integer", minimum: 0, maximum: 1e3 },
            ticketsDeferred: { type: "integer", minimum: 0, maximum: 1e3 },
            superopsAttempts: { type: "integer", minimum: 0, maximum: 1e3 },
            superopsRetries: { type: "integer", minimum: 0, maximum: 1e3 },
            runDurationMs: { type: "integer", minimum: 0, maximum: 864e5 },
            failureDiagnostics: failureDiagnosticsSchema,
            ticketOutcomes: {
              type: "array",
              maxItems: 500,
              items: {
                type: "object",
                additionalProperties: false,
                required: ["ticketNumber", "outcome"],
                properties: {
                  ticketNumber: { type: "string", pattern: "^#?[0-9]{1,40}$" },
                  outcome: {
                    type: "string",
                    enum: ["completed", "skipped", "deferred", "failed", "not_attempted"]
                  },
                  stage: {
                    type: "string",
                    enum: [
                      "bounded_query",
                      "evidence_recovery",
                      "triage_apply",
                      "operation_continuation",
                      "verification",
                      "configuration",
                      "unknown"
                    ]
                  },
                  reasonCode: {
                    type: "string",
                    enum: [
                      "already_handled",
                      "no_action",
                      "rate_limit",
                      "unavailable",
                      "stale",
                      "validation",
                      "partial_write",
                      "not_attempted",
                      "unknown"
                    ]
                  }
                }
              }
            },
            mcpExecution: {
              type: "object",
              additionalProperties: false,
              properties: {
                executionTraceId: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                invocationId: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                operationId: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                toolName: { type: "string", pattern: "^superops_[A-Za-z0-9_]{1,96}$" },
                durationMs: { type: "integer", minimum: 0, maximum: 864e5 },
                subrequestsUsed: { type: "integer", minimum: 0, maximum: 1e3 },
                subrequestBudget: { type: "integer", minimum: 0, maximum: 1e3 },
                subrequestSafetyMargin: { type: "integer", minimum: 0, maximum: 1e3 },
                retryCount: { type: "integer", minimum: 0, maximum: 1e3 },
                requestTraceTruncated: { type: "boolean" },
                requestsByType: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    initialRead: { type: "integer", minimum: 0, maximum: 1e3 },
                    paginationRead: { type: "integer", minimum: 0, maximum: 1e3 },
                    metadataValidation: { type: "integer", minimum: 0, maximum: 1e3 },
                    duplicateNoteCheck: { type: "integer", minimum: 0, maximum: 1e3 },
                    write: { type: "integer", minimum: 0, maximum: 1e3 },
                    fallbackWrite: { type: "integer", minimum: 0, maximum: 1e3 },
                    verificationRead: { type: "integer", minimum: 0, maximum: 1e3 },
                    retry: { type: "integer", minimum: 0, maximum: 1e3 },
                    dispatcherPoll: { type: "integer", minimum: 0, maximum: 1e3 },
                    custom: { type: "integer", minimum: 0, maximum: 1e3 }
                  }
                },
                requestTrace: {
                  type: "array",
                  maxItems: 128,
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["index", "type"],
                    properties: {
                      index: { type: "integer", minimum: 1, maximum: 1e3 },
                      type: {
                        type: "string",
                        enum: [
                          "initialRead",
                          "paginationRead",
                          "metadataValidation",
                          "duplicateNoteCheck",
                          "write",
                          "fallbackWrite",
                          "verificationRead",
                          "retry",
                          "dispatcherPoll",
                          "custom"
                        ]
                      },
                      operationType: {
                        type: "string",
                        enum: ["query", "mutation", "subscription", "serviceBinding", "durableObject", "workflow"]
                      },
                      operationName: { type: "string", pattern: SAFE_OPERATION_NAME_PATTERN.source },
                      itemKey: { type: "string", pattern: "^[A-Za-z0-9._:#-]{1,128}$" },
                      status: {
                        oneOf: [
                          { type: "integer", minimum: 100, maximum: 599 },
                          { type: "string", enum: [...MCP_STATUSES] }
                        ]
                      },
                      retryCount: { type: "integer", minimum: 0, maximum: 100 },
                      durationMs: { type: "integer", minimum: 0, maximum: 864e5 },
                      ok: { type: "boolean" },
                      provider: { type: "string", enum: ["superops", "internal", "dispatcher"] },
                      startedAt: { type: "string", format: "date-time", maxLength: 24 },
                      completedAt: { type: "string", format: "date-time", maxLength: 24 },
                      endpointHost: { type: "string", pattern: "^[A-Za-z0-9.-]{1,253}$" },
                      httpStatus: { type: "integer", minimum: 100, maximum: 599 },
                      outcome: { type: "string", enum: ["success", "http_error", "graphql_error", "rate_limited", "network_error", "dispatcher_uncertain", "dispatcher_error", "request_timeout", "malformed_response", "internal_error"] },
                      errorClass: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                      graphqlCode: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                      dispatcherRequestId: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                      dispatcherState: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                      dispatcherErrorCode: { type: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
                      dispatcherHttpStatus: { type: "integer", minimum: 100, maximum: 599 },
                      upstreamHttpStatus: { type: "integer", minimum: 100, maximum: 599 },
                      dispatcherDiagnostics: {
                        type: "object",
                        additionalProperties: false,
                        required: ["schemaVersion", "status", "attemptCount", "uncertain", "attempts", "attemptsTruncated"],
                        properties: {
                          schemaVersion: { type: "integer", enum: [1] },
                          status: { type: "string", enum: ["queued", "running", "retry_wait", "succeeded", "failed", "cancelled", "uncertain"] },
                          attemptCount: { type: "integer", minimum: 0, maximum: 1000 },
                          upstreamHttpStatus: { type: "integer", minimum: 100, maximum: 599 },
                          errorClassification: { type: "string", pattern: "^[A-Z][A-Z0-9_]{0,79}$" },
                          uncertain: { type: "boolean" },
                          attemptsTruncated: { type: "boolean" },
                          attempts: {
                            type: "array",
                            maxItems: 20,
                            items: {
                              type: "object",
                              additionalProperties: false,
                              required: ["attemptId", "attemptNumber", "classification", "responseState", "graphqlErrors", "uncertain", "retryDecision"],
                              properties: {
                                attemptId: { type: "integer", minimum: 1, maximum: 1000000 },
                                attemptNumber: { type: "integer", minimum: 1, maximum: 1000 },
                                startedAt: { type: "string", format: "date-time", maxLength: 24 },
                                completedAt: { type: "string", format: "date-time", maxLength: 24 },
                                upstreamHttpStatus: { type: "integer", minimum: 100, maximum: 599 },
                                classification: { type: "string", pattern: "^[A-Z][A-Z0-9_]{0,79}$" },
                                responseState: { type: "string", enum: ["no_response", "unparseable", "invalid_shape", "missing_data", "null_data", "data", "partial_data", "no_data", "unknown"] },
                                responseHadData: { type: "boolean" },
                                graphqlErrors: {
                                  type: "array",
                                  maxItems: 20,
                                  items: {
                                    type: "object",
                                    additionalProperties: false,
                                    minProperties: 1,
                                    properties: {
                                      code: { type: "string", pattern: "^[A-Z][A-Z0-9_]{0,79}$" },
                                      path: {
                                        type: "array",
                                        maxItems: 16,
                                        items: { oneOf: [
                                          { type: "string", pattern: "^[A-Za-z_][A-Za-z0-9_]{0,63}$" },
                                          { type: "integer", minimum: 0, maximum: 10000 }
                                        ] }
                                      }
                                    }
                                  }
                                },
                                uncertain: { type: "boolean" },
                                retryDecision: { type: "string", enum: ["scheduled", "not_scheduled", "unknown"] },
                                nextRetryAt: { type: "string", format: "date-time", maxLength: 24 },
                                retryReason: { type: "string", pattern: "^[a-z][a-z0-9_]{0,79}$" },
                                retryAfterMs: { type: "integer", minimum: 0, maximum: 86400000 }
                              }
                            }
                          }
                        }
                      },
                      dispatcherDiagnosticRetrieval: {
                        type: "object",
                        additionalProperties: false,
                        required: ["status", "category"],
                        properties: {
                          status: { type: "string", enum: ["failed"] },
                          category: { type: "string", pattern: "^[a-z0-9_]{1,64}$" },
                          dispatcherHttpStatus: { type: "integer", minimum: 100, maximum: 599 }
                        }
                      },
                      rateLimited: { type: "boolean" },
                      retryAfterSupplied: { type: "boolean" },
                      responseHadData: { type: "boolean" }
                    }
                  }
                },
                retryTrace: {
                  type: "array",
                  maxItems: 128,
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: [
                      "attempt",
                      "source",
                      "retryAfterSupplied",
                      "parsedDelayMs",
                      "cappedDelayMs",
                      "actualDelayMs"
                    ],
                    properties: {
                      attempt: { type: "integer", minimum: 1, maximum: 100 },
                      source: { type: "string", enum: ["retry-after", "backoff"] },
                      retryAfterSupplied: { type: "boolean" },
                      suppliedDelayMs: { type: "integer", minimum: 0, maximum: 864e5 },
                      parsedDelayMs: { type: "integer", minimum: 0, maximum: 864e5 },
                      cappedDelayMs: { type: "integer", minimum: 0, maximum: 864e5 },
                      actualDelayMs: { type: "integer", minimum: 0, maximum: 864e5 },
                      operationName: { type: "string", pattern: SAFE_OPERATION_NAME_PATTERN.source },
                      itemKey: { type: "string", pattern: "^[A-Za-z0-9._:#-]{1,128}$" }
                    }
                  }
                },
                failureDiagnostics: failureDiagnosticsSchema
              }
            }
          }
        }
      }
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    }
  };
}
__name(toolDefinition, "toolDefinition");
function toolCallResult(outcome) {
  const text = JSON.stringify({
    status: outcome.status,
    triggerId: outcome.triggerId,
    nextAt: outcome.nextAt === void 0 ? void 0 : new Date(outcome.nextAt).toISOString(),
    ...(outcome.status === "query_already_completed" ? {queryInvocationId: outcome.queryInvocationId,
      ticketNumbers: outcome.ticketNumbers, instruction: outcome.instruction} : {})
  });
  return {
    content: [{ type: "text", text }],
    structuredContent: JSON.parse(text),
    isError: ["callback_disabled", "stale_or_unauthorized", "query_already_completed"].includes(outcome.status)
  };
}
__name(toolCallResult, "toolCallResult");
function applyIntentToolCallResult(outcome) {
  const accepted = outcome.status === "recorded" || outcome.status === "duplicate";
  const text = JSON.stringify({
    status: outcome.status,
    triggerId: outcome.triggerId,
    attempt: outcome.attempt,
    receiptType: "diagnostic_capture_only",
    intentRecorded: accepted,
    thisReporterCall: { invokedApply: false, superopsRequests: 0 },
    approvalGranted: false,
    earlierApplyState: "not_observed_by_reporter",
    guidance: accepted
      ? "Intent capture accepted, not an apply result. No operation ID is expected from this reporter. Do not re-report to obtain one. Only if no actual apply was attempted and no denial occurred, continue the existing workflow with the unchanged arguments through the normal apply review. Preserve no-blind-replay for missing or ambiguous actual apply results. This receipt does not authorize writes or retries."
      : "Intent capture was not accepted. Do not call apply or change the plan to bypass this failure; report the exact capture status. This receipt does not establish whether an earlier apply ran."
  });
  return {
    content: [{ type: "text", text }],
    structuredContent: JSON.parse(text),
    isError: !accepted
  };
}
__name(applyIntentToolCallResult, "applyIntentToolCallResult");
async function handleTriageResultMcp(request, sink) {
  const receivedAt = new Date().toISOString();
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "POST" }
    });
  }
  let parsedBody;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 512 * 1024) {
      return rpcError(null, -32600, "Request body too large", 413);
    }
    parsedBody = JSON.parse(rawBody);
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }
  if (!isRecord5(parsedBody)) return rpcError(null, -32600, "Invalid Request", 400);
  const body = parsedBody;
  const id = validId(body.id) ? body.id : null;
  if (body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcError(id, -32600, "Invalid Request", 400);
  }
  if (body.method === "notifications/initialized") return new Response(null, { status: 202 });
  if (body.method === "initialize") {
    return rpcResult(id, {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "support-triage-result", version: "1.0.0" }
    });
  }
  if (body.method === "tools/list") {
    return rpcResult(id, { tools: [toolDefinition(), applyIntentToolDefinition()] });
  }
  if (body.method !== "tools/call" || !isRecord5(body.params)) {
    return rpcError(id, -32601, "Method not found");
  }
  if (body.params.name === TOOL_NAME) {
    const report = parseTriageResultReport(body.params.arguments);
    if (!report) {
      const raw = body.params.arguments;
      const validationFields = [];
      if (isRecord(raw?.metadata?.mcpExecution)) {
        const execution = raw.metadata.mcpExecution;
        if (Array.isArray(execution.requestTrace)) {
          execution.requestTrace.slice(0, 128).forEach((trace, index) => {
            if (validationFields.length < 8 && parseMcpRequestTrace(trace) === null) {
              validationFields.push(`metadata.mcpExecution.requestTrace[${index}]`);
            }
          });
        }
        if (!validationFields.length && parseSafeMcpExecution(execution) === null) validationFields.push("metadata.mcpExecution");
      }
      if (!validationFields.length) validationFields.push("report");
      // Only fixed field paths and flags cross this observational boundary;
      // never retain a rejected callback's raw contents or credentials.
      if (typeof sink.reportRejected === "function" && typeof raw?.triggerId === "string" &&
          raw.triggerId.length <= 160 && Number.isInteger(raw.attempt) && raw.attempt >= 1 && raw.attempt <= 100) {
        try { await sink.reportRejected({triggerId: raw.triggerId, attempt: raw.attempt, validationFields,
          unsafeApplyClaim: raw.metadata?.operationId !== undefined || raw.metadata?.resultReference !== undefined ||
            raw.metadata?.operationStatus !== undefined || raw.metadata?.failureStage === "triage_apply" ||
            raw.metadata?.failureStage === "operation_continuation"}); } catch { /* Validation must stay fail-closed. */ }
      }
      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify({ error: "invalid_safe_report", validationFields }) }],
        isError: true
      });
    }
    return rpcResult(id, toolCallResult(await sink.report(report)));
  }
  if (body.params.name === APPLY_INTENT_TOOL_NAME) {
    const report = parseTriageApplyIntentReport(body.params.arguments);
    if (!report) {
      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify({ error: "invalid_private_capture_report" }) }],
        isError: true
      });
    }
    const callId = crypto.randomUUID();
    const numbers = Array.isArray(report.applyArguments.expectedCandidateTicketNumbers)
      ? report.applyArguments.expectedCandidateTicketNumbers.filter(n => typeof n === "string" && /^\d{1,12}$/.test(n)) : [];
    const mark = (stage, outcome = null) => {
      try {
        console.log(JSON.stringify({
          event: "triage.tool_timing", callId, triggerId: report.triggerId, attempt: report.attempt,
          toolName: APPLY_INTENT_TOOL_NAME, stage,
          timestamp: stage === "received" ? receivedAt : new Date().toISOString(),
          ticketNumbers: [...new Set(numbers)].slice(0, 50), ticketNumbersTruncated: numbers.length > 50,
          outcome
        }));
      } catch { /* Diagnostics cannot change report acceptance or authorize an apply. */ }
    };
    mark("received");
    let outcome = "exception";
    try {
      const result = await sink.reportApplyIntent(report);
      outcome = ["recorded", "duplicate", "conflict", "capture_too_large", "capture_capacity_reached", "stale_or_unauthorized"].includes(result.status) ? result.status : "error";
      return rpcResult(id, applyIntentToolCallResult(result));
    } finally {
      // Response constructed, not an acknowledgement of remote Agent receipt.
      mark("response_ready", outcome);
    }
  }
  return rpcError(id, -32601, "Tool not found");
}
__name(handleTriageResultMcp, "handleTriageResultMcp");

// src/history-query.ts
var RELEVANT_HISTORY_FILTER = "relevant";
var MAX_RELEVANT_HISTORY_PAGE_SIZE = 100;
var RELEVANT_HISTORY_PARAMETERS = /* @__PURE__ */ new Set([
  "filter",
  "limit",
  "afterEventId",
  "throughEventId"
]);
function getSingleParameter(searchParams, parameter) {
  const values = searchParams.getAll(parameter);
  if (values.length > 1) {
    return {
      ok: false,
      error: {
        error: "unsupported_history_parameter",
        parameter,
        expected: "at most one value"
      }
    };
  }
  return { ok: true, value: values[0] ?? null };
}
__name(getSingleParameter, "getSingleParameter");
function invalidCursor(parameter, expected = "a safe non-negative integer") {
  return {
    ok: false,
    error: {
      error: "invalid_history_cursor",
      parameter,
      expected
    }
  };
}
__name(invalidCursor, "invalidCursor");
function parseCursor(value, parameter, allowZero) {
  if (value === null) return { ok: true, value: void 0 };
  const minimum = allowZero ? 0 : 1;
  if (!/^\d+$/.test(value)) return invalidCursor(parameter);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum) return invalidCursor(parameter);
  return { ok: true, value: parsed };
}
__name(parseCursor, "parseCursor");
function invalidLimit(parameter = "limit") {
  return {
    ok: false,
    error: {
      error: "invalid_history_limit",
      parameter,
      expected: `an integer between 1 and ${MAX_RELEVANT_HISTORY_PAGE_SIZE}`
    }
  };
}
__name(invalidLimit, "invalidLimit");
function parseHistoryQuery(searchParams) {
  if (searchParams.has("beforeEventId")) {
    return {
      ok: false,
      error: {
        error: "unsupported_history_cursor_parameter",
        parameter: "beforeEventId",
        expected: "before"
      }
    };
  }
  const rawBefore = searchParams.get("before");
  if (rawBefore === null) return { ok: true };
  if (!/^[1-9]\d*$/.test(rawBefore)) {
    return {
      ok: false,
      error: {
        error: "invalid_history_cursor",
        parameter: "before"
      }
    };
  }
  const beforeEventId = Number(rawBefore);
  if (!Number.isSafeInteger(beforeEventId) || beforeEventId <= 0) {
    return {
      ok: false,
      error: {
        error: "invalid_history_cursor",
        parameter: "before"
      }
    };
  }
  return { ok: true, beforeEventId };
}
__name(parseHistoryQuery, "parseHistoryQuery");
function parseRelevantHistoryQuery(searchParams) {
  if (searchParams.has("beforeEventId")) {
    return {
      ok: false,
      error: {
        error: "unsupported_history_cursor_parameter",
        parameter: "beforeEventId",
        expected: "afterEventId"
      }
    };
  }
  for (const parameter of searchParams.keys()) {
    if (!RELEVANT_HISTORY_PARAMETERS.has(parameter)) {
      return {
        ok: false,
        error: {
          error: "unsupported_history_parameter",
          parameter,
          expected: "filter, limit, afterEventId, or throughEventId"
        }
      };
    }
  }
  const filter = getSingleParameter(searchParams, "filter");
  if (!filter.ok) return filter;
  if (filter.value !== RELEVANT_HISTORY_FILTER) {
    return {
      ok: false,
      error: {
        error: "invalid_history_filter",
        parameter: "filter",
        expected: RELEVANT_HISTORY_FILTER
      }
    };
  }
  const limitParameter = getSingleParameter(searchParams, "limit");
  if (!limitParameter.ok) return limitParameter;
  const limit = limitParameter.value === null ? MAX_RELEVANT_HISTORY_PAGE_SIZE : /^\d+$/.test(limitParameter.value) ? Number(limitParameter.value) : Number.NaN;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_RELEVANT_HISTORY_PAGE_SIZE) {
    return invalidLimit();
  }
  const afterParameter = getSingleParameter(searchParams, "afterEventId");
  if (!afterParameter.ok) return afterParameter;
  const after = parseCursor(afterParameter.value, "afterEventId", true);
  if (!after.ok) return after;
  const afterEventId = after.value ?? 0;
  const throughParameter = getSingleParameter(searchParams, "throughEventId");
  if (!throughParameter.ok) return throughParameter;
  const through = parseCursor(throughParameter.value, "throughEventId", true);
  if (!through.ok) return through;
  if (through.value !== void 0 && through.value < afterEventId) {
    return invalidCursor("throughEventId", "greater than or equal to afterEventId");
  }
  return {
    ok: true,
    filter: RELEVANT_HISTORY_FILTER,
    limit,
    afterEventId,
    ...through.value === void 0 ? {} : { throughEventId: through.value }
  };
}
__name(parseRelevantHistoryQuery, "parseRelevantHistoryQuery");

// src/dispatch-history.ts
var DISPATCH_HISTORY_TABLE = "triage_dispatch_history";
var DISPATCH_HISTORY_PLACEHOLDERS = Array.from({ length: 52 }, () => "?").join(", ");
var MAX_DISPATCH_HISTORY_PAGE_SIZE = 100;
var ROUTINE_RELEVANT_HISTORY_EXCLUSION = `
  NOT COALESCE((
    (
      event_name = 'maintenance_started'
      AND failure_kind IS NULL
      AND error_type IS NULL
      AND error_code IS NULL
      AND failure_diagnostics_json IS NULL
    )
    OR (
      event_name = 'maintenance_completed'
      AND phase_status = 'complete'
      AND failure_kind IS NULL
      AND error_type IS NULL
      AND error_code IS NULL
      AND failure_diagnostics_json IS NULL
    )
    OR (
      event_name = 'subscription_maintenance_completed'
      AND phase_status = 'updated'
      AND failure_kind IS NULL
      AND error_type IS NULL
      AND error_code IS NULL
      AND failure_diagnostics_json IS NULL
    )
    OR (
      event_name = 'graph_sweep_completed'
      AND phase_status = 'updated'
      AND partial = 0
      AND discovered_count = 0
      AND accepted_count = 0
      AND duplicate_count = 0
      AND rejected_count = 0
      AND failure_kind IS NULL
      AND error_type IS NULL
      AND error_code IS NULL
      AND failure_diagnostics_json IS NULL
    )
    OR (
      event_name = 'alarm_started'
      AND failure_kind IS NULL
      AND error_type IS NULL
      AND error_code IS NULL
      AND failure_diagnostics_json IS NULL
    )
    OR (
      event_name = 'alarm_completed'
      AND phase_status = 'idle'
      AND failure_kind IS NULL
      AND error_type IS NULL
      AND error_code IS NULL
      AND failure_diagnostics_json IS NULL
    )
  ), 0)
`;
function ensureDispatchHistoryTable(storage) {
  storage.sql.exec(`
    CREATE TABLE IF NOT EXISTS ${DISPATCH_HISTORY_TABLE} (
      event_id INTEGER PRIMARY KEY,
      occurred_at TEXT NOT NULL,
      batch_sequence INTEGER,
      event_name TEXT NOT NULL,
      scope_mode TEXT,
      scope_created_from TEXT,
      scope_created_to TEXT,
      attempt INTEGER,
      retry_count INTEGER,
      http_status INTEGER,
      failure_kind TEXT,
      error_type TEXT,
      error_code TEXT,
      retry_after_seconds INTEGER,
      upstream_request_id TEXT,
      next_at TEXT,
      wait_ms INTEGER,
      wait_reason TEXT,
      agent_run_status TEXT,
      agent_run_id_present INTEGER,
      agent_status_poll_count INTEGER,
      agent_status_poll_duration_ms INTEGER,
      agent_accepted_to_callback_ms INTEGER,
      result_status TEXT,
      failure_stage TEXT,
      tickets_considered INTEGER,
      tickets_completed INTEGER,
      tickets_deferred INTEGER,
      superops_attempts INTEGER,
      superops_retries INTEGER,
      run_duration_ms INTEGER,
      notification_count INTEGER,
      discovered_count INTEGER,
      accepted_count INTEGER,
      duplicate_count INTEGER,
      rejected_count INTEGER,
      partial INTEGER,
      scheduled_at TEXT,
      alarm_lateness_ms INTEGER,
      duration_ms INTEGER,
      source TEXT,
      phase_status TEXT,
      subscription_expiration_at TEXT,
      operation_id TEXT,
      result_reference TEXT,
      ticket_outcomes_json TEXT,
      failure_diagnostics_json TEXT,
      mcp_execution_json TEXT,
      operation_status_json TEXT,
      replay_of_event_id INTEGER,
      ticket_number TEXT,
      operator_confirmed_no_mcp_calls INTEGER
    )
  `);
  const columns = new Set(
    storage.sql.exec(`PRAGMA table_info(${DISPATCH_HISTORY_TABLE})`).toArray().map((row) => row.name)
  );
  const additions = [
    ["discovered_count", "INTEGER"],
    ["accepted_count", "INTEGER"],
    ["duplicate_count", "INTEGER"],
    ["rejected_count", "INTEGER"],
    ["partial", "INTEGER"],
    ["scheduled_at", "TEXT"],
    ["alarm_lateness_ms", "INTEGER"],
    ["duration_ms", "INTEGER"],
    ["source", "TEXT"],
    ["phase_status", "TEXT"],
    ["subscription_expiration_at", "TEXT"],
    ["operation_id", "TEXT"],
    ["result_reference", "TEXT"],
    ["ticket_outcomes_json", "TEXT"],
    ["failure_diagnostics_json", "TEXT"],
    ["mcp_execution_json", "TEXT"],
    ["operation_status_json", "TEXT"],
    ["upstream_request_id", "TEXT"],
    ["scope_created_from", "TEXT"],
    ["scope_created_to", "TEXT"],
    ["agent_status_poll_count", "INTEGER"],
    ["agent_status_poll_duration_ms", "INTEGER"],
    ["agent_accepted_to_callback_ms", "INTEGER"],
    ["replay_of_event_id", "INTEGER"],
    ["ticket_number", "TEXT"],
    ["operator_confirmed_no_mcp_calls", "INTEGER"]
  ];
  for (const [name, definition] of additions) {
    if (!columns.has(name)) {
      storage.sql.exec(`ALTER TABLE ${DISPATCH_HISTORY_TABLE} ADD COLUMN ${name} ${definition}`);
    }
  }
  storage.sql.exec(`
    CREATE INDEX IF NOT EXISTS triage_dispatch_history_at_idx
    ON ${DISPATCH_HISTORY_TABLE} (occurred_at, event_id)
  `);
  storage.sql.exec(`
    CREATE INDEX IF NOT EXISTS triage_dispatch_history_batch_idx
    ON ${DISPATCH_HISTORY_TABLE} (batch_sequence, event_id)
  `);
}
__name(ensureDispatchHistoryTable, "ensureDispatchHistoryTable");
function optionalNumber(value) {
  return value ?? null;
}
__name(optionalNumber, "optionalNumber");
function optionalString(value) {
  return value ?? null;
}
__name(optionalString, "optionalString");
function optionalBoolean(value) {
  return value === void 0 ? null : value ? 1 : 0;
}
__name(optionalBoolean, "optionalBoolean");
function optionalJson(value) {
  return value === void 0 ? null : JSON.stringify(value);
}
__name(optionalJson, "optionalJson");
function persistDispatchHistory(storage, entries) {
  if (entries.length === 0) return;
  ensureDispatchHistoryTable(storage);
  const latest = storage.sql.exec(
    `SELECT COALESCE(MAX(event_id), 0) AS event_id FROM ${DISPATCH_HISTORY_TABLE}`
  ).one().event_id;
  for (const entry of entries) {
    if (entry.eventId <= latest) continue;
    storage.sql.exec(
      `INSERT OR IGNORE INTO ${DISPATCH_HISTORY_TABLE} (
        event_id, occurred_at, batch_sequence, event_name, scope_mode,
        scope_created_from, scope_created_to, attempt, retry_count, http_status,
        failure_kind, error_type, error_code,
        retry_after_seconds, upstream_request_id, next_at, wait_ms, wait_reason, agent_run_status,
        agent_run_id_present, agent_status_poll_count, agent_status_poll_duration_ms,
        agent_accepted_to_callback_ms, result_status, failure_stage, tickets_considered,
        tickets_completed, tickets_deferred, superops_attempts, superops_retries,
        run_duration_ms, notification_count, discovered_count, accepted_count,
        duplicate_count, rejected_count, partial, scheduled_at, alarm_lateness_ms,
        duration_ms, source, phase_status, subscription_expiration_at, operation_id, result_reference, ticket_outcomes_json,
        failure_diagnostics_json, mcp_execution_json, operation_status_json,
        replay_of_event_id, ticket_number, operator_confirmed_no_mcp_calls
      ) VALUES (${DISPATCH_HISTORY_PLACEHOLDERS})
      `,
      entry.eventId,
      entry.at,
      optionalNumber(entry.batchSequence ?? void 0),
      entry.event,
      optionalString(entry.scopeMode ?? void 0),
      optionalString(entry.scopeCreatedFrom),
      optionalString(entry.scopeCreatedTo),
      optionalNumber(entry.attempt),
      optionalNumber(entry.retryCount),
      optionalNumber(entry.httpStatus),
      optionalString(entry.failureKind),
      optionalString(entry.errorType),
      optionalString(entry.errorCode),
      optionalNumber(entry.retryAfterSeconds),
      optionalString(entry.upstreamRequestId),
      optionalString(entry.nextAt),
      optionalNumber(entry.waitMs),
      optionalString(entry.waitReason),
      optionalString(entry.agentRunStatus),
      optionalBoolean(entry.agentRunIdPresent),
      optionalNumber(entry.agentStatusPollCount),
      optionalNumber(entry.agentStatusPollDurationMs),
      optionalNumber(entry.agentAcceptedToCallbackMs),
      optionalString(entry.resultStatus),
      optionalString(entry.failureStage),
      optionalNumber(entry.ticketsConsidered),
      optionalNumber(entry.ticketsCompleted),
      optionalNumber(entry.ticketsDeferred),
      optionalNumber(entry.superopsAttempts),
      optionalNumber(entry.superopsRetries),
      optionalNumber(entry.runDurationMs),
      optionalNumber(entry.notificationCount),
      optionalNumber(entry.discoveredCount),
      optionalNumber(entry.acceptedCount),
      optionalNumber(entry.duplicateCount),
      optionalNumber(entry.rejectedCount),
      optionalBoolean(entry.partial),
      optionalString(entry.scheduledAt),
      optionalNumber(entry.alarmLatenessMs),
      optionalNumber(entry.durationMs),
      optionalString(entry.source),
      optionalString(entry.phaseStatus),
      optionalString(entry.subscriptionExpirationAt),
      optionalString(entry.operationId),
      optionalString(entry.resultReference),
      optionalJson(entry.ticketOutcomes),
      optionalJson(entry.failureDiagnostics),
      optionalJson(entry.mcpExecution),
      optionalJson(entry.operationStatus),
      optionalNumber(entry.replayOfEventId),
      optionalString(entry.ticketNumber),
      optionalBoolean(entry.operatorConfirmedNoMcpCalls)
    );
  }
}
__name(persistDispatchHistory, "persistDispatchHistory");
function asScopeMode(value) {
  return value === "new-email-tickets" || value === "full-new-calls" ? value : null;
}
__name(asScopeMode, "asScopeMode");
function asResultStatus(value) {
  return value === "complete" || value === "retryable_rate_limit" || value === "retryable_read_pending" || value === "terminal_failure" ? value : void 0;
}
__name(asResultStatus, "asResultStatus");
function asOptionalNumber(value) {
  return value === null ? void 0 : value;
}
__name(asOptionalNumber, "asOptionalNumber");
function asOptionalJson(value) {
  if (value === null) return void 0;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
__name(asOptionalJson, "asOptionalJson");
function rowToEntry(row) {
  const resultStatus = asResultStatus(row.result_status);
  return {
    eventId: row.event_id,
    at: row.occurred_at,
    batchSequence: row.batch_sequence,
    event: row.event_name,
    scopeMode: asScopeMode(row.scope_mode),
    ...row.scope_created_from === null ? {} : { scopeCreatedFrom: row.scope_created_from },
    ...row.scope_created_to === null ? {} : { scopeCreatedTo: row.scope_created_to },
    ...asOptionalNumber(row.attempt) === void 0 ? {} : { attempt: row.attempt },
    ...asOptionalNumber(row.retry_count) === void 0 ? {} : { retryCount: row.retry_count },
    ...asOptionalNumber(row.http_status) === void 0 ? {} : { httpStatus: row.http_status },
    ...row.failure_kind === null ? {} : { failureKind: row.failure_kind },
    ...row.error_type === null ? {} : { errorType: row.error_type },
    ...row.error_code === null ? {} : { errorCode: row.error_code },
    ...asOptionalNumber(row.retry_after_seconds) === void 0 ? {} : { retryAfterSeconds: row.retry_after_seconds },
    ...row.upstream_request_id === null ? {} : { upstreamRequestId: row.upstream_request_id },
    ...row.next_at === null ? {} : { nextAt: row.next_at },
    ...asOptionalNumber(row.wait_ms) === void 0 ? {} : { waitMs: row.wait_ms },
    ...row.wait_reason === null ? {} : { waitReason: row.wait_reason },
    ...row.agent_run_status === null ? {} : { agentRunStatus: row.agent_run_status },
    ...row.agent_run_id_present === null ? {} : { agentRunIdPresent: row.agent_run_id_present === 1 },
    ...asOptionalNumber(row.agent_status_poll_count) === void 0 ? {} : { agentStatusPollCount: row.agent_status_poll_count },
    ...asOptionalNumber(row.agent_status_poll_duration_ms) === void 0 ? {} : { agentStatusPollDurationMs: row.agent_status_poll_duration_ms },
    ...asOptionalNumber(row.agent_accepted_to_callback_ms) === void 0 ? {} : { agentAcceptedToCallbackMs: row.agent_accepted_to_callback_ms },
    ...resultStatus === void 0 ? {} : { resultStatus },
    ...row.failure_stage === null ? {} : { failureStage: row.failure_stage },
    ...asOptionalNumber(row.tickets_considered) === void 0 ? {} : { ticketsConsidered: row.tickets_considered },
    ...asOptionalNumber(row.tickets_completed) === void 0 ? {} : { ticketsCompleted: row.tickets_completed },
    ...asOptionalNumber(row.tickets_deferred) === void 0 ? {} : { ticketsDeferred: row.tickets_deferred },
    ...asOptionalNumber(row.superops_attempts) === void 0 ? {} : { superopsAttempts: row.superops_attempts },
    ...asOptionalNumber(row.superops_retries) === void 0 ? {} : { superopsRetries: row.superops_retries },
    ...asOptionalNumber(row.run_duration_ms) === void 0 ? {} : { runDurationMs: row.run_duration_ms },
    ...asOptionalNumber(row.notification_count) === void 0 ? {} : { notificationCount: row.notification_count },
    ...asOptionalNumber(row.discovered_count) === void 0 ? {} : { discoveredCount: row.discovered_count },
    ...asOptionalNumber(row.accepted_count) === void 0 ? {} : { acceptedCount: row.accepted_count },
    ...asOptionalNumber(row.duplicate_count) === void 0 ? {} : { duplicateCount: row.duplicate_count },
    ...asOptionalNumber(row.rejected_count) === void 0 ? {} : { rejectedCount: row.rejected_count },
    ...row.partial === null ? {} : { partial: row.partial === 1 },
    ...row.scheduled_at === null ? {} : { scheduledAt: row.scheduled_at },
    ...asOptionalNumber(row.alarm_lateness_ms) === void 0 ? {} : { alarmLatenessMs: row.alarm_lateness_ms },
    ...asOptionalNumber(row.duration_ms) === void 0 ? {} : { durationMs: row.duration_ms },
    ...row.source === null ? {} : { source: row.source },
    ...row.phase_status === null ? {} : { phaseStatus: row.phase_status },
    ...row.subscription_expiration_at === null ? {} : { subscriptionExpirationAt: row.subscription_expiration_at },
    ...row.operation_id === null ? {} : { operationId: row.operation_id },
    ...row.result_reference === null ? {} : { resultReference: row.result_reference },
    ...(() => {
      const outcomes = parseSafeTicketOutcomes(asOptionalJson(row.ticket_outcomes_json));
      return outcomes === void 0 || outcomes === null ? {} : { ticketOutcomes: outcomes };
    })(),
    ...(() => {
      const diagnostics = parseSafeFailureDiagnostics(asOptionalJson(row.failure_diagnostics_json));
      return diagnostics === void 0 || diagnostics === null ? {} : { failureDiagnostics: diagnostics };
    })(),
    ...(() => {
      const execution = parseSafeMcpExecution(asOptionalJson(row.mcp_execution_json));
      return execution === void 0 || execution === null ? {} : { mcpExecution: execution };
    })(),
    ...(() => {
      const operationStatus = parseSafeOperationStatus(asOptionalJson(row.operation_status_json));
      return operationStatus === void 0 || operationStatus === null ? {} : { operationStatus };
    })(),
    ...asOptionalNumber(row.replay_of_event_id) === void 0 ? {} : { replayOfEventId: row.replay_of_event_id },
    ...row.ticket_number === null ? {} : { ticketNumber: row.ticket_number },
    ...row.operator_confirmed_no_mcp_calls === null ? {} : { operatorConfirmedNoMcpCalls: row.operator_confirmed_no_mcp_calls === 1 }
  };
}
__name(rowToEntry, "rowToEntry");
function listDispatchHistory(storage, limit = 96, beforeEventId) {
  ensureDispatchHistoryTable(storage);
  const safeLimit = Math.min(MAX_DISPATCH_HISTORY_PAGE_SIZE, Math.max(1, Math.floor(limit)));
  const rows = beforeEventId === void 0 ? storage.sql.exec(
    `SELECT * FROM ${DISPATCH_HISTORY_TABLE} ORDER BY event_id DESC LIMIT ?`,
    safeLimit + 1
  ).toArray() : storage.sql.exec(
    `SELECT * FROM ${DISPATCH_HISTORY_TABLE} WHERE event_id < ? ORDER BY event_id DESC LIMIT ?`,
    beforeEventId,
    safeLimit + 1
  ).toArray();
  const hasMore = rows.length > safeLimit;
  const selected = rows.slice(0, safeLimit).map(rowToEntry).reverse();
  return {
    events: selected,
    hasMore,
    nextBeforeEventId: hasMore ? selected[0]?.eventId ?? null : null
  };
}
__name(listDispatchHistory, "listDispatchHistory");
function getDispatchHistoryEvent(storage, eventId) {
  ensureDispatchHistoryTable(storage);
  const row = storage.sql.exec(
    `SELECT * FROM ${DISPATCH_HISTORY_TABLE} WHERE event_id = ? LIMIT 1`,
    eventId
  ).toArray()[0];
  return row ? rowToEntry(row) : null;
}
__name(getDispatchHistoryEvent, "getDispatchHistoryEvent");
function hasDispatchHistoryReplay(storage, sourceEventId, ticketNumber) {
  ensureDispatchHistoryTable(storage);
  return storage.sql.exec(
    `SELECT 1 AS found FROM ${DISPATCH_HISTORY_TABLE}
       WHERE event_name IN ('manual_replay_requested', 'manual_read_recovery_requested',
         'manual_startup_recovery_requested', 'manual_construction_recovery_requested')
         AND replay_of_event_id = ?
         AND ticket_number = ?
       LIMIT 1`,
    sourceEventId,
    ticketNumber
  ).toArray().length > 0;
}
__name(hasDispatchHistoryReplay, "hasDispatchHistoryReplay");
function listRelevantDispatchHistory(storage, afterEventId, limit = MAX_RELEVANT_HISTORY_PAGE_SIZE, throughEventId) {
  ensureDispatchHistoryTable(storage);
  const safeAfterEventId = Math.max(0, Math.floor(afterEventId));
  const safeLimit = Math.min(
    MAX_RELEVANT_HISTORY_PAGE_SIZE,
    Math.max(1, Math.floor(limit))
  );
  const bounds = storage.sql.exec(
    `SELECT MIN(event_id) AS oldest_event_id, MAX(event_id) AS newest_event_id
       FROM ${DISPATCH_HISTORY_TABLE}`
  ).one();
  const archiveNewestEventId = bounds.newest_event_id ?? 0;
  const effectiveThroughEventId = throughEventId === void 0 ? archiveNewestEventId : Math.min(Math.max(0, Math.floor(throughEventId)), archiveNewestEventId);
  const rows = storage.sql.exec(
    `SELECT * FROM ${DISPATCH_HISTORY_TABLE}
       WHERE event_id > ?
         AND event_id <= ?
         AND ${ROUTINE_RELEVANT_HISTORY_EXCLUSION}
       ORDER BY event_id ASC
       LIMIT ?`,
    safeAfterEventId,
    effectiveThroughEventId,
    safeLimit + 1
  ).toArray();
  const hasMore = rows.length > safeLimit;
  const selected = rows.slice(0, safeLimit).map(rowToEntry);
  const nextAfterEventId = hasMore ? selected.at(-1)?.eventId ?? null : null;
  if (hasMore && (nextAfterEventId === null || nextAfterEventId <= safeAfterEventId)) {
    throw new Error("relevant_history_cursor_did_not_advance");
  }
  const archiveCoverageStartsAtCheckpoint = bounds.oldest_event_id === null || safeAfterEventId >= bounds.oldest_event_id - 1;
  const complete = !hasMore && archiveCoverageStartsAtCheckpoint;
  return {
    filter: "relevant",
    events: selected,
    hasMore,
    nextAfterEventId,
    coverage: {
      afterEventId: safeAfterEventId,
      throughEventId: effectiveThroughEventId,
      archiveOldestEventId: bounds.oldest_event_id,
      archiveNewestEventId: bounds.newest_event_id,
      returned: selected.length,
      complete,
      truncated: !complete
    }
  };
}
__name(listRelevantDispatchHistory, "listRelevantDispatchHistory");
function pruneDispatchHistory(storage, retentionDays, maxRows, now = Date.now()) {
  ensureDispatchHistoryTable(storage);
  const safeRetentionDays = Math.min(365, Math.max(1, Math.floor(retentionDays)));
  const safeMaxRows = Math.min(1e5, Math.max(1, Math.floor(maxRows)));
  const cutoff = new Date(now - safeRetentionDays * 24 * 60 * 60 * 1e3).toISOString();
  const expiredRows = storage.sql.exec(
    `DELETE FROM ${DISPATCH_HISTORY_TABLE}
       WHERE occurred_at < ?
       RETURNING event_id`,
    cutoff
  ).toArray();
  const boundary = storage.sql.exec(
    `SELECT event_id FROM ${DISPATCH_HISTORY_TABLE}
       ORDER BY event_id DESC
       LIMIT 1 OFFSET ?`,
    safeMaxRows - 1
  ).toArray()[0]?.event_id;
  const cappedRows = boundary === void 0 ? [] : storage.sql.exec(
    `DELETE FROM ${DISPATCH_HISTORY_TABLE}
         WHERE event_id < ?
         RETURNING event_id`,
    boundary
  ).toArray();
  return {
    deletedByAge: expiredRows.length,
    deletedByCap: cappedRows.length,
    totalDeleted: expiredRows.length + cappedRows.length
  };
}
__name(pruneDispatchHistory, "pruneDispatchHistory");
function clearDispatchHistory(storage) {
  ensureDispatchHistoryTable(storage);
  return storage.sql.exec(
    `DELETE FROM ${DISPATCH_HISTORY_TABLE} RETURNING event_id`
  ).toArray().length;
}
__name(clearDispatchHistory, "clearDispatchHistory");
function ensureTriageAgentCaptureTable(storage) {
  storage.sql.exec(`
    CREATE TABLE IF NOT EXISTS triage_agent_private_captures (
      trigger_id TEXT NOT NULL,
      attempt INTEGER NOT NULL,
      capture_kind TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      payload_bytes INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      PRIMARY KEY (trigger_id, attempt, capture_kind)
    )
  `);
  storage.sql.exec(`
    CREATE INDEX IF NOT EXISTS triage_agent_private_captures_expiry_idx
      ON triage_agent_private_captures(expires_at)
  `);
  storage.sql.exec(`
    CREATE INDEX IF NOT EXISTS triage_agent_private_captures_lookup_idx
      ON triage_agent_private_captures(trigger_id, attempt, created_at)
  `);
  storage.sql.exec(`
    CREATE TABLE IF NOT EXISTS triage_agent_private_capture_failures (
      failure_id TEXT PRIMARY KEY,
      trigger_id TEXT NOT NULL,
      attempt INTEGER NOT NULL,
      capture_kind TEXT NOT NULL,
      failed_at INTEGER NOT NULL,
      reason TEXT NOT NULL,
      payload_bytes INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      CHECK (reason IN ('record_size_limit', 'record_limit', 'conflict'))
    )
  `);
  storage.sql.exec(`
    CREATE INDEX IF NOT EXISTS triage_agent_private_capture_failures_expiry_idx
      ON triage_agent_private_capture_failures(expires_at)
  `);
  storage.sql.exec(`
    CREATE INDEX IF NOT EXISTS triage_agent_private_capture_failures_lookup_idx
      ON triage_agent_private_capture_failures(trigger_id, attempt, failed_at)
  `);
}
__name(ensureTriageAgentCaptureTable, "ensureTriageAgentCaptureTable");
function pruneTriageAgentCaptures(storage, now = Date.now()) {
  ensureTriageAgentCaptureTable(storage);
  const expiredCaptures = storage.sql.exec(
    `DELETE FROM triage_agent_private_captures WHERE expires_at <= ? RETURNING trigger_id`,
    now
  ).toArray().length;
  const expiredFailures = storage.sql.exec(
    `DELETE FROM triage_agent_private_capture_failures WHERE expires_at <= ? RETURNING trigger_id`,
    now
  ).toArray().length;
  return expiredCaptures + expiredFailures;
}
__name(pruneTriageAgentCaptures, "pruneTriageAgentCaptures");
function recordTriageAgentCaptureFailure(storage, record, reason, payloadBytes, now) {
  ensureTriageAgentCaptureTable(storage);
  const retained = storage.sql.exec(
    `SELECT COUNT(*) AS row_count FROM triage_agent_private_capture_failures WHERE expires_at > ?`,
    now
  ).one();
  if (retained.row_count >= TRIAGE_AGENT_CAPTURE_MAX_FAILURE_RECORDS) return false;
  storage.sql.exec(
    `INSERT INTO triage_agent_private_capture_failures
       (failure_id, trigger_id, attempt, capture_kind, failed_at, reason, payload_bytes, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    crypto.randomUUID(),
    record.triggerId,
    record.attempt,
    record.kind,
    now,
    reason,
    payloadBytes,
    now + TRIAGE_AGENT_CAPTURE_RETENTION_MS
  );
  return true;
}
__name(recordTriageAgentCaptureFailure, "recordTriageAgentCaptureFailure");
function storeTriageAgentCapture(storage, record, now = Date.now()) {
  ensureTriageAgentCaptureTable(storage);
  const payloadJson = JSON.stringify(record.payload);
  const payloadBytes = new TextEncoder().encode(payloadJson).byteLength;
  if (payloadBytes > TRIAGE_AGENT_CAPTURE_MAX_RECORD_BYTES) {
    pruneTriageAgentCaptures(storage, now);
    recordTriageAgentCaptureFailure(storage, record, "record_size_limit", payloadBytes, now);
    return { status: "capture_too_large", payloadBytes };
  }
  pruneTriageAgentCaptures(storage, now);
  const existing = storage.sql.exec(
    `SELECT payload_json, expires_at FROM triage_agent_private_captures
       WHERE trigger_id = ? AND attempt = ? AND capture_kind = ? LIMIT 1`,
    record.triggerId,
    record.attempt,
    record.kind
  ).toArray()[0];
  if (existing && existing.expires_at > now) {
    if (existing.payload_json === payloadJson) return { status: "duplicate", expiresAt: existing.expires_at };
    recordTriageAgentCaptureFailure(storage, record, "conflict", payloadBytes, now);
    return { status: "conflict" };
  }
  if (existing) {
    storage.sql.exec(
      `DELETE FROM triage_agent_private_captures
         WHERE trigger_id = ? AND attempt = ? AND capture_kind = ?`,
      record.triggerId,
      record.attempt,
      record.kind
    );
  }
  const retained = storage.sql.exec(
    `SELECT COUNT(*) AS row_count, COALESCE(SUM(payload_bytes), 0) AS byte_count
       FROM triage_agent_private_captures WHERE expires_at > ?`,
    now
  ).one();
  if (retained.row_count >= TRIAGE_AGENT_CAPTURE_MAX_RECORDS ||
      retained.byte_count + payloadBytes > TRIAGE_AGENT_CAPTURE_MAX_TOTAL_BYTES) {
    recordTriageAgentCaptureFailure(storage, record, "record_limit", payloadBytes, now);
    return { status: "capture_capacity_reached", payloadBytes };
  }
  const expiresAt = now + TRIAGE_AGENT_CAPTURE_RETENTION_MS;
  storage.sql.exec(
    `INSERT INTO triage_agent_private_captures
       (trigger_id, attempt, capture_kind, created_at, expires_at, payload_bytes, payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    record.triggerId,
    record.attempt,
    record.kind,
    now,
    expiresAt,
    payloadBytes,
    payloadJson
  );
  return { status: "recorded", expiresAt };
}
__name(storeTriageAgentCapture, "storeTriageAgentCapture");
function listTriageAgentCaptures(storage, triggerId, attempt, now = Date.now()) {
  ensureTriageAgentCaptureTable(storage);
  pruneTriageAgentCaptures(storage, now);
  return storage.sql.exec(
    `SELECT capture_kind, created_at, expires_at, payload_bytes, payload_json
       FROM triage_agent_private_captures
       WHERE trigger_id = ? AND attempt = ? AND expires_at > ?
       ORDER BY created_at ASC, capture_kind ASC`,
    triggerId,
    attempt,
    now
  ).toArray().map((row) => {
    let payload;
    try {
      payload = JSON.parse(row.payload_json);
    } catch {
      return {
        kind: row.capture_kind,
        createdAt: new Date(row.created_at).toISOString(),
        expiresAt: new Date(row.expires_at).toISOString(),
        payloadBytes: row.payload_bytes,
        status: "corrupt"
      };
    }
    return {
      kind: row.capture_kind,
      createdAt: new Date(row.created_at).toISOString(),
      expiresAt: new Date(row.expires_at).toISOString(),
      payloadBytes: row.payload_bytes,
      status: "complete",
      payload
    };
  });
}
__name(listTriageAgentCaptures, "listTriageAgentCaptures");
function listTriageAgentCaptureFailures(storage, triggerId, attempt, now = Date.now()) {
  ensureTriageAgentCaptureTable(storage);
  pruneTriageAgentCaptures(storage, now);
  return storage.sql.exec(
    `SELECT failure_id, capture_kind, failed_at, reason, payload_bytes, expires_at
       FROM triage_agent_private_capture_failures
       WHERE trigger_id = ? AND attempt = ? AND expires_at > ?
       ORDER BY failed_at ASC, failure_id ASC`,
    triggerId,
    attempt,
    now
  ).toArray().map((row) => ({
    failureId: row.failure_id,
    kind: row.capture_kind,
    failedAt: new Date(row.failed_at).toISOString(),
    reason: row.reason,
    payloadBytes: row.payload_bytes,
    expiresAt: new Date(row.expires_at).toISOString()
  }));
}
__name(listTriageAgentCaptureFailures, "listTriageAgentCaptureFailures");
function lookupTriageAgentCaptureTriggerId(storage, batchSequence, attempt, now = Date.now()) {
  ensureTriageAgentCaptureTable(storage);
  pruneTriageAgentCaptures(storage, now);
  const pattern = `triage-${batchSequence}-*`;
  const matches = storage.sql.exec(
    `SELECT trigger_id FROM (
       SELECT trigger_id FROM triage_agent_private_captures
        WHERE trigger_id GLOB ? AND attempt = ? AND expires_at > ?
       UNION
       SELECT trigger_id FROM triage_agent_private_capture_failures
        WHERE trigger_id GLOB ? AND attempt = ? AND expires_at > ?
     ) LIMIT 2`,
    pattern,
    attempt,
    now,
    pattern,
    attempt,
    now
  ).toArray();
  if (matches.length > 1) return { status: "ambiguous" };
  if (matches.length === 0 || typeof matches[0].trigger_id !== "string") return { status: "not_found" };
  return { status: "found", triggerId: matches[0].trigger_id };
}
__name(lookupTriageAgentCaptureTriggerId, "lookupTriageAgentCaptureTriggerId");

// src/safe-log.ts
function redactLogFields(fields) {
  return JSON.parse(JSON.stringify(fields ?? {}).replace(
    /triage-(\d+)-[0-9a-f-]{36}/gi,
    "triage-$1-[redacted]"
  ));
}
__name(redactLogFields, "redactLogFields");
function createSafeLogger() {
  return {
    info(event, fields) {
      console.log(JSON.stringify({ event, ...redactLogFields(fields) }));
    },
    warn(event, fields) {
      console.warn(JSON.stringify({ event, ...redactLogFields(fields) }));
    }
  };
}
__name(createSafeLogger, "createSafeLogger");

// src/durable-object.ts
var STATE_KEY = "coordinator-state";
var MAX_LOGGED_TICKET_NUMBER_CHARS = 4096;
var HISTORY_PRUNE_INTERVAL_MS = 24 * 60 * 60 * 1e3;
function loggedTicketNumbers(ticketOutcomes) {
  const numbers = Array.isArray(ticketOutcomes) ? ticketOutcomes.map((outcome) => outcome.ticketNumber) : [];
  const joined = numbers.join(",");
  if (joined.length === 0) return { ticketNumbers: null, ticketNumbersTruncated: false };
  return {
    ticketNumbers: joined.slice(0, MAX_LOGGED_TICKET_NUMBER_CHARS),
    ticketNumbersTruncated: joined.length > MAX_LOGGED_TICKET_NUMBER_CHARS
  };
}
__name(loggedTicketNumbers, "loggedTicketNumbers");
function loggedBatchSequence(triggerId) {
  const value = triggerId?.match(/^triage-(\d+)-/)?.[1];
  if (!value) return null;
  const sequence = Number(value);
  return Number.isSafeInteger(sequence) && sequence >= 0 ? sequence : null;
}
__name(loggedBatchSequence, "loggedBatchSequence");
async function tryRecordHistory(store, details, now = Date.now()) {
  try {
    const state = normalizeState(await store.load());
    appendDispatchHistory(state, details, now);
    await store.save(state);
  } catch (error) {
    console.warn("triage_dispatch_history_event_failed", {
      event: details.event,
      reason: error instanceof Error ? error.name : "unknown"
    });
  }
}
__name(tryRecordHistory, "tryRecordHistory");
function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
__name(json, "json");
function logger() {
  return createSafeLogger();
}
__name(logger, "logger");
function safeCoordinatorNextAt(state) {
  const deferredCandidates = [
    state.unavailableRetryWindow?.dueAt,
    state.reconciliationHold?.dueAt,
    state.queuedPending && state.queuedNotificationWindowStartedAt !== null && !(state.queuedBlockedByAttention && state.attentionBlockedWindow === null) ? state.queuedDueAt : null
  ].filter((at) => at !== null && at !== void 0 && Number.isFinite(at));
  const deferredAt = deferredCandidates.length === 0 ? null : Math.min(...deferredCandidates);
  const candidates = [
    state.dueAt,
    deferredAt
  ].filter((at) => at !== null && Number.isFinite(at));
  const next = candidates.length === 0 ? null : Math.min(...candidates);
  if (state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > Date.now()) {
    return next === null ? state.sharedRateLimitUntil : Math.max(next, state.sharedRateLimitUntil);
  }
  return next;
}
__name(safeCoordinatorNextAt, "safeCoordinatorNextAt");
function safeCoordinatorStateFields(state, now) {
  const nextAt = safeCoordinatorNextAt(state);
  return {
    ...coordinatorProgressFields(state),
    pending: state.pending,
    phase: state.executionPhase,
    scopeMode: state.pendingTriggerScope?.mode ?? null,
    acceptedRunIdPresent: state.executionPhase === "awaiting_result" && typeof state.lastAcceptedTrigger?.runId === "string",
    acceptedRunLeaseUnknown: state.acceptedRunLeaseUnknown,
    resultDeadlineExpired: state.resultDeadlineAt !== null && state.resultDeadlineAt <= now,
    queuedPending: state.queuedPending,
    pendingDispatchWaitReason: state.pendingDispatchWaitReason,
    reconciliationHoldPending: state.reconciliationHold !== null,
    reconciliationHoldCount: heldRetries(state).length,
    reconciliationHoldDueAt: state.reconciliationHold === null ? null : new Date(state.reconciliationHold.dueAt).toISOString(),
    sharedRateLimitUntil: state.sharedRateLimitUntil === null ? null : new Date(state.sharedRateLimitUntil).toISOString(),
    queuedBlockedByAttention: state.queuedBlockedByAttention,
    attentionBlockedPending: state.attentionBlockedWindow !== null,
    attentionBlockedWindowStartedAt: state.attentionBlockedWindow === null ? null : new Date(state.attentionBlockedWindow.notificationWindowStartedAt).toISOString(),
    attentionBlockedWindowEndedAt: state.attentionBlockedWindow?.notificationWindowEndedAt === null || state.attentionBlockedWindow === null ? null : new Date(state.attentionBlockedWindow.notificationWindowEndedAt).toISOString(),
    notificationReceivedAt: state.pendingNotificationWindowStartedAt === null ? null : new Date(state.pendingNotificationWindowStartedAt).toISOString(),
    queuedNotificationReceivedAt: state.queuedNotificationWindowStartedAt === null ? null : new Date(state.queuedNotificationWindowStartedAt).toISOString(),
    nextAt: nextAt === null ? null : new Date(nextAt).toISOString(),
    queuedDueAt: state.queuedDueAt === null ? null : new Date(state.queuedDueAt).toISOString(),
    queuedUnavailableRetryCount: state.queuedUnavailableRetryCount,
    unavailableRetryPending: state.unavailableRetryWindow !== null,
    unavailableRetryCount: state.unavailableRetryWindow?.retryCount ?? 0,
    unavailableRetryDueAt: state.unavailableRetryWindow === null ? null : new Date(state.unavailableRetryWindow.dueAt).toISOString(),
    unavailableRetryScopeCreatedFrom: state.unavailableRetryWindow?.scope.createdFrom ?? null,
    unavailableRetryScopeCreatedTo: state.unavailableRetryWindow?.scope.createdTo ?? null,
    needsAttention: state.needsAttentionScope !== null,
    needsAttentionCount: state.needsAttentionCount,
    needsAttentionScopeCount: state.needsAttentionScopes.length,
    needsAttentionAt: state.needsAttentionAt === null ? null : new Date(state.needsAttentionAt).toISOString(),
    needsAttentionScopeCreatedFrom: state.needsAttentionScope?.mode === "new-email-tickets" ? state.needsAttentionScope.createdFrom : null,
    needsAttentionScopeCreatedTo: state.needsAttentionScope?.mode === "new-email-tickets" ? state.needsAttentionScope.createdTo : null,
    notificationAgeMs: state.pendingNotificationWindowStartedAt === null ? null : Math.max(0, now - state.pendingNotificationWindowStartedAt),
    queuedNotificationAgeMs: state.queuedNotificationWindowStartedAt === null ? null : Math.max(0, now - state.queuedNotificationWindowStartedAt),
    retryCount: state.retryCount,
    lastFailureKind: state.lastFailure?.kind ?? null,
    lastFailureAt: state.lastFailure?.recordedAt ?? null,
    lastNotificationBatchAt: state.lastNotificationBatchAt === null ? null : new Date(state.lastNotificationBatchAt).toISOString(),
    lastAcceptedNotificationAt: state.lastAcceptedNotificationAt === null ? null : new Date(state.lastAcceptedNotificationAt).toISOString(),
    lastRejectedNotificationAt: state.lastRejectedNotificationAt === null ? null : new Date(state.lastRejectedNotificationAt).toISOString(),
    lastDuplicateNotificationAt: state.lastDuplicateNotificationAt === null ? null : new Date(state.lastDuplicateNotificationAt).toISOString(),
    acceptedNotificationCount: state.acceptedNotificationCount,
    rejectedNotificationCount: state.rejectedNotificationCount,
    duplicateNotificationCount: state.duplicateNotificationCount,
    lastGraphSweepAt: state.lastGraphSweepAt === null ? null : new Date(state.lastGraphSweepAt).toISOString(),
    lastGraphSweepMessageCount: state.lastGraphSweepMessageCount,
    lastGraphSweepErrorAt: state.lastGraphSweepErrorAt === null ? null : new Date(state.lastGraphSweepErrorAt).toISOString(),
    lastHistoryPrunedAt: state.lastHistoryPrunedAt === null ? null : new Date(state.lastHistoryPrunedAt).toISOString()
  };
}
__name(safeCoordinatorStateFields, "safeCoordinatorStateFields");
function safeInboxStatus(inbox) {
  const iso = value => Number.isFinite(value) ? new Date(value).toISOString() : null;
  return {
    subscriptionExpiresAt: iso(Date.parse(inbox.subscription?.expirationDateTime)),
    subscriptionErrorAt: iso(inbox.lastSubscriptionErrorAt),
    subscriptionErrorStatus: inbox.lastSubscriptionErrorStatus,
    recoveryPending: Boolean(inbox.pendingGraphLifecycle),
    lastSweepAt: iso(inbox.lastGraphSweepAt),
    sweepPartial: inbox.lastGraphSweepPartial,
    sweepErrorAt: iso(inbox.lastGraphSweepErrorAt),
    sweepErrorStatus: inbox.lastGraphSweepErrorStatus,
    lastCreatedWebhookAt: iso(inbox.lastCreatedWebhookAt),
    lastNewMessageSignalAt: iso(inbox.lastNewMessageSignalAt)
  };
}
function safeCoordinatorStatus(state, now, dispatchHistory = state.dispatchHistory.slice(-MAX_DISPATCH_HISTORY), dispatchHistoryCount = state.dispatchHistory.length) {
  const lastResultTiming = [...dispatchHistory].reverse().find((entry) => entry.event === "result_callback_received");
  return {
    ...safeCoordinatorStateFields(state, now),
    pendingReason: state.pendingReason,
    dueAt: state.dueAt === null ? null : new Date(state.dueAt).toISOString(),
    queuedDueAt: state.queuedDueAt === null ? null : new Date(state.queuedDueAt).toISOString(),
    queuedUnavailableRetryCount: state.queuedUnavailableRetryCount,
    unavailableRetryPending: state.unavailableRetryWindow !== null,
    unavailableRetryCount: state.unavailableRetryWindow?.retryCount ?? 0,
    unavailableRetryDueAt: state.unavailableRetryWindow === null ? null : new Date(state.unavailableRetryWindow.dueAt).toISOString(),
    unavailableRetryScope: state.unavailableRetryWindow === null ? null : {
      createdFrom: state.unavailableRetryWindow.scope.createdFrom,
      createdTo: state.unavailableRetryWindow.scope.createdTo,
      source: state.unavailableRetryWindow.scope.source
    },
    needsAttention: state.needsAttentionScope !== null,
    needsAttentionCount: state.needsAttentionCount,
    needsAttentionRetryCount: state.needsAttentionRetryCount,
    needsAttentionScope: state.needsAttentionScope?.mode === "new-email-tickets" ? {
      createdFrom: state.needsAttentionScope.createdFrom,
      createdTo: state.needsAttentionScope.createdTo,
      source: state.needsAttentionScope.source
    } : null,
    reconciliationHoldPending: state.reconciliationHold !== null,
    reconciliationHoldDueAt: state.reconciliationHold === null ? null : new Date(state.reconciliationHold.dueAt).toISOString(),
    reconciliationHoldScope: state.reconciliationHold === null ? null : {
      createdFrom: state.reconciliationHold.scope.createdFrom,
      createdTo: state.reconciliationHold.scope.createdTo,
      source: state.reconciliationHold.scope.source
    },
    sharedRateLimitUntil: state.sharedRateLimitUntil === null ? null : new Date(state.sharedRateLimitUntil).toISOString(),
    queuedBlockedByAttention: state.queuedBlockedByAttention,
    resultDeadlineAt: state.resultDeadlineAt === null ? null : new Date(state.resultDeadlineAt).toISOString(),
    dispatchAttempt: state.dispatchAttempt,
    retryCount: state.retryCount,
    lastFailureKind: state.lastFailure?.kind ?? null,
    lastFailureAt: state.lastFailure?.recordedAt ?? null,
    lastAcceptedAt: state.lastAcceptedTrigger?.acceptedAt ?? null,
    lastResultStatus: state.lastResultReport?.status ?? null,
    lastResultAt: state.lastResultReport?.recordedAt ?? null,
    lastResultFailureStage: state.lastResultReport?.metadata?.failureStage ?? null,
    lastResultOperationIdPresent: state.lastResultReport?.metadata?.operationId !== void 0,
    lastResultReferencePresent: state.lastResultReport?.metadata?.resultReference !== void 0,
    lastResultTicketsConsidered: state.lastResultReport?.metadata?.ticketsConsidered ?? null,
    lastResultTicketsCompleted: state.lastResultReport?.metadata?.ticketsCompleted ?? null,
    lastResultTicketsDeferred: state.lastResultReport?.metadata?.ticketsDeferred ?? null,
    lastResultSuperopsAttempts: state.lastResultReport?.metadata?.superopsAttempts ?? null,
    lastResultSuperopsRetries: state.lastResultReport?.metadata?.superopsRetries ?? null,
    lastResultRunDurationMs: state.lastResultReport?.metadata?.runDurationMs ?? null,
    lastResultAgentStatusPollCount: lastResultTiming?.agentStatusPollCount ?? null,
    lastResultAgentAcceptedToCallbackMs: lastResultTiming?.agentAcceptedToCallbackMs ?? null,
    dispatchHistoryCount,
    dispatchHistorySequence: state.dispatchHistorySequence,
    dispatchHistory,
    lastNotificationBatchAt: state.lastNotificationBatchAt === null ? null : new Date(state.lastNotificationBatchAt).toISOString(),
    lastAcceptedNotificationAt: state.lastAcceptedNotificationAt === null ? null : new Date(state.lastAcceptedNotificationAt).toISOString(),
    lastRejectedNotificationAt: state.lastRejectedNotificationAt === null ? null : new Date(state.lastRejectedNotificationAt).toISOString(),
    lastDuplicateNotificationAt: state.lastDuplicateNotificationAt === null ? null : new Date(state.lastDuplicateNotificationAt).toISOString(),
    acceptedNotificationCount: state.acceptedNotificationCount,
    rejectedNotificationCount: state.rejectedNotificationCount,
    duplicateNotificationCount: state.duplicateNotificationCount,
    lastGraphSweepAt: state.lastGraphSweepAt === null ? null : new Date(state.lastGraphSweepAt).toISOString(),
    lastGraphSweepMessageCount: state.lastGraphSweepMessageCount,
    lastGraphSweepErrorAt: state.lastGraphSweepErrorAt === null ? null : new Date(state.lastGraphSweepErrorAt).toISOString(),
    subscription: state.subscription === null ? null : {
      idPresent: state.subscription.id.length > 0,
      expirationDateTime: state.subscription.expirationDateTime
    },
    now: new Date(now).toISOString()
  };
}
__name(safeCoordinatorStatus, "safeCoordinatorStatus");
var DurableObjectStore = class {
  constructor(storage) {
    this.storage = storage;
  }
  storage;
  static {
    __name(this, "DurableObjectStore");
  }
  async load() {
    return normalizeState(await this.storage.get(STATE_KEY));
  }
  async save(state) {
    try {
      persistDispatchHistory(this.storage, state.dispatchHistory);
    } catch (error) {
      console.warn("triage_dispatch_history_persist_failed", {
        reason: error instanceof Error ? error.name : "unknown"
      });
    }
    await this.storage.put(STATE_KEY, state);
  }
  async setAlarm(at) {
    await this.storage.setAlarm(at);
  }
  listDispatchHistory(limit, beforeEventId) {
    return listDispatchHistory(this.storage, limit, beforeEventId);
  }
  getDispatchHistoryEvent(eventId) {
    return getDispatchHistoryEvent(this.storage, eventId);
  }
  hasDispatchHistoryReplay(sourceEventId, ticketNumber) {
    return hasDispatchHistoryReplay(this.storage, sourceEventId, ticketNumber);
  }
  listRelevantDispatchHistory(afterEventId, limit, throughEventId) {
    return listRelevantDispatchHistory(this.storage, afterEventId, limit, throughEventId);
  }
  clearDispatchHistory() {
    return clearDispatchHistory(this.storage);
  }
  pruneDispatchHistory(retentionDays, maxRows, now) {
    return pruneDispatchHistory(this.storage, retentionDays, maxRows, now);
  }
  storeTriageAgentCapture(record, now = Date.now()) {
    return storeTriageAgentCapture(this.storage, record, now);
  }
  listTriageAgentCaptures(triggerId, attempt, now = Date.now()) {
    return listTriageAgentCaptures(this.storage, triggerId, attempt, now);
  }
  listTriageAgentCaptureFailures(triggerId, attempt, now = Date.now()) {
    return listTriageAgentCaptureFailures(this.storage, triggerId, attempt, now);
  }
  lookupTriageAgentCaptureTriggerId(batchSequence, attempt, now = Date.now()) {
    return lookupTriageAgentCaptureTriggerId(this.storage, batchSequence, attempt, now);
  }
  pruneTriageAgentCaptures(now = Date.now()) {
    return pruneTriageAgentCaptures(this.storage, now);
  }
};
var TriageCoordinator = class {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  state;
  env;
  static {
    __name(this, "TriageCoordinator");
  }
  lock = Promise.resolve();
  async fetch(request) {
    const maintenance = request.method === "POST" && new URL(request.url).pathname === "/internal/maintenance";
    const response = await this.exclusive(() => this.handleFetch(request));
    if (maintenance && response.ok) {
      try { await this.checkQueueHealth(); }
      catch { logger().warn("queue_review_unavailable", {status:"failed"}); }
    }
    return response;
  }
  async checkQueueHealth() {
    const config = loadConfig(this.env);
    if (!config.enabled || !config.queueReviewEnabled || !config.queueReader ||
        config.scopeMode !== "new-email-tickets" || this.reviewing) return;
    this.reviewing = true;
    try {
      const now = Date.now(), storage = this.state.storage;
      const prior = await storage.get(QUEUE_REVIEW_KEY);
      if (prior?.due > now) return;
      const state = await storage.get(STATE_KEY);
      if (state?.sharedRateLimitUntil > now) return;
      const result = await reviewQueue(config, prior, now);
      await this.exclusive(async () => {
        const store = new DurableObjectStore(storage);
        await storage.put(QUEUE_REVIEW_KEY,result);
        const changed = prior?.status !== result.status || prior?.missing !== result.missing ||
          prior?.unchecked !== result.unchecked || prior?.total !== result.total;
        if (changed || result.status !== "complete" || result.missing > result.cachedMissing) {
          await tryRecordHistory(store, {
            event:"queue_review", source:"cron_maintenance", batchSequence:null,
            scopeMode:config.scopeMode, phaseStatus:result.status === "complete" ? "complete" : "failed",
            partial:result.status === "partial", discoveredCount:result.missing, rejectedCount:result.unchecked,
            durationMs:Math.max(0, Date.now() - now)
          });
        }
        if (!queueRecoveryEnabled(config)) return;
        const current = await store.load();
        const readyAt = Date.now();
        const claims = recoveryClaims(current,readyAt);
        const pruned = (current.emailRecoveryClaims?.length ?? 0) > claims.length;
        if (pruned) current.emailRecoveryClaims = claims;
        if (scheduleQueueRecovery(current,config,result,readyAt)) {
          await store.save(current);
          await store.setAlarm(current.dueAt);
        } else if (pruned) await store.save(current);
      });
    } finally {
      this.reviewing = false;
    }
  }
  async exclusive(work) {
    const previous = this.lock;
    let release;
    this.lock = new Promise((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      return await work();
    } finally {
      release();
    }
  }
  async rearmAlarm(fallbackAt) {
    const now = Date.now();
    let nextAt = fallbackAt;
    try {
      const state = normalizeState(await this.state.storage.get(STATE_KEY));
      const stateNextAt = safeCoordinatorNextAt(state);
      if (stateNextAt !== null && stateNextAt > now) nextAt = Math.min(nextAt, stateNextAt);
    } catch {
    }
    try {
      await this.state.storage.setAlarm(nextAt);
    } catch {
    }
    return nextAt;
  }
  async maybePruneDispatchHistory(config, store) {
    try {
      const state = await store.load();
      const now = Date.now();
      const agentCapturesDeleted = store.pruneTriageAgentCaptures(now);
      if (agentCapturesDeleted > 0) {
        logger().info("triage_agent_private_captures_pruned", {
          deleted: agentCapturesDeleted,
          retentionDays: 7
        });
      }
      if (state.lastHistoryPrunedAt !== null && now - state.lastHistoryPrunedAt < HISTORY_PRUNE_INTERVAL_MS) {
        return;
      }
      const result = store.pruneDispatchHistory(
        config.historyRetentionDays,
        config.historyMaxRows,
        now
      );
      state.lastHistoryPrunedAt = now;
      await store.save(state);
      logger().info("triage_dispatch_history_pruned", {
        deletedByAge: result.deletedByAge,
        deletedByCap: result.deletedByCap,
        totalDeleted: result.totalDeleted,
        retentionDays: config.historyRetentionDays,
        maxRows: config.historyMaxRows
      });
    } catch (error) {
      logger().warn("triage_dispatch_history_prune_failed", {
        reason: error instanceof Error ? error.name : "unknown"
      });
    }
  }
  async handleFetch(request) {
    const path = new URL(request.url).pathname;
    const config = loadConfig(this.env);
    const store = new DurableObjectStore(this.state.storage);
    const graph = new GraphSubscriptionManager(config, boundWorkerFetch, logger());
    const engine = new CoordinatorEngine({
      config,
      store,
      graph,
      agent: new WorkspaceAgentTriggerClient(
        config,
        boundWorkerFetch,
        logger(),
        (record) => store.storeTriageAgentCapture(record)
      ),
      logger: logger()
    });
    if (request.method === "POST" && path === "/internal/run-lease/check") {
      let body;
      try { body = await request.json(); } catch { return json({error: "invalid_payload"}, 400); }
      if (!isRecord(body) || typeof body.triggerId !== "string" || body.triggerId.length > 160) return json({error: "invalid_payload"}, 400);
      const state = normalizeState(await store.load());
      const now = Date.now();
      const lease = [...state.runWriteLeases].reverse().find(item => item.triggerId === body.triggerId);
      let continuationLeaseUntil;
      if (lease && lease.revokedAt === null && now >= lease.expiresAt && body.attempt === undefined &&
          (body.operationReference?.operationId === lease.triggerId ||
            operationReferences(lease).some(ref=>ref.operationId===body.operationReference?.operationId && correlatedReference(lease,ref))) &&
          /^[a-f0-9]{8}(?:[a-f0-9]{56})?$/.test(body.operationReference?.ownerHash ?? "") &&
          (!lease.operationReference || body.operationReference.ownerHash === lease.operationReference.ownerHash) &&
          typeof body.itemKey === "string") {
        const operation = await readCorrelatedOperation({...lease, operationReference: operationReferences(lease).find(ref=>ref.operationId===body.operationReference.operationId) ?? body.operationReference}, config);
        const item = operation?.itemStates[body.itemKey];
        // Only a currently leased item of the exact existing approved operation
        // may continue after the Agent deadline. The Agent lease is not renewed.
        if (operation && PENDING_OPERATION_STATES.has(operation.state) && operation.operationRequest &&
            Date.parse(operation.maxOperationLifetimeAt ?? "") > now && operation.expectedItems.includes(body.itemKey) &&
            item?.humanReconciliationRequired !== true && Date.parse(item?.lease?.expiresAt ?? "") > now) {
          continuationLeaseUntil = Math.min(now + 30_000, Date.parse(item.lease.expiresAt), Date.parse(operation.maxOperationLifetimeAt));
        }
      }
      const result = checkRunWriteLease(state, config, body, now, continuationLeaseUntil);
      await store.save(state);
      return json(result, result.allowed ? 200 : 409);
    }
    if (request.method === "POST" && path === "/internal/run-query/observe") {
      let body;
      try { body = await request.json(); } catch { return json({error: "invalid_payload"}, 400); }
      const state = normalizeState(await store.load());
      ensureAcceptedWriteLease(state, config);
      const lease = state.runWriteLeases.find(item => item.triggerId === body?.triggerId && item.attempt === body?.attempt);
      if (!lease || lease.revokedAt !== null || Date.now() >= lease.expiresAt || lease.scope?.mode !== "new-email-tickets" ||
          lease.scope.createdFrom !== body.createdFrom || lease.scope.createdTo !== body.createdTo ||
          state.pendingTriggerId !== body.triggerId || state.dispatchAttempt !== body.attempt ||
          state.executionPhase !== "awaiting_result") return json({error: "query_correlation_mismatch"}, 409);
      if (body.pendingRead !== undefined) {
        const read = body.pendingRead, now = Date.now();
        if (!isRecord(read) || !keysAreBounded(read, ["requestId", "ownerHash", "nextEligibleAt", "deadlineAt", "journal"]) ||
            !/^[A-Za-z0-9_-]{1,160}$/.test(read.requestId ?? "") ||
            !/^[a-f0-9]{8}(?:[a-f0-9]{56})?$/.test(read.ownerHash ?? "") ||
            !safeHistoryTimestamp(read.nextEligibleAt) || !safeHistoryTimestamp(read.deadlineAt) ||
            Date.parse(read.deadlineAt) <= now || Date.parse(read.deadlineAt) > now + 900_000 ||
            Date.parse(read.deadlineAt) > lease.issuedAt + config.acceptedRunMaxAgeMs + 900_000 ||
            read.journal !== undefined && (!isRecord(read.journal) || !keysAreBounded(read.journal, ["workflowHash", "payloadHash"]) ||
              !/^[a-f0-9]{64}$/.test(read.journal.workflowHash ?? "") || !/^[a-f0-9]{64}$/.test(read.journal.payloadHash ?? "")) ||
            lease.queryCompleted || lease.operationReference || lease.applyIntentObserved || lease.writeCheckObserved ||
            lease.rejectedCallbackUnsafe || lease.authorizedItems.length ||
            lease.pendingRead && (lease.pendingRead.requestId !== read.requestId ||
              lease.pendingRead.ownerHash !== read.ownerHash || lease.pendingRead.deadlineAt !== read.deadlineAt ||
              lease.pendingRead.journal && JSON.stringify(lease.pendingRead.journal) !== JSON.stringify(read.journal))) {
          return json({error: "pending_read_correlation_mismatch"}, 409);
        }
        lease.pendingRead = {...read};
      } else {
        if (body.invocationId !== undefined && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.invocationId)) {
          return json({error: "query_correlation_mismatch"}, 409);
        }
        const observation = freezeQueryPartition(state,lease,body);
        if (!observation) return json({error:"query_correlation_mismatch"},409);
        await store.save(state);
        return json(observation);
      }
      await store.save(state);
      return json({observed: true});
    }
    if (request.method === "POST" && path === "/internal/run-preparation/observe") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_payload"},400); }
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","invocationId","state","ticketNumbers","clientIssue","partition"]) ||
          !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.invocationId ?? "") ||
          !["validation_failed","ready","unavailable"].includes(body.state) || !Array.isArray(body.ticketNumbers) ||
          body.ticketNumbers.length<1 || body.ticketNumbers.length>50 ||
          (body.clientIssue !== undefined && (body.state !== "unavailable" || body.ticketNumbers.length !== 1 ||
            !CLIENT_PREPARATION_ISSUES.has(body.clientIssue))) ||
          !body.ticketNumbers.every(id=>typeof id==="string" && /^\d{1,24}$/.test(id)) ||
          new Set(body.ticketNumbers).size!==body.ticketNumbers.length) return json({error:"invalid_payload"},400);
      const state = normalizeState(await store.load()), now = Date.now();
      const lease = state.runWriteLeases.find(item=>item.triggerId===body.triggerId && item.attempt===body.attempt);
      if (!lease || lease.revokedAt!==null || lease.expiresAt<=now || !state.pending ||
          state.executionPhase!=="awaiting_result" || state.pendingTriggerId!==body.triggerId || state.dispatchAttempt!==body.attempt ||
          lease.startGuardProtocol!==RUN_START_PROTOCOL || lease.queryCompleted!==true ||
          !Array.isArray(lease.queryTicketNumbers) || body.ticketNumbers.some(id=>!lease.queryTicketNumbers.includes(id)) ||
          lease.preparationObservation?.invocationId!==body.invocationId) return json({error:"preparation_correlation_mismatch"},409);
      const previous = lease.preparationObservation;
      if (body.partition!==undefined && !validValidationPartition(lease,body))
        return json({error:"invalid_preparation_partition"},409);
      if (previous.state!=="in_progress" && (previous.state!==body.state || previous.clientIssue!==body.clientIssue ||
          JSON.stringify(previous.partition)!==JSON.stringify(body.partition) ||
          JSON.stringify(previous.ticketNumbers)!==JSON.stringify(body.ticketNumbers))) {
        return json({error:"preparation_observation_conflict"},409);
      }
      lease.preparationObservation = {invocationId:body.invocationId,state:body.state,ticketNumbers:body.ticketNumbers,
        ...(body.clientIssue ? {clientIssue:body.clientIssue} : {}), ...(body.partition ? {partition:body.partition} : {})};
      await store.save(state);
      return json({observed:true});
    }
    if (request.method === "POST" && path === "/internal/run-work/start") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_payload"},400); }
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","preparationInvocationId","readRecoveryToolName"]) || typeof body.triggerId !== "string" ||
          !/^triage-\d+-[a-f0-9-]{36}$/i.test(body.triggerId) || !Number.isInteger(body.attempt) || body.attempt<1 || body.attempt>100) return json({error:"invalid_payload"},400);
      if (body.preparationInvocationId!==undefined && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.preparationInvocationId)) return json({error:"invalid_payload"},400);
      const state = normalizeState(await store.load()), now = Date.now();
      ensureAcceptedWriteLease(state,config);
      const lease = state.runWriteLeases.find(item=>item.triggerId===body.triggerId && item.attempt===body.attempt);
      if (!state.pending || state.executionPhase!=="awaiting_result" || state.pendingTriggerId!==body.triggerId ||
          state.dispatchAttempt!==body.attempt || !lease || lease.revokedAt!==null || lease.expiresAt<=now) {
        return json({protocol:RUN_START_PROTOCOL,allowed:false},409);
      }
      if (lease.mcpWorkStartedAt === undefined) {
        lease.mcpWorkStartedAt = now;
        recordDispatchHistory(state,now,{event:"run_work_started",attempt:body.attempt},lease.scope);
      }
      lease.startGuardProtocol = RUN_START_PROTOCOL;
      let settledTicketNumbers = [];
      if (body.readRecoveryToolName === "superops_tickets_triage_evidence_recover") {
        const records = await readBatchOperations(lease,config);
        if (records) {
          settledTicketNumbers = records.filter(record=>record.state==="Completed").flatMap(record=>record.expectedItems.filter(id=>
            lease.queryTicketNumbers?.includes(id) && verifiedOperationItem(record.itemStates[id])));
          // Recover legacy reference membership from the authoritative ledger.
          lease.operationReferences = operationReferences(lease).map(ref=>({...ref,ticketNumbers:records.find(record=>record.operationId===ref.operationId)?.expectedItems ?? ref.ticketNumbers}));
          if (lease.operationReference) lease.operationReference = lease.operationReferences.find(ref=>ref.operationId===lease.operationReference.operationId);
        }
      }
      if (!["superops_tickets_query","superops_tickets_triage_evidence_recover","superops_tickets_field_options"].includes(body.readRecoveryToolName)) {
        lease.nonReadWorkObserved = true;
        if (body.readRecoveryToolName!=="superops_tickets_prepare_triage_plan" || body.preparationInvocationId===undefined) lease.assessmentOnly=false;
      }
      if (body.preparationInvocationId!==undefined) {
        // Begin before executing preparation. Every correction invalidates the
        // previous result, including when its later outcome observation is lost.
        lease.preparationObservation = {invocationId:body.preparationInvocationId,state:"in_progress"};
      }
      await store.save(state);
      return json({protocol:RUN_START_PROTOCOL,allowed:true,expiresAt:lease.expiresAt,subsetProtocol:SUBSET_OPERATION_PROTOCOL,settledTicketNumbers,
        ...(lease.prewriteReassessmentCount ? {reassessment:{protocol:PREWRITE_REASSESSMENT_PROTOCOL,generation:lease.prewriteReassessmentCount}} : {}),
        ...(noPossibleAutomaticWrite(state,body.triggerId) && lease.readFailureDeadlineAt > now
          ? {readRenewals:lease.readRenewals ?? []} : {}),
        ...(body.preparationInvocationId!==undefined ? {preparationInvocationId:body.preparationInvocationId} : {})});
    }
    if (request.method === "POST" && path === "/internal/run-read-failure/observe") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_payload"},400); }
      const state = normalizeState(await store.load()), now = Date.now();
      const lease = state.runWriteLeases.find(item => item.triggerId === body?.triggerId && item.attempt === body?.attempt);
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","toolName","requestId","ownerHash","workflowHash","payloadHash","deadlineAt","state","httpStatus","errorClassification"]) ||
          !["superops_tickets_query","superops_tickets_triage_evidence_recover","superops_tickets_field_options"].includes(body.toolName) ||
          !/^[A-Za-z0-9_-]{1,160}$/.test(body.requestId ?? "") || !/^[a-f0-9]{8}(?:[a-f0-9]{56})?$/.test(body.ownerHash ?? "") ||
          !/^[a-f0-9]{64}$/.test(body.workflowHash ?? "") || !/^[a-f0-9]{64}$/.test(body.payloadHash ?? "") ||
          !safeHistoryTimestamp(body.deadlineAt) || Date.parse(body.deadlineAt) <= now || Date.parse(body.deadlineAt) > now + 900_000 ||
          !observableReadFailure(body) || !lease || lease.revokedAt !== null || lease.expiresAt <= now ||
          !state.pending || state.executionPhase !== "awaiting_result" || state.pendingTriggerId !== body.triggerId || state.dispatchAttempt !== body.attempt ||
          lease.startGuardProtocol !== RUN_START_PROTOCOL || !Number.isFinite(lease.mcpWorkStartedAt) ||
          !noPossibleAutomaticWrite(state,body.triggerId)) return json({error:"read_failure_correlation_mismatch"},409);
      const {triggerId,attempt,...read} = body;
      if (lease.failedRead && JSON.stringify(lease.failedRead) !== JSON.stringify(read)) return json({error:"read_failure_conflict"},409);
      lease.failedRead = read;
      await store.save(state);
      return json({observed:true});
    }
    if (request.method === "POST" && path === "/internal/admin/failed-read-recovery") {
      let body;
      try {body=await request.json();} catch {return json({error:"invalid_payload"},400);}
      const proof=body?.proof;
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","sourceEventId","ticketNumber","dryRun","proof"]) ||
          !/^triage-\d+-[a-f0-9-]{36}$/i.test(body.triggerId ?? "") || !Number.isInteger(body.attempt) || body.attempt<1 || body.attempt>3 ||
          !Number.isSafeInteger(body.sourceEventId) || body.sourceEventId<1 || !/^\d{1,24}$/.test(body.ticketNumber ?? "") || typeof body.dryRun!=="boolean" ||
          !isRecord(proof) || !keysAreBounded(proof,["createdFrom","createdTo","ticketNumber","ticketId","captureIds","failedRequestIds","attempts"]) ||
          proof.ticketNumber!==body.ticketNumber || !/^\d{1,24}$/.test(proof.ticketId ?? "") ||
          !safeHistoryTimestamp(proof.createdFrom) || !safeHistoryTimestamp(proof.createdTo) || Date.parse(proof.createdFrom)>=Date.parse(proof.createdTo) ||
          !Array.isArray(proof.attempts) || proof.attempts.length!==body.attempt || !proof.attempts.every((value,index)=>value===index+1) ||
          !Array.isArray(proof.captureIds) || proof.captureIds.length<body.attempt || proof.captureIds.length>15 || new Set(proof.captureIds).size!==proof.captureIds.length ||
          !proof.captureIds.every(id=>/^[a-f0-9-]{36}$/i.test(id)) || !Array.isArray(proof.failedRequestIds) || proof.failedRequestIds.length<1 || proof.failedRequestIds.length>3 ||
          !proof.failedRequestIds.every(id=>/^[a-f0-9-]{36}$/i.test(id))) return json({error:"invalid_recovery_request"},400);
      if (!config.enabled || !config.startupRecoveryEnabled || config.scopeMode!=="new-email-tickets") return json({error:"failed_read_recovery_not_enabled"},409);
      const state=normalizeState(await store.load()),now=Date.now();
      const idle=!(state.pending || state.queuedPending || state.unavailableRetryWindow || state.reconciliationHold || state.sharedRateLimitUntil>now);
      if (!idle && !body.dryRun) return json({error:"coordinator_not_idle"},409);
      const source=store.getDispatchHistoryEvent(body.sourceEventId);
      const leases=state.runWriteLeases.filter(lease=>lease.triggerId===body.triggerId);
      const finalLease=leases.find(lease=>lease.attempt===body.attempt);
      const checks={
        correlated_known_read_failure:source?.event==="batch_failed" && source.resultStatus==="terminal_failure" && source.scopeMode==="new-email-tickets" &&
          source.batchSequence===Number(body.triggerId.split("-")[1]) && source.attempt===body.attempt && source.failureStage==="bounded_query" &&
          source.failureDiagnostics?.some(item=>item.errorCode==="HTTP_ERROR") && !observedTriageDenial({metadata:source}),
        complete_attempt_lineage:leases.length===body.attempt && proof.attempts.every(attempt=>leases.some(lease=>lease.attempt===attempt)),
        no_possible_write:noPossibleAutomaticWrite(state,body.triggerId),
        old_attempts_fenced:leases.length>0 && leases.every(lease=>Number.isFinite(lease.revokedAt) || lease.expiresAt<=now),
        positive_guarded_read:leases.every(lease=>lease.startGuardProtocol===RUN_START_PROTOCOL && Number.isFinite(lease.mcpWorkStartedAt)),
        original_scope:source && proof.createdTo===source.scopeCreatedTo && Date.parse(proof.createdFrom)>=Date.parse(source.scopeCreatedFrom) &&
          finalLease?.scope?.createdFrom===source.scopeCreatedFrom && finalLease?.scope?.createdTo===source.scopeCreatedTo,
        no_prior_recovery:!finalLease?.manualFailedReadRecoveryRequested && !store.hasDispatchHistoryReplay(body.sourceEventId,body.ticketNumber),
        no_intent_or_gap:proof.attempts.every(attempt=>!store.listTriageAgentCaptures(body.triggerId,attempt).some(record=>record.kind==="apply_intent" || record.status!=="complete") &&
          store.listTriageAgentCaptureFailures(body.triggerId,attempt).length===0)
      };
      const blockedBy=Object.entries(checks).filter(([,passed])=>!passed).map(([name])=>name);
      if(blockedBy.length)return json({error:"unambiguous_failed_read_history_required",blockedBy},409);
      let capability;
      try{const response=await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
        if(response?.ok)capability=await response.json();}catch{}
      if(capability?.enforced!==true || capability.startGuardEnforced!==true || capability.startProtocol!==RUN_START_PROTOCOL ||
          capability.terminalReadRenewalProtocol!==TERMINAL_READ_RENEWAL_PROTOCOL)return json({error:"write_guard_not_ready"},409);
      const diagnostics=await engine.deps.agent.getRunDiagnostics(finalLease.runId,finalLease.triggerUrl ?? config.workspaceAgentTriggerUrl);
      if(diagnostics.status!=="completed" || diagnostics.httpStatus!==200 || diagnostics.errorCode || diagnostics.runId!==finalLease.runId) return json({error:"correlated_provider_completion_required"},409);
      const originalScope={mode:"new-email-tickets",source:"EMAIL",createdFrom:source.scopeCreatedFrom,createdTo:source.scopeCreatedTo};
      const scope={...originalScope,targetTicketNumbers:[body.ticketNumber],replayOfEventId:body.sourceEventId};
      if(scopeOverlapsAttention(state,config,scope))return json({error:"overlapping_attention_scope"},409);
      const preview={status:body.dryRun?"recovery_preview":"recovery_scheduled",ticketNumber:body.ticketNumber,sourceEventId:body.sourceEventId,
        scope,priorAttempt:body.attempt,coordinatorIdle:idle,priorFailedRequestIds:proof.failedRequestIds,attentionFencePreserved:true,normalActionReviewRequired:true};
      if(body.dryRun)return json(preview);
      leases.forEach(lease=>{lease.revokedAt ??= now;});finalLease.manualFailedReadRecoveryRequested=true;
      if(!state.needsAttentionScopes.some(value=>JSON.stringify(value)===JSON.stringify(originalScope)))recordReconciliationNeedsAttention(state,originalScope,now,state.retryCount);
      state.triggerSequence+=1;state.pending=true;state.pendingReason="new_message";state.pendingTriggerId=`triage-${state.triggerSequence}-${crypto.randomUUID()}`;
      state.pendingNotificationWindowStartedAt=Date.parse(scope.createdFrom);state.pendingNotificationWindowEndedAt=Date.parse(scope.createdTo);
      state.pendingNotificationLookbackMs=0;state.pendingTriggerScope=scope;state.pendingDispatchWasQueued=false;state.pendingDispatchWaitReason=null;
      state.executionPhase="pending_dispatch";state.dispatchAttempt=0;state.resultDeadlineAt=null;state.dueAt=Math.max(now,state.cooldownUntil);
      state.retryCount=0;state.emptyTargetedRecoveryPending=false;state.pendingTicketOutcomes=null;state.acceptedRunLeaseUnknown=false;
      recordDispatchHistory(state,now,{event:"manual_read_recovery_requested",replayOfEventId:body.sourceEventId,ticketNumber:body.ticketNumber,waitReason:"bounded_recovery",
        failureDiagnostics:proof.failedRequestIds.map(requestId=>({stage:"bounded_query",errorCode:"operator_verified_terminal_reads",itemKey:requestId}))},scope);
      await store.save(state);await store.setAlarm(state.dueAt);return json(preview);
    }
    if (request.method === "POST" && path === "/internal/admin/construction-recovery") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_payload"},400); }
      const proof = body?.proof, captures = body?.captureProof;
      const readTools = ["superops_tickets_query","superops_tickets_triage_evidence_recover","superops_tickets_field_options"];
      const proofKeys = ["conversationId","complete","workflowStepCount","toolNames","elicitationCount","denialObserved",
        "preparationSchemaRejections","resultSchemaRejections","preparationErrorCode","rejectedReasonCode"];
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","sourceEventId","ticketNumber","dryRun","proof","captureProof"]) ||
          typeof body.triggerId!=="string" || !/^triage-\d+-[a-f0-9-]{36}$/i.test(body.triggerId) ||
          !Number.isInteger(body.attempt) || body.attempt<1 || body.attempt>99 ||
          !Number.isSafeInteger(body.sourceEventId) || body.sourceEventId<1 || typeof body.ticketNumber!=="string" ||
          !/^\d{1,24}$/.test(body.ticketNumber) || typeof body.dryRun!=="boolean" || !isRecord(proof) ||
          Object.keys(proof).length!==proofKeys.length || !keysAreBounded(proof,proofKeys) ||
          !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(proof.conversationId ?? "") ||
          proof.complete!==true || proof.elicitationCount!==0 || proof.denialObserved!==false ||
          !Number.isInteger(proof.workflowStepCount) || proof.workflowStepCount<5 || proof.workflowStepCount>32 ||
          !Array.isArray(proof.toolNames) || ![5,6].includes(proof.toolNames.length) || proof.workflowStepCount<proof.toolNames.length ||
          proof.preparationSchemaRejections!==proof.toolNames.length-4 || proof.resultSchemaRejections!==1 ||
          proof.preparationErrorCode!=="missing_action_ticket_number" || proof.rejectedReasonCode!=="plan_validation_failed" ||
          !proof.toolNames.every((name,i)=>name===(i<3?readTools[i]:i===proof.toolNames.length-1?"triage_result_report":"superops_tickets_prepare_triage_plan")) ||
          !isRecord(captures) || !keysAreBounded(captures,["createdFrom","createdTo","ticketNumber","ticketId","captureIds"]) ||
          captures.ticketNumber!==body.ticketNumber || typeof captures.ticketId!=="string" || !/^\d{1,24}$/.test(captures.ticketId) ||
          !Array.isArray(captures.captureIds) || captures.captureIds.length!==3 || new Set(captures.captureIds).size!==3 ||
          !captures.captureIds.every(id=>typeof id==="string" && /^[a-f0-9-]{36}$/.test(id))) return json({error:"invalid_recovery_request"},400);
      if (!config.enabled || !config.startupRecoveryEnabled || config.scopeMode!=="new-email-tickets") return json({error:"construction_recovery_not_enabled"},409);
      const state = normalizeState(await store.load()), now = Date.now();
      const coordinatorIdle = !(state.pending || state.queuedPending || state.unavailableRetryWindow || state.reconciliationHold || state.sharedRateLimitUntil>now);
      if (!coordinatorIdle && !body.dryRun) return json({error:"coordinator_not_idle"},409);
      const source = store.getDispatchHistoryEvent(body.sourceEventId);
      const lease = state.runWriteLeases.find(item=>item.triggerId===body.triggerId && item.attempt===body.attempt);
      const accepted = state.lastAcceptedTrigger?.triggerId===body.triggerId && state.lastAcceptedTrigger?.runId===lease?.runId
        ? state.lastAcceptedTrigger : undefined;
      const conversationUrl = lease?.conversationUrl ?? accepted?.conversationUrl;
      const triggerUrl = lease?.triggerUrl ?? accepted?.triggerUrl ?? config.workspaceAgentTriggerUrl;
      const checks = {
        completed_orphan_correlation: source?.event==="orphan_recovered" && source.agentRunStatus==="completed" && source.failureKind==="ambiguous" &&
          source.scopeMode==="new-email-tickets" && source.batchSequence===Number(body.triggerId.split("-")[1]) && source.attempt===body.attempt &&
          source.failureDiagnostics?.some(item=>item.stage==="agent_callback" && item.errorCode==="result_callback_missing"),
        guarded_completed_read: Boolean(lease && lease.startGuardProtocol===RUN_START_PROTOCOL && Number.isFinite(lease.mcpWorkStartedAt) &&
          lease.queryCompleted===true && Array.isArray(lease.queryTicketNumbers) && lease.queryTicketNumbers.length===1 &&
          lease.queryTicketNumbers[0]===body.ticketNumber && !lease.pendingRead),
        no_write_or_ambiguity: Boolean(lease && Array.isArray(lease.authorizedItems) && lease.authorizedItems.length===0 &&
          !lease.operationReference && !lease.applyIntentObserved && !lease.writeCheckObserved && !lease.rejectedCallbackUnsafe),
        old_attempt_fenced: Boolean(lease && (Number.isFinite(lease.revokedAt) || Number.isFinite(lease.expiresAt) && lease.expiresAt<=now)),
        not_already_recovered: Boolean(lease && !lease.manualConstructionRecoveryRequested),
        stored_provider_run_available: /^apirun_[A-Za-z0-9_-]{1,128}$/.test(lease?.runId ?? ""),
        conversation_correlation: conversationUrl===undefined || conversationUrl===`https://chatgpt.com/c/${proof.conversationId}`,
        original_scope_correlation: Boolean(lease && source && lease.scope?.createdFrom===source.scopeCreatedFrom && lease.scope?.createdTo===source.scopeCreatedTo &&
          captures.createdFrom===source.scopeCreatedFrom && captures.createdTo===source.scopeCreatedTo),
        no_intent_or_capture_gap: !store.listTriageAgentCaptures(body.triggerId,body.attempt).some(record=>record.kind==="apply_intent" || record.status!=="complete") &&
          store.listTriageAgentCaptureFailures(body.triggerId,body.attempt).length===0
      };
      const blockedBy = Object.entries(checks).filter(([,passed])=>!passed).map(([name])=>name);
      if (blockedBy.length) return json({error:"unambiguous_inspected_read_only_construction_required",blockedBy},409);
      const originalScope = state.needsAttentionScopes.find(scope=>scope.mode==="new-email-tickets" && scope.source==="EMAIL" &&
        scope.createdFrom===source.scopeCreatedFrom && scope.createdTo===source.scopeCreatedTo);
      if (!originalScope) return json({error:"matching_attention_fence_not_found"},409);
      const scope = {...originalScope,targetTicketNumbers:[body.ticketNumber],replayOfEventId:body.sourceEventId};
      if (scopeOverlapsAttention(state,config,scope) || store.hasDispatchHistoryReplay(body.sourceEventId,body.ticketNumber)) return json({error:"overlap_or_recovery_already_requested"},409);
      let capability;
      try { const response = await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
        if (response?.ok) capability=await response.json(); } catch { }
      if (capability?.enforced!==true || capability.protocol!==RUN_LEASE_PROTOCOL || capability.startGuardEnforced!==true || capability.startProtocol!==RUN_START_PROTOCOL) return json({error:"write_guard_not_ready"},409);
      const diagnostics = await engine.deps.agent.getRunDiagnostics(lease.runId,triggerUrl);
      if (diagnostics.status!=="completed" || diagnostics.httpStatus!==200 || diagnostics.errorCode ||
          diagnostics.runId!==lease.runId || diagnostics.conversationId!==proof.conversationId) return json({error:"correlated_provider_completion_required"},409);
      const preview = {status:body.dryRun?"recovery_preview":"recovery_scheduled",ticketNumber:body.ticketNumber,sourceEventId:body.sourceEventId,
        scope,priorAttempt:body.attempt,coordinatorIdle,attentionFencePreserved:true,oldAttemptRevoked:!body.dryRun,normalActionReviewRequired:true};
      if (body.dryRun) return json(preview);
      lease.revokedAt ??= now;
      lease.manualConstructionRecoveryRequested = true;
      state.triggerSequence += 1;
      state.pending = true;
      state.pendingReason = "new_message";
      state.pendingTriggerId = `triage-${state.triggerSequence}-${crypto.randomUUID()}`;
      state.pendingNotificationWindowStartedAt = Date.parse(scope.createdFrom);
      state.pendingNotificationWindowEndedAt = Date.parse(scope.createdTo);
      state.pendingNotificationLookbackMs = 0;
      state.pendingTriggerScope = scope;
      state.pendingDispatchWasQueued = false;
      state.pendingDispatchWaitReason = null;
      state.executionPhase = "pending_dispatch";
      state.dispatchAttempt = 0;
      state.resultDeadlineAt = null;
      state.dueAt = Math.max(now,state.cooldownUntil);
      state.retryCount = 0;
      state.emptyTargetedRecoveryPending = false;
      state.pendingTicketOutcomes = null;
      state.acceptedRunLeaseUnknown = false;
      recordDispatchHistory(state,now,{event:"manual_construction_recovery_requested",replayOfEventId:body.sourceEventId,
        ticketNumber:body.ticketNumber,waitReason:"bounded_recovery"},scope);
      await store.save(state);
      await store.setAlarm(state.dueAt);
      return json(preview);
    }
    if (request.method === "POST" && path === "/internal/admin/startup-recovery") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_payload"},400); }
      const proof = body?.proof;
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","sourceEventId","ticketNumber","dryRun","proof"]) ||
          typeof body.triggerId!=="string" || !/^triage-\d+-[a-f0-9-]{36}$/i.test(body.triggerId) ||
          !Number.isInteger(body.attempt) || body.attempt<1 || body.attempt>99 ||
          !Number.isSafeInteger(body.sourceEventId) || body.sourceEventId<1 || typeof body.ticketNumber!=="string" ||
          !/^\d{1,24}$/.test(body.ticketNumber) || typeof body.dryRun!=="boolean" || !isRecord(proof) ||
          !keysAreBounded(proof,["conversationId","complete","workflowStepCount","toolCallCount","elicitationCount","denialObserved","providerErrorCode","providerErrorSubcode","providerCanRetry"]) ||
          !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(proof.conversationId ?? "") ||
          proof.complete!==true || proof.workflowStepCount!==0 || proof.toolCallCount!==0 || proof.elicitationCount!==0 ||
          proof.denialObserved!==false || proof.providerErrorCode!=="hermes_gpt_run_failed" ||
          proof.providerErrorSubcode!=="failed_during_run" || proof.providerCanRetry!==true) return json({error:"invalid_recovery_request"},400);
      if (!config.enabled || !config.startupRecoveryEnabled || config.scopeMode!=="new-email-tickets") return json({error:"startup_recovery_not_enabled"},409);
      const state = normalizeState(await store.load());
      const coordinatorIdle = !(state.pending || state.queuedPending || state.unavailableRetryWindow || state.reconciliationHold || state.sharedRateLimitUntil>Date.now());
      if (!coordinatorIdle && !body.dryRun) return json({error:"coordinator_not_idle"},409);
      const source = store.getDispatchHistoryEvent(body.sourceEventId);
      const lease = state.runWriteLeases.find(item=>item.triggerId===body.triggerId && item.attempt===body.attempt);
      // Older accepted records omitted attempt. The immutable provider run ID
      // must match this exact stored attempt lease before using its URLs.
      const accepted = state.lastAcceptedTrigger?.triggerId===body.triggerId && state.lastAcceptedTrigger?.runId===lease?.runId
        ? state.lastAcceptedTrigger : undefined;
      const conversationUrl = lease?.conversationUrl ?? accepted?.conversationUrl;
      // Historical leases predate URL persistence. The configured channel is
      // only a lookup location; the provider must independently return the
      // exact original lease run ID AND the inspected conversation ID below.
      const triggerUrl = lease?.triggerUrl ?? accepted?.triggerUrl ?? config.workspaceAgentTriggerUrl;
      // Bounded private reasons make a refused preview reviewable without
      // exposing the run credentials, captured content or mutable state.
      const checks = {
        source_failure_correlation: source?.event==="orphan_recovered" && source.agentRunStatus==="failed" && source.failureKind==="ambiguous" &&
          source.scopeMode==="new-email-tickets" && source.batchSequence===Number(body.triggerId.split("-")[1]) && source.attempt===body.attempt &&
          source.failureDiagnostics?.some(item=>item.stage==="agent_callback" && item.errorCode==="result_callback_missing"),
        run_lease_available: Boolean(lease),
        no_activity_observed: startupLeaseUntouched(lease),
        not_already_recovered: lease && !lease.manualStartupRecoveryRequested,
        accepted_run_url_available: Boolean(triggerUrl),
        stored_provider_run_available: /^apirun_[A-Za-z0-9_-]{1,128}$/.test(lease?.runId ?? ""),
        conversation_correlation: conversationUrl===undefined || conversationUrl===`https://chatgpt.com/c/${proof.conversationId}`,
        original_scope_correlation: Boolean(lease && source && lease.scope?.createdFrom===source.scopeCreatedFrom && lease.scope?.createdTo===source.scopeCreatedTo),
        no_intent_or_capture_gap: !store.listTriageAgentCaptures(body.triggerId,body.attempt).some(record=>record.kind==="apply_intent" || record.status!=="complete") &&
          store.listTriageAgentCaptureFailures(body.triggerId,body.attempt).length===0,
        no_callback_or_work: !state.dispatchHistory.some(event=>event.batchSequence===source?.batchSequence && event.attempt===body.attempt &&
          ["result_callback_received","result_callback_rejected","run_work_started"].includes(event.event))
      };
      const blockedBy = Object.entries(checks).filter(([,passed])=>!passed).map(([name])=>name);
      if (blockedBy.length) return json({error:"unambiguous_inspected_startup_required",blockedBy},409);
      const originalScope = state.needsAttentionScopes.find(scope=>scope.mode==="new-email-tickets" && scope.source==="EMAIL" &&
        scope.createdFrom===source.scopeCreatedFrom && scope.createdTo===source.scopeCreatedTo);
      if (!originalScope) return json({error:"matching_attention_fence_not_found"},409);
      const scope = {...originalScope,targetTicketNumbers:[body.ticketNumber],replayOfEventId:body.sourceEventId};
      if (scopeOverlapsAttention(state,config,scope) || store.hasDispatchHistoryReplay(body.sourceEventId,body.ticketNumber)) return json({error:"overlap_or_recovery_already_requested"},409);
      let capability;
      try { const response = await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
        if (response?.ok) capability=await response.json(); } catch { }
      if (capability?.enforced!==true || capability.protocol!==RUN_LEASE_PROTOCOL || capability.startGuardEnforced!==true || capability.startProtocol!==RUN_START_PROTOCOL) return json({error:"write_guard_not_ready"},409);
      const diagnostics = await engine.deps.agent.getRunDiagnostics(lease.runId,triggerUrl);
      if (diagnostics.status!=="failed" || diagnostics.httpStatus!==200 || !["run_failed","dispatch_failed"].includes(diagnostics.errorCode) ||
          diagnostics.runId!==lease.runId || diagnostics.conversationId!==proof.conversationId) return json({error:"correlated_provider_failure_required"},409);
      const preview = {status:body.dryRun?"recovery_preview":"recovery_scheduled",ticketNumber:body.ticketNumber,sourceEventId:body.sourceEventId,
        scope,priorAttempt:body.attempt,coordinatorIdle,attentionFencePreserved:true,oldAttemptRevoked:!body.dryRun,normalActionReviewRequired:true};
      if (body.dryRun) return json(preview);
      const now = Date.now();
      lease.revokedAt ??= now;
      lease.manualStartupRecoveryRequested = true;
      state.triggerSequence += 1;
      state.pending = true;
      state.pendingReason = "new_message";
      state.pendingTriggerId = `triage-${state.triggerSequence}-${crypto.randomUUID()}`;
      state.pendingNotificationWindowStartedAt = Date.parse(scope.createdFrom);
      state.pendingNotificationWindowEndedAt = Date.parse(scope.createdTo);
      state.pendingNotificationLookbackMs = 0;
      state.pendingTriggerScope = scope;
      state.pendingDispatchWasQueued = false;
      state.pendingDispatchWaitReason = null;
      state.executionPhase = "pending_dispatch";
      state.dispatchAttempt = 0;
      state.resultDeadlineAt = null;
      state.dueAt = Math.max(now,state.cooldownUntil);
      state.retryCount = 0;
      state.emptyTargetedRecoveryPending = false;
      state.pendingTicketOutcomes = null;
      state.acceptedRunLeaseUnknown = false;
      recordDispatchHistory(state,now,{event:"manual_startup_recovery_requested",replayOfEventId:body.sourceEventId,
        ticketNumber:body.ticketNumber,operatorConfirmedNoMcpCalls:true,waitReason:"bounded_recovery"},scope);
      await store.save(state);
      await store.setAlarm(state.dueAt);
      return json(preview);
    }
    if (request.method === "POST" && path === "/internal/triage-result-rejected") {
      let body;
      try { body = await request.json(); } catch { return json({error: "invalid_payload"}, 400); }
      if (!isRecord(body) || typeof body.unsafeApplyClaim !== "boolean" || !Array.isArray(body.validationFields) ||
          body.validationFields.length > 8 || !body.validationFields.every(field => typeof field === "string" &&
            /^(?:report|metadata\.mcpExecution(?:\.requestTrace\[\d{1,3}\])?)$/.test(field))) return json({error: "invalid_payload"}, 400);
      const state = normalizeState(await store.load());
      if (!state.pending || state.executionPhase !== "awaiting_result" || state.pendingTriggerId !== body.triggerId ||
          state.dispatchAttempt !== body.attempt) return json({status: "stale_or_unauthorized"}, 409);
      ensureAcceptedWriteLease(state, config);
      const lease = state.runWriteLeases.find(item => item.triggerId === body.triggerId && item.attempt === body.attempt);
      if (lease && body.unsafeApplyClaim) lease.rejectedCallbackUnsafe = true;
      recordDispatchHistory(state, Date.now(), {event: "result_callback_rejected", attempt: body.attempt,
        failureDiagnostics: body.validationFields.map(field => ({stage: "agent_callback",
          errorCode: "invalid_safe_report", message: field}))}, state.pendingTriggerScope);
      await store.save(state);
      return json({observed: true});
    }
    if (request.method === "POST" && path === "/internal/admin/read-recovery") {
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_payload"},400); }
      if (!isRecord(body) || !keysAreBounded(body,["triggerId","attempt","sourceEventId","ticketNumber","dryRun","proof"]) ||
          typeof body.triggerId !== "string" || !/^triage-\d+-[a-f0-9-]{36}$/i.test(body.triggerId) ||
          !Number.isInteger(body.attempt) || body.attempt < 1 || body.attempt > 99 ||
          !Number.isSafeInteger(body.sourceEventId) || body.sourceEventId < 1 ||
          typeof body.ticketNumber !== "string" || !/^\d{1,24}$/.test(body.ticketNumber) || typeof body.dryRun !== "boolean" ||
          !isRecord(body.proof) || !keysAreBounded(body.proof,["requestId","createdFrom","createdTo","captureIds"]) ||
          !/^[A-Za-z0-9_-]{1,160}$/.test(body.proof.requestId ?? "") ||
          !Array.isArray(body.proof.captureIds) || body.proof.captureIds.length < 1 || body.proof.captureIds.length > 5 ||
          !body.proof.captureIds.every(id=>typeof id === "string" && /^[a-f0-9-]{36}$/.test(id))) {
        return json({error:"invalid_recovery_request"},400);
      }
      if (!config.enabled || config.scopeMode !== "new-email-tickets") return json({error:"targeted_triage_not_enabled"},409);
      const state = normalizeState(await store.load());
      if (state.pending || state.queuedPending || state.unavailableRetryWindow || state.reconciliationHold ||
          state.sharedRateLimitUntil > Date.now()) return json({error:"coordinator_not_idle"},409);
      const source = store.getDispatchHistoryEvent(body.sourceEventId);
      const lease = state.runWriteLeases.find(item=>item.triggerId === body.triggerId && item.attempt === body.attempt);
      if (!source || source.event !== "orphan_recovered" || source.agentRunStatus !== "completed" ||
          source.failureKind !== "ambiguous" || source.scopeMode !== "new-email-tickets" ||
          source.batchSequence !== Number(body.triggerId.split("-")[1]) || source.attempt !== body.attempt ||
          !source.failureDiagnostics?.some(item=>item.stage === "agent_callback" && item.errorCode === "result_callback_missing") ||
          !lease || lease.queryTicketNumbers !== undefined || lease.queryCompleted || lease.authorizedItems.length ||
          lease.operationReference || lease.applyIntentObserved || lease.writeCheckObserved || lease.rejectedCallbackUnsafe ||
          lease.manualReadRecoveryRequested || lease.scope?.createdFrom !== source.scopeCreatedFrom ||
          lease.scope?.createdTo !== source.scopeCreatedTo || body.proof.createdFrom !== source.scopeCreatedFrom ||
          body.proof.createdTo !== source.scopeCreatedTo ||
          store.listTriageAgentCaptures(body.triggerId,body.attempt).some(record=>record.kind === "apply_intent")) {
        return json({error:"unambiguous_first_read_only_run_required"},409);
      }
      const originalScope = state.needsAttentionScopes.find(scope=>scope.mode === "new-email-tickets" &&
        scope.source === "EMAIL" && scope.createdFrom === source.scopeCreatedFrom && scope.createdTo === source.scopeCreatedTo);
      if (!originalScope) return json({error:"matching_attention_fence_not_found"},409);
      const scope = {...originalScope,targetTicketNumbers:[body.ticketNumber],replayOfEventId:body.sourceEventId};
      if (scopeOverlapsAttention(state,config,scope)) return json({error:"additional_overlapping_attention_fence"},409);
      let capability;
      try { const response = await config.runLeaseGuardService?.fetch(new Request("https://mcp.internal/internal/triage-run-lease-capability",{signal:AbortSignal.timeout(5000)}));
        if (response?.ok) capability = await response.json(); } catch { }
      if (capability?.protocol !== RUN_LEASE_PROTOCOL || capability.enforced !== true) return json({error:"write_guard_not_ready"},409);
      const preview = {status:body.dryRun ? "recovery_preview" : "recovery_scheduled",ticketNumber:body.ticketNumber,
        sourceEventId:body.sourceEventId,scope,requestId:body.proof.requestId,priorAttempt:body.attempt,
        nextAttempt:body.attempt+1,originalReadIdentityPreserved:true,attentionFencePreserved:true};
      if (body.dryRun) return json(preview);
      const now = Date.now();
      lease.revokedAt ??= now;
      lease.manualReadRecoveryRequested = true;
      // Reuse the original trigger workflow so the MCP GET-resumes the old
      // read journal. Increment the dispatch attempt; never reset its ledger.
      state.pending = true;
      state.pendingReason = "new_message";
      state.pendingTriggerId = body.triggerId;
      state.pendingNotificationWindowStartedAt = Date.parse(scope.createdFrom);
      state.pendingNotificationWindowEndedAt = Date.parse(scope.createdTo);
      state.pendingNotificationLookbackMs = 0;
      state.pendingTriggerScope = scope;
      state.pendingDispatchWasQueued = false;
      state.pendingDispatchWaitReason = null;
      state.executionPhase = "pending_dispatch";
      state.dispatchAttempt = body.attempt;
      state.resultDeadlineAt = null;
      state.dueAt = Math.max(now,state.cooldownUntil);
      state.retryCount = 0;
      state.emptyTargetedRecoveryPending = false;
      state.pendingTicketOutcomes = null;
      state.acceptedRunLeaseUnknown = false;
      recordDispatchHistory(state,now,{event:"manual_read_recovery_requested",attempt:body.attempt+1,
        replayOfEventId:body.sourceEventId,ticketNumber:body.ticketNumber,waitReason:"bounded_recovery",
        failureDiagnostics:[{stage:"bounded_query",errorCode:"operator_verified_first_read_only",itemKey:body.proof.requestId}]},scope);
      await store.save(state);
      await store.setAlarm(state.dueAt);
      return json(preview);
    }
    if (request.method === "POST" && path === "/internal/admin/run/recover") {
      let body;
      try { body = await request.json(); } catch { return json({error: "invalid_payload"}, 400); }
      const state = normalizeState(await store.load());
      const accepted = state.lastAcceptedTrigger;
      if (!isRecord(body) || typeof body.triggerId !== "string" || typeof body.runId !== "string" ||
          body.triggerId !== state.pendingTriggerId || body.runId !== accepted?.runId ||
          typeof body.dryRun !== "boolean") return json({error: "exact_active_run_required"}, 409);
      const now = Date.now();
      ensureAcceptedWriteLease(state, config);
      const lease = state.runWriteLeases.find(value => value.triggerId === accepted?.triggerId && value.attempt === (accepted?.attempt ?? state.dispatchAttempt));
      const preview = {triggerId: accepted.triggerId, runId: accepted.runId, scope: lease?.scope,
        expired: Boolean(lease && now >= lease.expiresAt), action: "revoke_write_permission_and_quarantine_exact_scope", replay: false};
      if (body.dryRun) return json(preview);
      const result = await recoverExpiredWriteLease(engine, state, now);
      return json(result ?? {error: "write_guard_not_ready_or_run_not_expired"}, result ? 200 : 409);
    }
    if (request.method === "POST" && path === "/internal/admin/replay") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "invalid_payload" }, 400);
      }
      if (!isRecord3(body) || !keysAreBounded(body, ["sourceEventId", "ticketNumber", "confirmNoMcpCalls"]) ||
          boundedInteger2(body.sourceEventId, 1) === null || typeof body.ticketNumber !== "string" ||
          !SAFE_TICKET_NUMBER_PATTERN.test(body.ticketNumber) || body.confirmNoMcpCalls !== true) {
        return json({ error: "invalid_replay_request" }, 400);
      }
      if (!config.enabled || config.scopeMode !== "new-email-tickets") return json({ error: "targeted_triage_not_enabled" }, 409);
      const state = await store.load();
      const queuedWorkIsExplicitlyHeld = state.queuedPending && state.queuedBlockedByAttention && state.attentionBlockedWindow !== null;
      if (state.pending || state.queuedPending && !queuedWorkIsExplicitlyHeld || state.unavailableRetryWindow !== null || state.reconciliationHold !== null || state.sharedRateLimitUntil !== null && state.sharedRateLimitUntil > Date.now()) {
        return json({ error: "coordinator_not_idle" }, 409);
      }
      const sourceEventId = body.sourceEventId;
      const sourceEvent = store.getDispatchHistoryEvent(sourceEventId);
      if (!sourceEvent || sourceEvent.event !== "orphan_recovered" || sourceEvent.agentRunStatus !== "failed" ||
          sourceEvent.failureKind !== "ambiguous" || sourceEvent.scopeMode !== "new-email-tickets" ||
          !sourceEvent.failureDiagnostics?.some((item) => item.stage === "agent_callback" && item.errorCode === "result_callback_missing") ||
          !sourceEvent.scopeCreatedFrom || !sourceEvent.scopeCreatedTo) {
        return json({ error: "eligible_failed_run_not_found" }, 409);
      }
      const originalScope = state.needsAttentionScopes.find((scope) => scope.mode === "new-email-tickets" &&
        scope.createdFrom === sourceEvent.scopeCreatedFrom && scope.createdTo === sourceEvent.scopeCreatedTo && scope.source === "EMAIL");
      if (!originalScope) return json({ error: "matching_attention_fence_not_found" }, 409);
      if (store.hasDispatchHistoryReplay(sourceEventId, body.ticketNumber)) {
        return json({ error: "replay_already_requested" }, 409);
      }
      const scope = {
        ...originalScope,
        targetTicketNumbers: [body.ticketNumber],
        replayOfEventId: sourceEventId
      };
      if (scopeOverlapsAttention(state, config, scope)) return json({ error: "additional_overlapping_attention_fence" }, 409);
      const now = Date.now();
      state.triggerSequence += 1;
      state.pending = true;
      state.pendingReason = "new_message";
      state.pendingTriggerId = `triage-${state.triggerSequence}-${crypto.randomUUID()}`;
      state.pendingNotificationWindowStartedAt = Date.parse(scope.createdFrom);
      state.pendingNotificationWindowEndedAt = Date.parse(scope.createdTo);
      state.pendingNotificationLookbackMs = 0;
      state.pendingTriggerScope = scope;
      state.pendingDispatchWasQueued = false;
      state.pendingDispatchWaitReason = null;
      state.executionPhase = "pending_dispatch";
      state.dispatchAttempt = 0;
      state.resultDeadlineAt = null;
      state.dueAt = now;
      state.retryCount = 0;
      state.emptyTargetedRecoveryPending = false;
      state.pendingTicketOutcomes = null;
      state.acceptedRunLeaseUnknown = false;
      state.lastNotificationAt = now;
      recordDispatchHistory(state, now, {
        event: "manual_replay_requested",
        replayOfEventId: sourceEventId,
        ticketNumber: body.ticketNumber,
        operatorConfirmedNoMcpCalls: true,
        waitReason: "bounded_recovery"
      }, scope);
      await store.save(state);
      await store.setAlarm(now);
      logger().warn("triage_manual_ticket_replay_requested", {
        sourceEventId,
        ticketNumber: body.ticketNumber,
        triggerId: state.pendingTriggerId,
        createdFrom: scope.createdFrom,
        createdTo: scope.createdTo,
        operatorConfirmedNoMcpCalls: true
      });
      return json({ status: "replay_scheduled", triggerId: state.pendingTriggerId, ticketNumber: body.ticketNumber, sourceEventId }, 202);
    }
    if (request.method === "POST" && path === "/internal/history/reset") {
      const state = normalizeState(await store.load());
      let resetRunStatus = null;
      if (state.pending && state.executionPhase !== "retry_wait") {
        return json({
          error: "history_reset_requires_idle",
          pending: state.pending,
          queuedPending: state.queuedPending,
          phase: state.executionPhase
        }, 409);
      }
      if (state.pending && state.lastAcceptedTrigger?.runId) {
        const diagnostics = await new WorkspaceAgentTriggerClient(
          config,
          boundWorkerFetch,
          logger()
        ).getRunDiagnostics(state.lastAcceptedTrigger.runId, state.lastAcceptedTrigger.triggerUrl);
        resetRunStatus = diagnostics.status;
        if (diagnostics.status !== "completed" && diagnostics.status !== "failed") {
          return json({
            error: "history_reset_requires_idle",
            pending: state.pending,
            queuedPending: state.queuedPending,
            phase: state.executionPhase,
            agentRunStatus: diagnostics.status
          }, 409);
        }
      }
      try {
        const clearedEventCount = store.clearDispatchHistory();
        const preservedPending = state.pending || state.queuedPending || state.unavailableRetryWindow !== null;
        const preservedNotificationFingerprints = state.seenNotificationFingerprints.length;
        const preservedSubscription = state.subscription !== null;
        state.dispatchHistory = [];
        state.dispatchHistorySequence = 0;
        state.lastAcceptedTrigger = null;
        state.lastResultReport = null;
        state.lastFailure = null;
        state.lastLifecycleEvent = null;
        state.lifecycleRecoveryRequested = false;
        state.lastHistoryPrunedAt = Date.now();
        state.lastNotificationBatchAt = null;
        state.lastAcceptedNotificationAt = null;
        state.lastRejectedNotificationAt = null;
        state.lastDuplicateNotificationAt = null;
        state.acceptedNotificationCount = 0;
        state.rejectedNotificationCount = 0;
        state.duplicateNotificationCount = 0;
        state.lastGraphSweepMessageCount = 0;
        state.lastGraphSweepErrorAt = null;
        if (!preservedPending) state.pendingTicketOutcomes = null;
        await store.save(state);
        if (preservedPending) {
          const nextAt = safeCoordinatorNextAt(state);
          await store.setAlarm(nextAt === null ? Date.now() : Math.max(Date.now(), nextAt));
        }
        logger().info("triage_dispatch_history_reset", {
          clearedEventCount,
          preservedPending,
          resetRunStatus,
          preservedNotificationFingerprints,
          preservedSubscription,
          lastGraphSweepAt: state.lastGraphSweepAt === null ? null : new Date(state.lastGraphSweepAt).toISOString()
        });
        return json({
          ok: true,
          clearedEventCount,
          clearedAt: (/* @__PURE__ */ new Date()).toISOString(),
          dispatchHistoryCount: 0,
          preservedPending,
          resetRunStatus,
          preservedNotificationFingerprints,
          preservedSubscription,
          preservedLastGraphSweepAt: state.lastGraphSweepAt === null ? null : new Date(state.lastGraphSweepAt).toISOString()
        });
      } catch (error) {
        logger().warn("triage_dispatch_history_reset_failed", {
          reason: error instanceof Error ? error.name : "unknown"
        });
        return json({ error: "history_reset_failed" }, 503);
      }
    }
    if (request.method === "POST" && path === "/internal/notifications") {
      let collection;
      try {
        collection = await request.json();
      } catch {
        return json({ error: "invalid_payload" }, 400);
      }
      const startedAt = Date.now();
      const result = await engine.accept(collection);
      const notificationCount = Array.isArray(collection.value) ? collection.value.length : 0;
      await tryRecordHistory(store, {
        event: "notification_batch_processed",
        batchSequence: null,
        scopeMode: config.scopeMode,
        notificationCount: notificationCount > 0 ? notificationCount : void 0,
        discoveredCount: notificationCount,
        acceptedCount: result.accepted,
        duplicateCount: result.duplicates,
        rejectedCount: result.rejected,
        scheduledAt: result.scheduledAt === null ? void 0 : new Date(result.scheduledAt).toISOString(),
        durationMs: Math.max(0, Date.now() - startedAt),
        phaseStatus: result.accepted > 0 ? "updated" : "idle"
      });
      logger().info("graph_notifications_registered", {
        accepted: result.accepted,
        duplicates: result.duplicates,
        rejected: result.rejected,
        lifecycleEvents: result.lifecycleEvents.length,
        scheduledAtPresent: result.scheduledAt !== null
      });
      return json(result, 202);
    }
    if (request.method === "GET" && path === "/internal/status") {
      const state = await store.load();
      const status = safeCoordinatorStatus(
        state,
        Date.now(),
        state.dispatchHistory.slice(-MAX_DISPATCH_HISTORY),
        state.dispatchHistory.length
      );
      const age = state.executionPhase === "awaiting_result" ? acceptedRunAgeMs(state, Date.now()) : null;
      const review = config.queueReviewEnabled && config.queueReader ? await this.state.storage.get(QUEUE_REVIEW_KEY) : null;
      const queueReview = publicQueueReview(review);
      if (queueReview) queueReview.recovery = recoverySummary(state,config,review,Date.now());
      return json({...status, queueReview, mailboxes: {
        primary: safeInboxStatus(state),
        secondary: hasTaskGroupInbox(config) ? safeInboxStatus(state.taskGroupInbox) : null
      }, runLease: {protocol: RUN_LEASE_PROTOCOL, recoveryEnabled: config.runLeaseExpiryEnabled,
        acceptedAgeMs: age, expiresAt: state.lastAcceptedTrigger?.acceptedAt ? new Date(Date.parse(state.lastAcceptedTrigger.acceptedAt) + config.acceptedRunMaxAgeMs).toISOString() : null,
        stalled: age !== null && age >= config.acceptedRunMaxAgeMs,
        reason: age !== null && age >= config.acceptedRunMaxAgeMs ? "awaiting_expiry_recovery_or_guard_readiness" : null}});
    }
    if (request.method === "GET" && path === "/internal/history") {
      const url = new URL(request.url);
      if (url.searchParams.has("filter")) {
        const relevantHistoryQuery = parseRelevantHistoryQuery(url.searchParams);
        if (!relevantHistoryQuery.ok) return json(relevantHistoryQuery.error, 400);
        try {
          return json(store.listRelevantDispatchHistory(
            relevantHistoryQuery.afterEventId,
            relevantHistoryQuery.limit,
            relevantHistoryQuery.throughEventId
          ));
        } catch (error) {
          console.warn("triage_relevant_history_read_failed", {
            reason: error instanceof Error ? error.name : "unknown"
          });
          return json({ error: "history_unavailable" }, 503);
        }
      }
      const historyQuery = parseHistoryQuery(url.searchParams);
      if (!historyQuery.ok) return json(historyQuery.error, 400);
      const requestedLimit = Number(url.searchParams.get("limit") ?? "96");
      const limit = Number.isInteger(requestedLimit) ? Math.min(MAX_DISPATCH_HISTORY_PAGE_SIZE, Math.max(1, requestedLimit)) : 96;
      const beforeEventId = historyQuery.beforeEventId;
      try {
        const page = store.listDispatchHistory(limit, beforeEventId);
        if (page.events.length > 0 || beforeEventId !== void 0) return json(page);
        const state = await store.load();
        return json({
          events: state.dispatchHistory.slice(-limit),
          hasMore: false,
          nextBeforeEventId: null
        });
      } catch (error) {
        console.warn("triage_dispatch_history_read_failed", {
          reason: error instanceof Error ? error.name : "unknown"
        });
        return json({ error: "history_unavailable" }, 503);
      }
    }
    if (request.method === "POST" && path === "/internal/maintenance") {
      const maintenanceStartedAt = Date.now();
      await tryRecordHistory(store, {
        event: "maintenance_started",
        batchSequence: null,
        scopeMode: config.scopeMode,
        source: "cron_maintenance"
      }, maintenanceStartedAt);
      await this.maybePruneDispatchHistory(config, store);
      try {
        const subscriptionStartedAt = Date.now();
        const subscription = await engine.maintainSubscription();
        const subscriptionState = await store.load();
        await tryRecordHistory(store, {
          event: subscription.status === "failed" ? "subscription_maintenance_failed" : "subscription_maintenance_completed",
          batchSequence: null,
          scopeMode: config.scopeMode,
          source: "cron_maintenance",
          phaseStatus: subscription.status,
          httpStatus: subscription.httpStatus,
          errorType: subscription.errorType,
          errorCode: subscription.errorCode,
          upstreamRequestId: subscription.upstreamRequestId,
          failureDiagnostics: subscription.failureDiagnostics,
          subscriptionExpirationAt: subscriptionState.subscription?.expirationDateTime,
          durationMs: Math.max(0, Date.now() - subscriptionStartedAt)
        });
        const sweepStartedAt = Date.now();
        const sweep = await engine.sweepRecentMessages();
        await tryRecordHistory(store, {
          event: sweep.status === "failed" ? "graph_sweep_failed" : "graph_sweep_completed",
          batchSequence: null,
          scopeMode: config.scopeMode,
          source: "cron_maintenance",
          phaseStatus: sweep.status,
          discoveredCount: sweep.discovered,
          acceptedCount: sweep.accepted,
          duplicateCount: sweep.duplicates,
          rejectedCount: sweep.rejected,
          partial: sweep.partial,
          httpStatus: sweep.httpStatus,
          errorType: sweep.errorType,
          errorCode: sweep.errorCode,
          upstreamRequestId: sweep.upstreamRequestId,
          failureDiagnostics: sweep.failureDiagnostics,
          durationMs: Math.max(0, Date.now() - sweepStartedAt)
        });
        const alarmStartedAt = Date.now();
        const alarmState = await store.load();
        await tryRecordHistory(store, {
          event: "alarm_started",
          batchSequence: null,
          scopeMode: config.scopeMode,
          source: "cron_maintenance",
          scheduledAt: safeCoordinatorNextAt(alarmState) === null ? void 0 : new Date(safeCoordinatorNextAt(alarmState)).toISOString(),
          alarmLatenessMs: safeCoordinatorNextAt(alarmState) === null ? void 0 : Math.max(0, alarmStartedAt - safeCoordinatorNextAt(alarmState))
        }, alarmStartedAt);
        let processed;
        try {
          processed = await engine.processAlarm();
        } catch (error) {
          const nextAt = await this.rearmAlarm(Date.now() + 6e4);
          await tryRecordHistory(store, {
            event: "alarm_failed",
            batchSequence: null,
            scopeMode: config.scopeMode,
            source: "cron_maintenance",
            phaseStatus: "failed",
            failureKind: "transient",
            errorType: error instanceof Error ? error.name : "unknown",
            nextAt: new Date(nextAt).toISOString(),
            durationMs: Math.max(0, Date.now() - alarmStartedAt)
          });
          logger().warn("coordinator_maintenance_processing_failed", {
            reason: error instanceof Error ? error.name : "unknown",
            nextAt: new Date(nextAt).toISOString()
          });
          processed = { status: "retry_scheduled", nextAt };
        }
        if (processed.status !== "retry_scheduled" || processed.triggerId !== void 0) {
          await tryRecordHistory(store, {
            event: "alarm_completed",
            batchSequence: null,
            scopeMode: config.scopeMode,
            source: "cron_maintenance",
            phaseStatus: processed.status,
            nextAt: processed.nextAt === void 0 ? void 0 : new Date(processed.nextAt).toISOString(),
            durationMs: Math.max(0, Date.now() - alarmStartedAt)
          });
        }
        if (subscription.status === "failed" || sweep.status === "failed") {
          await this.rearmAlarm(Date.now() + 6e4);
        }
        logger().info("coordinator_maintenance_state", safeCoordinatorStateFields(await store.load(), Date.now()));
        logger().info("coordinator_maintenance_sweep", {
          status: sweep.status,
          discovered: sweep.discovered,
          accepted: sweep.accepted,
          duplicates: sweep.duplicates,
          rejected: sweep.rejected,
          partial: sweep.partial
        });
        logger().info("coordinator_maintenance_processed", {
          status: processed.status,
          triggerId: processed.triggerId ?? null,
          nextAt: processed.nextAt === void 0 ? null : new Date(processed.nextAt).toISOString()
        });
        await tryRecordHistory(store, {
          event: "maintenance_completed",
          batchSequence: null,
          scopeMode: config.scopeMode,
          source: "cron_maintenance",
          phaseStatus: "complete",
          nextAt: processed.nextAt === void 0 ? void 0 : new Date(processed.nextAt).toISOString(),
          durationMs: Math.max(0, Date.now() - maintenanceStartedAt)
        });
        return json({ subscription, sweep, processed });
      } catch (error) {
        const nextAt = await this.rearmAlarm(Date.now() + 6e4);
        await tryRecordHistory(store, {
          event: "maintenance_failed",
          batchSequence: null,
          scopeMode: config.scopeMode,
          source: "cron_maintenance",
          phaseStatus: "failed",
          failureKind: "transient",
          errorType: error instanceof Error ? error.name : "unknown",
          nextAt: new Date(nextAt).toISOString(),
          durationMs: Math.max(0, Date.now() - maintenanceStartedAt)
        });
        logger().warn("coordinator_maintenance_processing_failed", {
          reason: error instanceof Error ? error.name : "unknown",
          nextAt: new Date(nextAt).toISOString()
        });
        return json({ error: "maintenance_failed", nextAt: new Date(nextAt).toISOString() }, 500);
      }
    }
    if (request.method === "POST" && path === "/internal/triage-result") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "invalid_payload" }, 400);
      }
      const report = parseTriageResultReport(body);
      if (!report) return json({ error: "invalid_safe_report" }, 400);
      const result = await engine.reportResult(report);
      const metadata = report.metadata ?? {};
      const ticketNumberLog = loggedTicketNumbers(metadata.ticketOutcomes);
      logger().info("triage_result_recorded", {
        status: result.status,
        batchSequence: loggedBatchSequence(result.triggerId),
        nextAt: result.nextAt === void 0 ? null : new Date(result.nextAt).toISOString(),
        reportedStatus: report.status,
        retryAfterSeconds: report.retryAfterSeconds ?? null,
        failureStage: metadata.failureStage ?? null,
        operationIdPresent: metadata.operationId !== void 0,
        resultReferencePresent: metadata.resultReference !== void 0,
        ticketsConsidered: metadata.ticketsConsidered ?? null,
        ticketsCompleted: metadata.ticketsCompleted ?? null,
        ticketsDeferred: metadata.ticketsDeferred ?? null,
        ticketOutcomeCount: metadata.ticketOutcomes?.length ?? null,
        ticketNumbers: ticketNumberLog.ticketNumbers,
        ticketNumbersTruncated: ticketNumberLog.ticketNumbersTruncated,
        superopsAttempts: metadata.superopsAttempts ?? null,
        superopsRetries: metadata.superopsRetries ?? null,
        runDurationMs: metadata.runDurationMs ?? null,
        failureDiagnosticCount: metadata.failureDiagnostics?.length ?? 0,
        mcpExecutionPresent: metadata.mcpExecution !== void 0,
        mcpRequestCount: metadata.mcpExecution?.requestTrace?.length ?? null,
        mcpRetryCount: metadata.mcpExecution?.retryTrace?.length ?? null,
        mcpRequestTraceTruncated: metadata.mcpExecution?.requestTraceTruncated ?? null
      });
      return json(result);
    }
    if (request.method === "POST" && path === "/internal/triage-apply-intent") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ status: "invalid_report" }, 400);
      }
      const report = parseTriageApplyIntentReport(body);
      if (!report) return json({ status: "invalid_report" }, 400);
      const state = await store.load();
      if (!state.pending || state.executionPhase !== "awaiting_result" ||
          state.pendingTriggerId !== report.triggerId || state.dispatchAttempt !== report.attempt) {
        return json({
          status: "stale_or_unauthorized",
          triggerId: report.triggerId,
          attempt: report.attempt
        }, 409);
      }
      ensureAcceptedWriteLease(state, config);
      const lease = state.runWriteLeases.find(item => item.triggerId === report.triggerId && item.attempt === report.attempt);
      if (lease) { lease.applyIntentObserved = true; lease.intentUnsettled = true; }
      await store.save(state);
      const saved = store.storeTriageAgentCapture({
        triggerId: report.triggerId,
        attempt: report.attempt,
        kind: "apply_intent",
        payload: {
          triggerId: report.triggerId,
          attempt: report.attempt,
          applyArguments: report.applyArguments
        }
      });
      return json({
        status: saved.status,
        triggerId: report.triggerId,
        attempt: report.attempt,
        expiresAt: saved.expiresAt === void 0 ? void 0 : new Date(saved.expiresAt).toISOString()
      }, saved.status === "recorded" || saved.status === "duplicate" ? 200 : 409);
    }
    if (request.method === "GET" && path === "/internal/agent-capture") {
      const url = new URL(request.url);
      const allowed = new Set(["triggerId", "batchSequence", "attempt"]);
      if ([...url.searchParams.keys()].some((key) => !allowed.has(key)) ||
          [...allowed].some((key) => url.searchParams.getAll(key).length > 1)) {
        return json({ error: "invalid_capture_query" }, 400);
      }
      const hasTriggerId = url.searchParams.has("triggerId");
      const hasBatchSequence = url.searchParams.has("batchSequence");
      const attempt = Number(url.searchParams.get("attempt"));
      if (hasTriggerId === hasBatchSequence || !url.searchParams.has("attempt") ||
          !Number.isInteger(attempt) || attempt < 1 || attempt > 100) {
        return json({ error: "invalid_trigger_or_attempt" }, 400);
      }
      let triggerId = url.searchParams.get("triggerId") ?? "";
      if (hasBatchSequence) {
        const rawBatchSequence = url.searchParams.get("batchSequence") ?? "";
        const batchSequence = Number(rawBatchSequence);
        if (!/^\d{1,10}$/.test(rawBatchSequence) || !Number.isSafeInteger(batchSequence) || batchSequence < 1) {
          return json({ error: "invalid_trigger_or_attempt" }, 400);
        }
        const lookup = store.lookupTriageAgentCaptureTriggerId(batchSequence, attempt);
        if (lookup.status === "ambiguous") return json({ error: "ambiguous_capture_sequence" }, 409);
        if (lookup.status !== "found") return json({ error: "capture_not_found" }, 404);
        triggerId = lookup.triggerId;
      }
      if (!TRIGGER_ID_PATTERN.test(triggerId)) return json({ error: "invalid_trigger_or_attempt" }, 400);
      const records = store.listTriageAgentCaptures(triggerId, attempt);
      const captureFailures = store.listTriageAgentCaptureFailures(triggerId, attempt);
      const presentKinds = records.filter((record) => record.status === "complete").map((record) => record.kind);
      const missingKinds = ["agent_input"].filter((kind) => !presentKinds.includes(kind));
      const captureFailureCount = captureFailures.length;
      const incompleteRecords = records.some((record) => record.status !== "complete");
      return json({
        triggerId,
        attempt,
        retentionDays: 7,
        records,
        captureFailures,
        captureFailureCount,
        presentKinds,
        missingKinds,
        optionalKinds: ["apply_intent"],
        complete: missingKinds.length === 0 && !incompleteRecords && captureFailureCount === 0,
        truncated: missingKinds.length > 0 || incompleteRecords || captureFailureCount > 0,
        truncationReason: captureFailureCount > 0 ? "captureWriteFailure" : incompleteRecords ? "capturePayloadIncomplete" : missingKinds.length > 0 ? "requiredCaptureMissing" : null
      });
    }
    return json({ error: "not_found" }, 404);
  }
  async alarm() {
    try {
      await this.exclusive(() => this.handleAlarm());
    } catch (error) {
      const nextAt = await this.rearmAlarm(Date.now() + 6e4);
      const config = loadConfig(this.env);
      const store = new DurableObjectStore(this.state.storage);
      await tryRecordHistory(store, {
        event: "alarm_failed",
        batchSequence: null,
        scopeMode: config.scopeMode,
        source: "cloudflare_alarm",
        phaseStatus: "failed",
        failureKind: "transient",
        errorType: error instanceof Error ? error.name : "unknown",
        nextAt: new Date(nextAt).toISOString()
      });
      logger().warn("coordinator_alarm_failed_rearmed", {
        reason: error instanceof Error ? error.name : "unknown",
        nextAt: new Date(nextAt).toISOString()
      });
    }
  }
  async handleAlarm() {
    const config = loadConfig(this.env);
    const store = new DurableObjectStore(this.state.storage);
    const graph = new GraphSubscriptionManager(config, boundWorkerFetch, logger());
    const engine = new CoordinatorEngine({
      config,
      store,
      graph,
      agent: new WorkspaceAgentTriggerClient(
        config,
        boundWorkerFetch,
        logger(),
        (record) => store.storeTriageAgentCapture(record)
      ),
      logger: logger()
    });
    const startedAt = Date.now();
    const before = await store.load();
    await tryRecordHistory(store, {
      event: "alarm_started",
      batchSequence: null,
      scopeMode: config.scopeMode,
      source: "cloudflare_alarm",
      scheduledAt: safeCoordinatorNextAt(before) === null ? void 0 : new Date(safeCoordinatorNextAt(before)).toISOString(),
      alarmLatenessMs: safeCoordinatorNextAt(before) === null ? void 0 : Math.max(0, startedAt - safeCoordinatorNextAt(before))
    }, startedAt);
    await this.maybePruneDispatchHistory(config, store);
    const processed = await engine.processAlarm();
    await tryRecordHistory(store, {
      event: "alarm_completed",
      batchSequence: null,
      scopeMode: config.scopeMode,
      source: "cloudflare_alarm",
      phaseStatus: processed.status,
      nextAt: processed.nextAt === void 0 ? void 0 : new Date(processed.nextAt).toISOString(),
      durationMs: Math.max(0, Date.now() - startedAt)
    });
    logger().info("coordinator_alarm_state", safeCoordinatorStateFields(await store.load(), Date.now()));
    logger().info("coordinator_alarm_processed", {
      status: processed.status,
      triggerId: processed.triggerId ?? null,
      nextAt: processed.nextAt === void 0 ? null : new Date(processed.nextAt).toISOString()
    });
  }
};

// src/http.ts
function validationTokenResponse(token) {
  return new Response(token, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}
__name(validationTokenResponse, "validationTokenResponse");
async function handleGraphWebhook(request, sink) {
  const url = new URL(request.url);
  const validationToken = url.searchParams.get("validationToken");
  if (validationToken !== null) return validationTokenResponse(validationToken);
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response("Invalid notification payload", { status: 400 });
  }
  const collection = selectNotificationCollection(body);
  if (!collection) return new Response("Invalid notification payload", { status: 400 });
  return sink.enqueue(collection);
}
__name(handleGraphWebhook, "handleGraphWebhook");

// src/index.ts
function json2(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
__name(json2, "json");
function coordinator(env) {
  const id = env.TRIAGE_COORDINATOR.idFromName("supportdesk-global");
  return env.TRIAGE_COORDINATOR.get(id);
}
__name(coordinator, "coordinator");
function constantTimeEqual(expected, actual) {
  if (actual === void 0 || expected.length !== actual.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ actual.charCodeAt(index);
  }
  return difference === 0;
}
__name(constantTimeEqual, "constantTimeEqual");
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const config = loadConfig(env);
    if (url.pathname === "/health" && request.method === "GET") {
      const coordinatorResponse = await coordinator(env).fetch(
        new Request("https://coordinator.internal/internal/status")
      );
      const coordinatorStatus = coordinatorResponse.ok ? await coordinatorResponse.json() : { statusAvailable: false };
      return json2({
        ok: true,
        automatedTriageTriggerEnabled: config.enabled,
        triageScopeMode: config.scopeMode,
        triageFastTargetedModeEnabled: config.fastTargetedModeEnabled,
        triageFastDebounceMs: config.debounceMs,
        triageFastIngestionGraceMs: config.fastIngestionGraceMs,
        triageNewEmailLookbackMs: config.newEmailLookbackMs,
        triageFastNewEmailLookbackMs: config.fastNewEmailLookbackMs,
        triageResultCallbackEnabled: config.resultCallbackEnabled,
        triageResultWatchdogMs: config.resultWatchdogMs,
        triageResultPollDueGatingEnabled: config.resultPollDueGatingEnabled,
        triageAgentTimingTelemetryEnabled: config.agentTimingTelemetryEnabled,
        triageStaleRunRecoveryEnabled: config.staleRunRecoveryEnabled,
        triageAcceptedRunMaxAgeMs: config.acceptedRunMaxAgeMs,
        triageConfigurationRetryExitEnabled: config.configurationRetryExitEnabled,
        triageAttentionTailIsolationEnabled: config.attentionTailIsolationEnabled,
        triageQueueCheckEnabled: config.queueCheckEnabled && !!config.queueReader,
        triageQueueReviewEnabled: config.queueReviewEnabled && !!config.queueReader,
        triageBurstWindowLimit: config.queueCheckEnabled && config.queueReader ? config.burstLimit : 0,
        triageQueueRecoveryEnabled: queueRecoveryEnabled(config),
        triageDelayedEmailLookbackMs: config.delayedEmailLookbackMs,
        triageQueueRecoveryMaxAgeMs: RECOVERY_MAX_AGE,
        triageQueueNoteRefreshMs: REVIEW_REFRESH,
        triageHoldCapacity: MAX_RECONCILIATION_HOLDS,
        triageStartupRecoveryEnabled: config.startupRecoveryEnabled,
        triagePrewriteReassessmentEnabled: config.prewriteReassessmentEnabled,
        triagePrewriteReassessmentProtocol: PREWRITE_REASSESSMENT_PROTOCOL,
        triagePrewriteReassessmentMaxRetries: 2,
        triagePrewriteReassessmentDeadlineMs: 600000,
        triagePendingReadStatusProtocol: "dispatcher-read-status-v1",
        triageCompletedQueryCallbackGuardProtocol: "completed-query-callback-v1",
        triageTerminalReadRenewalProtocol: TERMINAL_READ_RENEWAL_PROTOCOL,
        triageSubsetOperationProtocol: SUBSET_OPERATION_PROTOCOL,
        triageStartupMaxRetries: 2,
        triageStartupDeadlineMs: 600000,
        triageGraphSweepEnabled: config.graphSweepEnabled,
        triageGraphSweepLookbackMs: config.graphSweepLookbackMs,
        triageGraphSweepMaxMessages: config.graphSweepMaxMessages,
        triageHistoryRetentionDays: config.historyRetentionDays,
        triageHistoryMaxRows: config.historyMaxRows,
        triageAgentCaptureEnabled: Boolean(config.triageCaptureReadToken),
        consumesEmailBodies: false,
        callsSuperOpsDirectly: false,
        coordinator: coordinatorStatus
      });
    }
    if (url.pathname === "/history" && request.method === "GET") {
      if (url.searchParams.has("filter")) {
        const relevantHistoryQuery = parseRelevantHistoryQuery(url.searchParams);
        if (!relevantHistoryQuery.ok) return json2(relevantHistoryQuery.error, 400);
      }
      const historyQuery = parseHistoryQuery(url.searchParams);
      if (!url.searchParams.has("filter") && !historyQuery.ok) {
        return json2(historyQuery.error, 400);
      }
      const coordinatorResponse = await coordinator(env).fetch(
        new Request(`https://coordinator.internal/internal/history${url.search}`)
      );
      if (!coordinatorResponse.ok) {
        return json2({ error: "history_unavailable" }, 503);
      }
      return coordinatorResponse;
    }
    if (url.pathname === "/admin/agent-capture") {
      const privateJson = (body, status = 200) => new Response(JSON.stringify(body), {
        status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store, private"
        }
      });
      if (request.method !== "GET") return privateJson({ error: "method_not_allowed" }, 405);
      if (!config.triageCaptureReadToken) return privateJson({ error: "capture_read_not_configured" }, 503);
      const authorization = request.headers.get("Authorization");
      const actualToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!constantTimeEqual(config.triageCaptureReadToken, actualToken)) return privateJson({ error: "unauthorized" }, 401);
      const allowed = new Set(["triggerId", "batchSequence", "attempt"]);
      if ([...url.searchParams.keys()].some((key) => !allowed.has(key)) ||
          [...url.searchParams.keys()].some((key) => url.searchParams.getAll(key).length > 1) ||
          url.searchParams.getAll("attempt").length !== 1) {
        return privateJson({ error: "invalid_query" }, 400);
      }
      const triggerId = url.searchParams.get("triggerId") ?? "";
      const batchSequence = url.searchParams.get("batchSequence") ?? "";
      const attempt = Number(url.searchParams.get("attempt"));
      const hasTriggerId = url.searchParams.has("triggerId");
      const hasBatchSequence = url.searchParams.has("batchSequence");
      if (hasTriggerId === hasBatchSequence ||
          hasTriggerId && !TRIGGER_ID_PATTERN.test(triggerId) ||
          hasBatchSequence && (!/^\d{1,10}$/.test(batchSequence) || !Number.isSafeInteger(Number(batchSequence)) || Number(batchSequence) < 1) ||
          !Number.isInteger(attempt) || attempt < 1 || attempt > 100) {
        return privateJson({ error: "invalid_trigger_or_attempt" }, 400);
      }
      const captureLookup = hasTriggerId
        ? `triggerId=${encodeURIComponent(triggerId)}`
        : `batchSequence=${encodeURIComponent(batchSequence)}`;
      const captureResponse = await coordinator(env).fetch(new Request(
        `https://coordinator.internal/internal/agent-capture?${captureLookup}&attempt=${attempt}`
      ));
      if (!captureResponse.ok) {
        if ([400, 404, 409].includes(captureResponse.status)) {
          return privateJson(await captureResponse.json(), captureResponse.status);
        }
        return privateJson({ error: "capture_unavailable" }, 503);
      }
      const result = await captureResponse.json();
      return privateJson(result);
    }
    if (url.pathname === "/admin/history/reset" && request.method === "POST") {
      const authorization = request.headers.get("Authorization");
      const actualToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!config.historyResetToken || !constantTimeEqual(config.historyResetToken, actualToken)) {
        return json2({ error: "unauthorized" }, 401);
      }
      return coordinator(env).fetch(
        new Request("https://coordinator.internal/internal/history/reset", { method: "POST" })
      );
    }
    if (url.pathname === "/admin/replay" && request.method === "POST") {
      const authorization = request.headers.get("Authorization");
      const actualToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!config.replayAdminToken || !constantTimeEqual(config.replayAdminToken, actualToken)) {
        return json2({ error: "unauthorized" }, 401);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return json2({ error: "invalid_payload" }, 400);
      }
      return coordinator(env).fetch(new Request("https://coordinator.internal/internal/admin/replay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }));
    }
    if (url.pathname === "/admin/run/recover" && request.method === "POST") {
      const actualToken = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!config.replayAdminToken || !constantTimeEqual(config.replayAdminToken, actualToken)) return json2({error: "unauthorized"}, 401);
      let body;
      try { body = await request.json(); } catch { return json2({error: "invalid_payload"}, 400); }
      const response = await coordinator(env).fetch(new Request("https://coordinator.internal/internal/admin/run/recover", {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)
      }));
      return new Response(response.body, {status: response.status, headers: {"Content-Type": "application/json", "Cache-Control": "no-store, private"}});
    }
    if (url.pathname === "/mcp" && request.method === "POST") {
      return handleTriageResultMcp(request, {
        async reportRejected(report) {
          await coordinator(env).fetch(new Request("https://coordinator.internal/internal/triage-result-rejected", {
            method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(report)
          }));
        },
        async report(report) {
          const response = await coordinator(env).fetch(
            new Request("https://coordinator.internal/internal/triage-result", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(report)
            })
          );
          if (!response.ok) return { status: "stale_or_unauthorized" };
          return response.json();
        },
        async reportApplyIntent(report) {
          if (!config.triageCaptureReadToken) {
            return { status: "capture_unavailable", triggerId: report.triggerId, attempt: report.attempt };
          }
          const response = await coordinator(env).fetch(
            new Request("https://coordinator.internal/internal/triage-apply-intent", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(report)
            })
          );
          if (!response.ok) {
            try {
              return await response.json();
            } catch {
              return { status: "stale_or_unauthorized", triggerId: report.triggerId, attempt: report.attempt };
            }
          }
          return response.json();
        }
      });
    }
    if ((url.pathname === "/graph/notifications" || url.pathname === "/graph/lifecycle") && request.method === "POST") {
      return handleGraphWebhook(request, {
        async enqueue(collection) {
          return coordinator(env).fetch(
            new Request("https://coordinator.internal/internal/notifications", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(collection)
            })
          );
        }
      });
    }
    return json2({ error: "not_found" }, 404);
  },
  async scheduled(_controller, env, ctx) {
    if (!loadConfig(env).enabled) return;
    ctx.waitUntil(
      coordinator(env).fetch(
        new Request("https://coordinator.internal/internal/maintenance", { method: "POST" })
      )
    );
  }
};
export {
  TriageCoordinator,
  index_default as default
};
//# sourceMappingURL=index.js.map
