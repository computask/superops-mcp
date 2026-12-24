/**
 * Cloudflare Workers entry point for the SuperOps.ai MCP Server.
 *
 * Serves the full MCP server over the Streamable HTTP transport using the SDK's
 * Web Standard transport (Request/Response), which runs natively on Workers.
 * It reuses the exact same `createMcpServer()` factory as the stdio / Node HTTP
 * entrypoints (see `mcp-server.ts`), so there is no second tool implementation
 * to maintain.
 *
 * Credentials are resolved per request from either gateway headers or Worker
 * secrets / vars, depending on AUTH_MODE.
 *
 * `process.env` is not populated on workerd, so even in env mode the resolved
 * credentials are propagated through the same AsyncLocalStorage store
 * (`runWithCredentials`) the Node HTTP transport uses. `nodejs_compat` provides
 * `async_hooks` on workerd.
 *
 * `tools/list` and `initialize` work without credentials; only `tools/call`
 * requires them.
 */

import {
  AuthorizationError,
  OAuthError,
  OAuthProvider,
  getOAuthApi,
  type AuthRequest,
  type ClientRegistrationCallbackOptions,
  type ClientRegistrationCallbackResult,
  type OAuthProviderOptions,
} from "@cloudflare/workers-oauth-provider";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { WorkerEntrypoint } from "cloudflare:workers";
import { readTriageQueue } from "./triage-queue-reader.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { runWithCredentials } from "./client.js";
import { runWithTriageLeaseEnvironment, triageLeaseCapability, type TriageLeaseEnvironment } from "./triage-run-lease.js";
import { firstReadRecoveryProof } from "./triage-read-recovery.js";
import { emptyStartupCaptures, inspectedStartupProof } from "./triage-startup-recovery.js";
import { constructionCaptureProof, inspectedConstructionProof } from "./triage-construction-recovery.js";
import { historicalFailedReadProof } from "./triage-terminal-read-recovery.js";
import {
  blockedToolNamesByCategory,
  chatGptDirectBlockedToolNames,
  createMcpServer,
  resolveGatewayCredentials,
} from "./mcp-server.js";
import { resumeApplyTriageOperation } from "./domains/tickets.js";
import type { SuperOpsCredentials } from "./types.js";
import {
  auditToolCall,
  requestIdFromHeaders,
  runWithAuditContext,
  runtimeFlagsFromEnv,
  toolAuditMetadata,
  type ToolCategory,
} from "./audit.js";
import { finishExecution, runWithExecutionConfig, runWithExecutionContext } from "./execution.js";
import {
  runWithContinuationScheduler,
  scheduleApplyTriageContinuation,
} from "./continuation-scheduler.js";
import {
  envTenantOwnerHash,
  gatewayOwnerHash,
  getOperationStore,
  runWithOperationStore,
  SuperOpsOperationLedger,
} from "./operation-store.js";
import { SuperOpsContinuationWorkflow } from "./continuation-workflow.js";
import { getScriptCatalogueStore, runWithScriptCatalogueStore, SuperOpsScriptCatalogue } from "./script-catalogue-store.js";
import { syncScriptCatalogue } from "./script-catalogue-sync.js";
import { createRateLimitProbeAdapter, SuperOpsRateLimitProbe } from "./rate-limit-probe.js";
import type { TriageAgentMcpCapture } from "./triage-agent-capture.js";
import { GRAPHQL_CAPTURE_VERSION, runWithGraphqlCapture } from "./graphql-capture.js";
export {
  SuperOpsOperationLedger,
  SuperOpsContinuationWorkflow,
  SuperOpsScriptCatalogue,
  SuperOpsRateLimitProbe,
};

export interface Env extends TriageLeaseEnvironment {
  DISPATCHER_TOKEN?: string;
  SUPEROPS_GRAPHQL_CAPTURE_ENABLED?: string;
  CF_ACCESS_CLIENT_ID?: string;
  CF_ACCESS_CLIENT_SECRET?: string;
  SUPEROPS_API_TOKEN?: string;
  SUPEROPS_SUBDOMAIN?: string;
  SUPEROPS_REGION?: string;
  AUTH_MODE?: string;
  LOG_LEVEL?: string;
  MCP_ENABLED?: string;
  ENABLE_WRITE_TOOLS?: string;
  ENABLE_CUSTOM_MUTATION?: string;
  OAUTH_KV?: unknown;
  OAUTH_PROVIDER?: unknown;
  SUPEROPS_OPERATION_LEDGER?: unknown;
  SUPEROPS_SCRIPT_CATALOGUE?: unknown;
  SUPEROPS_RATE_LIMIT_PROBE?: unknown;
  SUPEROPS_RATE_LIMIT_PROBE_ENABLED?: string;
  SUPEROPS_SCRIPT_CATALOGUE_ADMIN_TOKEN?: string;
  SUPEROPS_CONTINUATION_WORKFLOW?: {
    createBatch(options: Array<{ id: string; params: Record<string, unknown> }>): Promise<Array<{ id: string }>>;
  };
  SUPEROPS_CONTINUATION_SERVICE?: unknown;
  SUPEROPS_CONTINUATION_ENABLED?: string;
  SUPEROPS_DURABLE_RETRY_ENABLED?: string;
  SUPEROPS_INTERNAL_CONTINUATION_TOKEN?: string;
  SUPEROPS_PRIVATE_NOTE_ENCRYPTION_KEY?: string;
  CHATGPT_MCP_HOST?: string;
  CHATGPT_MCP_RESOURCE?: string;
  CHATGPT_OAUTH_SCOPES?: string;
  CHATGPT_AUTH_ALLOWED_EMAIL?: string;
  CHATGPT_AUTH_ALLOWED_EMAILS?: string;
  CHATGPT_EXTENDED_GRANT_EMAIL?: string;
  CHATGPT_AUTH_ACCESS_ISSUER?: string;
  CHATGPT_AUTH_ACCESS_AUD?: string;
  CHATGPT_DIRECT_ALLOW_MUTATING_TOOLS?: string;
  CHATGPT_DIRECT_ALLOW_TRIAGE_PLAN?: string;
  CHATGPT_DIRECT_ALLOW_SCRIPT_EXECUTION?: string;
  CHATGPT_DIRECT_TARGETED_TRIAGE_ONLY?: string;
  SUPEROPS_EXECUTION_SUBREQUEST_BUDGET?: string;
  SUPEROPS_EXECUTION_SUBREQUEST_SAFETY_MARGIN?: string;
  SUPEROPS_EXECUTION_MAX_ITEMS_PER_BATCH?: string;
  SUPEROPS_EXECUTION_MAX_PAGINATION_DEPTH?: string;
  SUPEROPS_EXECUTION_MAX_RETRY_ATTEMPTS?: string;
  SUPEROPS_EXECUTION_MAX_RETRY_DURATION_MS?: string;
  SUPEROPS_EXECUTION_MAX_SINGLE_DELAY_MS?: string;
  SUPEROPS_EXECUTION_BACKOFF_BASE_DELAY_MS?: string;
  SUPEROPS_EXECUTION_BACKOFF_JITTER_RATIO?: string;
  SUPEROPS_EXECUTION_SAFE_REMAINING_TIME_MS?: string;
  SUPEROPS_EXECUTION_MAX_DURATION_MS?: string;
  SUPEROPS_EXECUTION_REQUEST_TIMEOUT_MS?: string;
  SUPEROPS_EXECUTION_CPU_GUARD_MS?: string;
  SUPEROPS_EXECUTION_MAX_CONTINUATION_COUNT?: string;
  SUPEROPS_EXECUTION_MAX_DURABLE_RETRY_ATTEMPTS?: string;
  SUPEROPS_EXECUTION_MAX_DURABLE_RETRY_DURATION_MS?: string;
  SUPEROPS_EXECUTION_MAX_DURABLE_SINGLE_WAIT_MS?: string;
  SUPEROPS_EXECUTION_MAX_SCHEDULING_ATTEMPTS?: string;
  SUPEROPS_EXECUTION_VERIFICATION_MODE?: string;
  SUPEROPS_OPERATION_RETENTION_SECONDS?: string;
  SUPEROPS_OPERATION_MAX_LIFETIME_SECONDS?: string;
  SUPEROPS_EXECUTION_CONCURRENCY?: string;
  SUPEROPS_EXECUTION_CALL_AUDIT_ENABLED?: string;
}

type WorkerExecutionContext = {
  props?: unknown;
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException?(): void;
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, X-SuperOps-API-Token, X-SuperOps-Subdomain",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, WWW-Authenticate",
};

const DEFAULT_CHATGPT_MCP_HOST =
  "superops-mcp-chatgpt-direct.taskgroup.co.uk";

const DEFAULT_CHATGPT_MCP_RESOURCE = `https://${DEFAULT_CHATGPT_MCP_HOST}/mcp`;

const DEFAULT_CHATGPT_OAUTH_SCOPES = ["superops.read"];

const CHATGPT_REDIRECT_HOSTS = new Set(["chatgpt.com", "chat.openai.com"]);


const remoteJwksCache = new Map<
  string,
  ReturnType<typeof createRemoteJWKSet>
>();

function json(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

/**
 * Run the MCP request through a fresh server + Web Standard transport.
 * Stateless: a new server/transport pair is created per request.
 */
async function handleMcp(
  request: Request,
  blockedToolNames: ReadonlySet<string>,
  rateLimitProbe?: ReturnType<typeof createRateLimitProbeAdapter>,
  triageAgentCapture?: (capture: TriageAgentMcpCapture) => Promise<void>
): Promise<Response> {
  const server = createMcpServer({ blockedToolNames, rateLimitProbe, triageAgentCapture });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);

  try {
    const response = await transport.handleRequest(request);
    return withCors(response);
  } finally {
    await transport.close();
    await server.close();
  }
}

async function rateLimitProbeAdapterForEnv(
  env: Env
): Promise<ReturnType<typeof createRateLimitProbeAdapter> | undefined> {
  if (
    (env.AUTH_MODE ?? "env") === "gateway" ||
    env.SUPEROPS_RATE_LIMIT_PROBE_ENABLED !== "true" ||
    !env.DISPATCHER_TOKEN ||
    !env.SUPEROPS_SUBDOMAIN
  ) {
    return undefined;
  }

  return createRateLimitProbeAdapter({
    namespace: env.SUPEROPS_RATE_LIMIT_PROBE,
    tenantKey: await envTenantOwnerHash({
      subdomain: env.SUPEROPS_SUBDOMAIN.trim() || "default",
      region: env.SUPEROPS_REGION === "eu" ? "eu" : "us",
    }),
    enabled: true,
  });
}

function probeOperatorPage(): Response {
  return new Response(`<!doctype html>
<meta charset="utf-8">
<title>SuperOps rate-limit probe</title>
<h1>SuperOps rate-limit probe</h1>
<p>This authenticated operator page runs only the isolated read-only probe.</p>
<form method="post" action="/internal/rate-limit-probe">
  <label>Action
    <select name="action">
      <option value="start">Start</option>
      <option value="status">Status</option>
      <option value="results">Results</option>
      <option value="stop">Stop</option>
    </select>
  </label>
  <label>Task
    <select name="task">
      <option value="getTicketList">getTicketList</option>
      <option value="getTicketListOpenQueue">getTicketListOpenQueue</option>
      <option value="getClientList">getClientList</option>
    </select>
  </label>
  <label>Profile
    <select name="profile">
      <option value="standard">standard</option>
      <option value="oneMinute100">oneMinute100</option>
      <option value="oneMinute100Staggered">oneMinute100Staggered</option>
    </select>
  </label>
  <label>Run ID <input name="runId" autocomplete="off"></label>
  <label>Cursor <input name="cursor" inputmode="numeric"></label>
  <label>Limit <input name="limit" inputmode="numeric" value="200"></label>
  <button type="submit">Run</button>
</form>`, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

async function handleInternalRateLimitProbe(
  request: Request,
  env: Env
): Promise<Response> {
  const accessUser = await requireAllowedAccessUser(request, env);
  if (accessUser instanceof Response) return accessUser;

  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const url = new URL(request.url);
  const params: Record<string, unknown> = Object.fromEntries(url.searchParams.entries());
  if (request.method === "POST") {
    const contentType = request.headers.get("Content-Type")?.toLowerCase() ?? "";
    try {
      if (contentType.includes("application/json")) {
        const body = await request.json() as unknown;
        if (body && typeof body === "object" && !Array.isArray(body)) {
          Object.assign(params, body);
        }
      } else {
        const form = await request.formData();
        for (const [key, value] of form.entries()) {
          if (typeof value === "string") params[key] = value;
        }
      }
    } catch {
      return json({ error: "Invalid probe request body" }, 400);
    }
  }

  const action = typeof params.action === "string" ? params.action : undefined;
  if (!action) return probeOperatorPage();
  if (request.method === "GET" && (action === "start" || action === "stop")) {
    return json({ error: "Start and stop require POST" }, 405);
  }

  const rateLimitProbe = await rateLimitProbeAdapterForEnv(env);
  if (!rateLimitProbe) {
    return json({ error: "The rate-limit probe is unavailable on this Worker." }, 503);
  }

  const toolName = action === "start"
    ? "superops_rate_limit_probe_start"
    : action === "status"
      ? "superops_rate_limit_probe_status"
      : action === "results"
        ? "superops_rate_limit_probe_results"
        : action === "stop"
          ? "superops_rate_limit_probe_stop"
          : undefined;
  if (!toolName) return json({ error: "Unknown probe action" }, 400);

  const args: Record<string, unknown> = {};
  for (const key of ["task", "profile", "runId", "reason"]) {
    if (typeof params[key] === "string" && params[key]) args[key] = params[key];
  }
  for (const key of ["cursor", "limit"]) {
    if (typeof params[key] === "string" && /^\d+$/.test(params[key])) {
      args[key] = Number(params[key]);
    } else if (typeof params[key] === "number" && Number.isFinite(params[key])) {
      args[key] = Math.trunc(params[key]);
    }
  }

  const result = await rateLimitProbe.handleCall(toolName, args);
  const text = result.content.find((block) => block.type === "text")?.text;
  if (!text) return json({ error: "Probe returned no safe result" }, 500);
  try {
    return json(JSON.parse(text), result.isError ? 400 : 200);
  } catch {
    return json({ error: "Probe returned an invalid safe result" }, 500);
  }
}

function ensureExecutionContext(
  ctx: WorkerExecutionContext | undefined
): WorkerExecutionContext {
  return (
    ctx ?? {
      waitUntil() {
        // Unit tests call fetch directly without a Worker execution context.
      },
    }
  );
}

function userFromOAuthProps(props: unknown): string | undefined {
  if (typeof props !== "object" || props === null || Array.isArray(props)) {
    return undefined;
  }

  const email = (props as { email?: unknown }).email;
  return typeof email === "string" && email.trim() ? email.trim() : undefined;
}

export { gatewayOwnerHash };

async function workerOwnerHash(request: Request, env: Env): Promise<string | undefined> {
  if ((env.AUTH_MODE ?? "env") === "gateway") {
    const resolved = resolveGatewayCredentials(
      (name) => request.headers.get(name) ?? undefined
    );
    return resolved.creds ? gatewayOwnerHash(resolved.creds) : undefined;
  }
  if (!env.DISPATCHER_TOKEN || !env.SUPEROPS_SUBDOMAIN) return undefined;
  return envTenantOwnerHash({
    subdomain: env.SUPEROPS_SUBDOMAIN,
    region: env.SUPEROPS_REGION === "eu" ? "eu" : "us",
  });
}

async function scriptCatalogueTenantKey(request: Request, env: Env): Promise<string> {
  const isGatewayMode = (env.AUTH_MODE ?? "env") === "gateway";
  const subdomain = isGatewayMode
    ? resolveGatewayCredentials((name) => request.headers.get(name) ?? undefined).creds?.subdomain
    : env.SUPEROPS_SUBDOMAIN;
  return envTenantOwnerHash({
    subdomain: subdomain?.trim() || "default",
    region: env.SUPEROPS_REGION === "eu" ? "eu" : "us",
  });
}

function flagExactlyTrue(value: string | undefined): boolean {
  return value === "true";
}

function scriptExecutionAllowed(env: Env): boolean {
  return flagExactlyTrue(env.CHATGPT_DIRECT_ALLOW_SCRIPT_EXECUTION);
}

function chatGptDirectReviewedTriagePlanAllowed(env: Env): boolean {
  return (
    flagExactlyTrue(env.CHATGPT_DIRECT_ALLOW_TRIAGE_PLAN) &&
    flagExactlyTrue(env.SUPEROPS_CONTINUATION_ENABLED) &&
    flagExactlyTrue(env.SUPEROPS_DURABLE_RETRY_ENABLED)
  );
}

async function blockedToolNamesForWorkerEnv(
  env: Env,
  chatGptDirect: boolean
): Promise<Set<string>> {
  if (chatGptDirect) {
    const directMutatingToolsAllowed = flagExactlyTrue(
      env.CHATGPT_DIRECT_ALLOW_MUTATING_TOOLS
    );
    return chatGptDirectBlockedToolNames({
      generalMutatingToolsAllowed:
        directMutatingToolsAllowed && flagExactlyTrue(env.ENABLE_WRITE_TOOLS),
      customMutationsAllowed:
        directMutatingToolsAllowed && flagExactlyTrue(env.ENABLE_CUSTOM_MUTATION),
      reviewedTriagePlanAllowed: chatGptDirectReviewedTriagePlanAllowed(env),
      scriptExecutionAllowed: scriptExecutionAllowed(env),
      targetedTriageOnly: flagExactlyTrue(env.CHATGPT_DIRECT_TARGETED_TRIAGE_ONLY),
    });
  }

  const categories = new Set<ToolCategory>();

  if (!flagExactlyTrue(env.ENABLE_WRITE_TOOLS)) {
    categories.add("write");
  }
  if (!flagExactlyTrue(env.ENABLE_CUSTOM_MUTATION)) {
    categories.add("custom_mutation");
  }
  if (!scriptExecutionAllowed(env)) {
    categories.add("script_execution");
  }

  return blockedToolNamesByCategory(categories);
}

async function runWithWorkerAuditContext<T>(
  request: Request,
  env: Env,
  props: unknown,
  fn: () => T
): Promise<Awaited<T>> {
  const oauthUser = userFromOAuthProps(props);
  const ownerHash = oauthUser ? undefined : await workerOwnerHash(request, env);
  return await runWithAuditContext(
    {
      requestId: requestIdFromHeaders(request.headers),
      user: oauthUser,
      ownerHash,
      ownerIdentityRequired: true,
      ...runtimeFlagsFromEnv(env),
    },
    fn
  );
}

function parseScopes(
  value: string | undefined,
  fallback: string[]
): string[] {
  if (value === undefined) {
    return fallback;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }

  return trimmed.split(/[\s,]+/).filter(Boolean);
}

function getChatGptMcpHost(env: Env): string {
  return env.CHATGPT_MCP_HOST?.trim().toLowerCase() || DEFAULT_CHATGPT_MCP_HOST;
}

function getChatGptMcpResource(env: Env): string {
  return env.CHATGPT_MCP_RESOURCE?.trim() || DEFAULT_CHATGPT_MCP_RESOURCE;
}

function getChatGptScopes(env: Env): string[] {
  return parseScopes(env.CHATGPT_OAUTH_SCOPES, DEFAULT_CHATGPT_OAUTH_SCOPES);
}

function getChatGptAuthorizationServer(env: Env): string {
  return `https://${getChatGptMcpHost(env)}`;
}

function chatGptOpenIdConfiguration(env: Env): Record<string, unknown> {
  const authorizationServer = getChatGptAuthorizationServer(env);
  const scopes = getChatGptScopes(env);

  // ChatGPT currently probes the OpenID discovery alias even though this
  // server implements OAuth authorization-code + PKCE, not OpenID identity.
  // Keep the metadata values aligned with workers-oauth-provider's RFC 8414
  // response so both discovery paths describe the same authorization server.
  return {
    issuer: authorizationServer,
    authorization_endpoint: `${authorizationServer}/authorize`,
    token_endpoint: `${authorizationServer}/token`,
    registration_endpoint: `${authorizationServer}/register`,
    scopes_supported: scopes,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: [
      "client_secret_basic",
      "client_secret_post",
      "none",
    ],
    revocation_endpoint: `${authorizationServer}/token`,
    code_challenge_methods_supported: ["S256"],
    client_id_metadata_document_supported: false,
  };
}

function isChatGptDirectRequest(url: URL, env: Env): boolean {
  return url.hostname.toLowerCase() === getChatGptMcpHost(env);
}

function getRemoteJwks(jwksUrl: string): ReturnType<typeof createRemoteJWKSet> {
  const cached = remoteJwksCache.get(jwksUrl);
  if (cached) {
    return cached;
  }

  const jwks = createRemoteJWKSet(new URL(jwksUrl));
  remoteJwksCache.set(jwksUrl, jwks);
  return jwks;
}

async function rejectBlockedChatGptToolCall(
  request: Request,
  blockedToolNames: ReadonlySet<string>
): Promise<Response | undefined> {
  if (blockedToolNames.size === 0) {
    return undefined;
  }

  if (request.method !== "POST") {
    return undefined;
  }

  let body: unknown;
  try {
    body = await request.clone().json();
  } catch {
    return undefined;
  }

  if (
    !body ||
    Array.isArray(body) ||
    typeof body !== "object" ||
    (body as { method?: unknown }).method !== "tools/call"
  ) {
    return undefined;
  }

  const params = (body as { params?: unknown }).params;
  if (!params || typeof params !== "object") {
    return undefined;
  }

  const toolName = (params as { name?: unknown }).name;
  if (
    typeof toolName !== "string" ||
    !blockedToolNames.has(toolName)
  ) {
    return undefined;
  }

  const toolArgs = ((params as { arguments?: unknown }).arguments ??
    {}) as Record<string, unknown>;
  const message = `${toolName} is disabled by this MCP server configuration.`;
  auditToolCall({
    toolName,
    success: false,
    durationMs: 0,
    errorSummary: message,
    metadata: toolAuditMetadata(toolName, toolArgs),
  });

  const id = (body as { id?: unknown }).id ?? null;
  return json({
    jsonrpc: "2.0",
    id,
    result: {
      content: [
        {
          type: "text",
          text: message,
        },
      ],
      isError: true,
    },
  });
}

function normalizeOrigin(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) {
    return undefined;
  }

  try {
    return new URL(trimmed).origin;
  } catch {
    return undefined;
  }
}

function normalizeEmail(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  return normalized || undefined;
}

function allowedAccessEmails(env: Env): Set<string> {
  const configuredEmails = [
    env.CHATGPT_AUTH_ALLOWED_EMAIL,
    ...(env.CHATGPT_AUTH_ALLOWED_EMAILS?.split(",") ?? []),
  ];

  return new Set(
    configuredEmails
      .map((email) => normalizeEmail(email))
      .filter((email): email is string => email !== undefined)
  );
}

async function requireAllowedAccessUser(
  request: Request,
  env: Env,
  allowedEmails: ReadonlySet<string> = allowedAccessEmails(env)
): Promise<{ email: string } | Response> {
  const issuer = normalizeOrigin(env.CHATGPT_AUTH_ACCESS_ISSUER);
  const audience = env.CHATGPT_AUTH_ACCESS_AUD?.trim();

  if (allowedEmails.size === 0 || !issuer || !audience) {
    return json(
      {
        error: "OAuth authorize not configured",
        message:
          "Set CHATGPT_AUTH_ALLOWED_EMAIL or CHATGPT_AUTH_ALLOWED_EMAILS, CHATGPT_AUTH_ACCESS_ISSUER, and CHATGPT_AUTH_ACCESS_AUD.",
      },
      503
    );
  }

  const assertion = request.headers.get("CF-Access-Jwt-Assertion");
  if (!assertion) {
    return json(
      { error: "Forbidden", message: "Cloudflare Access identity required." },
      403
    );
  }

  try {
    const { payload } = await jwtVerify(
      assertion,
      getRemoteJwks(`${issuer}/cdn-cgi/access/certs`),
      {
        issuer,
        audience,
      }
    );
    const email = normalizeEmail((payload as { email?: unknown }).email);

    if (!email || !allowedEmails.has(email)) {
      return json({ error: "Forbidden", message: "Unauthorized user." }, 403);
    }

    return { email };
  } catch {
    return json({ error: "Forbidden", message: "Invalid Access identity." }, 403);
  }
}

const TRIAGE_CAPTURE_TRIGGER_ID_PATTERN = /^triage-\d+-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TRIAGE_CAPTURE_ADMIN_EMAIL = "sam@computask.co.uk";

type TriageAgentCaptureNamespace = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
};

function triageCaptureNamespace(env: Env): TriageAgentCaptureNamespace | undefined {
  const namespace = env.SUPEROPS_OPERATION_LEDGER as TriageAgentCaptureNamespace | undefined;
  return namespace && typeof namespace.idFromName === "function" && typeof namespace.get === "function"
    ? namespace
    : undefined;
}

function captureGraphql<T>(env: Env, ctx: {waitUntil(work: Promise<unknown>): void} | undefined, fn: () => Promise<T>): Promise<T> {
  if (env.SUPEROPS_GRAPHQL_CAPTURE_ENABLED !== "true") return fn();
  return runWithGraphqlCapture({
    secrets: [env.DISPATCHER_TOKEN, env.CF_ACCESS_CLIENT_ID, env.CF_ACCESS_CLIENT_SECRET,
      env.SUPEROPS_API_TOKEN, env.SUPEROPS_SUBDOMAIN, env.SUPEROPS_INTERNAL_CONTINUATION_TOKEN,
      env.SUPEROPS_PRIVATE_NOTE_ENCRYPTION_KEY, env.SUPEROPS_SCRIPT_CATALOGUE_ADMIN_TOKEN]
      .filter((value): value is string => Boolean(value)),
    waitUntil: ctx ? work => ctx.waitUntil(work) : undefined,
    persist: async capture => {
      const namespace = triageCaptureNamespace(env);
      if (!namespace) throw new Error("graphql_capture_binding_unavailable");
      const stub = namespace.get(namespace.idFromName(`graphql-capture:${capture.startedAt.slice(0, 10)}`));
      const response = await stub.fetch(new Request("https://operation.local/graphql-captures", {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(capture),
      }));
      if (!response.ok) throw new Error(`capture_store_http_${response.status}`);
      await response.body?.cancel();
    },
  }, fn);
}

async function triageCaptureObjectFetch(
  env: Env,
  triggerId: string,
  request: Request
): Promise<Response> {
  const namespace = triageCaptureNamespace(env);
  if (!namespace) throw new Error("triage_agent_capture_binding_unavailable");
  const stub = namespace.get(namespace.idFromName(`triage-agent-capture:${triggerId}`));
  return stub.fetch(request);
}

async function persistTriageAgentMcpCapture(env: Env, capture: TriageAgentMcpCapture): Promise<void> {
  const response = await triageCaptureObjectFetch(
    env,
    capture.triggerId,
    new Request("https://operation.local/triage-agent-captures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(capture),
    })
  );
  if (!response.ok) throw new Error(`triage_agent_capture_store_http_${response.status}`);
}

async function readTriageAgentMcpCaptures(
  env: Env,
  triggerId: string,
  attempt: number,
  limit: number,
  offset: number
): Promise<Response> {
  return triageCaptureObjectFetch(
    env,
    triggerId,
    new Request(
      `https://operation.local/triage-agent-captures?triggerId=${encodeURIComponent(triggerId)}&attempt=${attempt}&limit=${limit}&offset=${offset}`
    )
  );
}

function isAllowedChatGptRedirectUri(value: unknown): boolean {
  if (typeof value !== "string") {
    return false;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" && CHATGPT_REDIRECT_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function validateClientRegistration({
  clientMetadata,
}: ClientRegistrationCallbackOptions): ClientRegistrationCallbackResult | void {
  const redirectUris = clientMetadata.redirect_uris;
  if (!Array.isArray(redirectUris) || redirectUris.length === 0) {
    return {
      code: "invalid_client_metadata",
      description: "At least one redirect URI is required.",
      status: 400,
    };
  }

  if (!redirectUris.every(isAllowedChatGptRedirectUri)) {
    return {
      code: "access_denied",
      description: "Client redirect URI is not allowed.",
      status: 403,
    };
  }
}

function authRequestResources(request: AuthRequest): string[] {
  if (!request.resource) {
    return [];
  }

  return Array.isArray(request.resource) ? request.resource : [request.resource];
}

function validateAuthorizationRequest(
  authRequest: AuthRequest,
  env: Env
): string | undefined {
  if (authRequest.responseType !== "code") {
    return "Only authorization code flow is supported.";
  }

  if (!isAllowedChatGptRedirectUri(authRequest.redirectUri)) {
    return "Redirect URI is not allowed.";
  }

  if (!authRequest.codeChallenge || authRequest.codeChallengeMethod !== "S256") {
    return "S256 PKCE is required.";
  }

  const supportedScopes = new Set(getChatGptScopes(env));
  const unsupportedScope = authRequest.scope.find(
    (scope) => !supportedScopes.has(scope)
  );
  if (unsupportedScope) {
    return "Requested scope is not supported.";
  }

  const resource = getChatGptMcpResource(env);
  const resources = authRequestResources(authRequest);
  if (resources.length > 0 && !resources.every((value) => value === resource)) {
    return "Requested resource is not supported.";
  }
}

function grantedScopes(authRequest: AuthRequest, env: Env): string[] {
  const requested = authRequest.scope;
  if (requested.length > 0) {
    return requested;
  }

  return getChatGptScopes(env);
}

async function handleAuthorize(request: Request, env: Env): Promise<Response> {
  const accessUser = await requireAllowedAccessUser(request, env);
  if (accessUser instanceof Response) {
    return accessUser;
  }

  const oauthApi = getOAuthApi(getChatGptOAuthOptions(env), env);
  let authRequest: AuthRequest;
  try {
    authRequest = await oauthApi.parseAuthRequest(request);
  } catch (error) {
    // Never log the request URL, provider error text, state, PKCE challenge or
    // identity. Provider errors can contain attacker-controlled input.
    const providerMessage = error instanceof AuthorizationError ? error.description : "";
    const reason = providerMessage === "Invalid client_id"
      ? "client_registration_missing"
      : providerMessage === "Invalid redirect URI"
        ? "redirect_uri_mismatch"
        : providerMessage === "The plain PKCE method is not allowed. Use S256 instead."
          ? "pkce_method_rejected"
          : "authorization_request_rejected";
    const diagnosticId = crypto.randomUUID();
    console.warn(JSON.stringify({ event: "oauth.authorize_rejected", reason, diagnosticId }));
    return json(
      {
        error: "invalid_request",
        message: reason === "client_registration_missing"
          ? "This ChatGPT connection's OAuth client registration is missing or expired. Reconnect SO MCP v6 with a fresh client registration, or ask the workspace administrator to repair its existing registration."
          : "Invalid authorization request.",
        reason,
        diagnosticId,
      },
      400,
      { "Cache-Control": "no-store" }
    );
  }

  const policyError = validateAuthorizationRequest(authRequest, env);
  if (policyError) {
    return json({ error: "invalid_request", message: policyError }, 400);
  }

  try {
    const { redirectTo } = await oauthApi.completeAuthorization({
      request: authRequest,
      userId: accessUser.email,
      metadata: { email: accessUser.email },
      scope: grantedScopes(authRequest, env),
      props: { email: accessUser.email },
      revokeExistingGrants: true,
    });

    return Response.redirect(redirectTo, 302);
  } catch {
    return json(
      { error: "invalid_request", message: "Authorization failed." },
      400
    );
  }
}

async function handleInternalContinuation(
  request: Request,
  env: Env,
  executionContext?: WorkerExecutionContext
): Promise<Response> {
  if (env.SUPEROPS_CONTINUATION_ENABLED !== "true") {
    return json({ error: "Continuation disabled" }, 403);
  }
  const expectedToken = env.SUPEROPS_INTERNAL_CONTINUATION_TOKEN?.trim();
  if (!expectedToken || request.headers.get("X-SuperOps-Internal-Continuation") !== expectedToken) {
    return json({ error: "Forbidden" }, 403);
  }
  if (!env.DISPATCHER_TOKEN || !env.SUPEROPS_SUBDOMAIN) {
    return json({ error: "Continuation requires env-mode SuperOps credentials" }, 503);
  }

  let body: { toolName?: unknown; operationId?: unknown; ownerHash?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return json({ error: "Invalid continuation request" }, 400);
  }
  if (
    body.toolName !== "superops_tickets_apply_triage_plan" ||
    typeof body.operationId !== "string" ||
    typeof body.ownerHash !== "string"
  ) {
    return json({ error: "Unsupported continuation request" }, 400);
  }

  const creds: SuperOpsCredentials = {
    apiToken: env.DISPATCHER_TOKEN,
    dispatcher: env,
    subdomain: env.SUPEROPS_SUBDOMAIN,
    region: env.SUPEROPS_REGION === "eu" ? "eu" : "us",
  };

  let schedulingPromise: Promise<Record<string, unknown> | undefined> | undefined;
  const result = await runWithContinuationScheduler(env, () =>
    runWithOperationStore(env, () =>
      runWithExecutionConfig(env, () =>
        runWithCredentials(creds, () =>
          runWithExecutionContext("superops_tickets_apply_triage_plan", async () => {
            const continuation = await resumeApplyTriageOperation({
              operationId: body.operationId as string,
              ownerHash: body.ownerHash as string,
              leaseOwner: globalThis.crypto?.randomUUID?.() ?? `worker-${Date.now()}`,
            });
            if (continuation.continuationRequired) {
              schedulingPromise = scheduleImmediateInternalContinuation(
                body.operationId as string,
                body.ownerHash as string
              );
            }
            finishExecution(continuation.continuationRequired ? "continuationRequired" : "completed");
            if (schedulingPromise && !executionContext) {
              return {
                ...continuation,
                continuationScheduling: await schedulingPromise,
              };
            }
            return schedulingPromise
              ? {
                  ...continuation,
                  continuationScheduling: {
                    attempted: true,
                    queued: true,
                    mechanism: "serviceBinding",
                  },
                }
              : continuation;
          })
        )
      )
    )
  );

  if (schedulingPromise && executionContext) {
    executionContext.waitUntil(schedulingPromise);
  }
  if (result.stopReason === "NotEligibleYet") {
    return json(
      { ok: false, retryable: true, result },
      425,
      { "Retry-After": "1" }
    );
  }
  return json({ ok: true, result });
}

async function handleInternalScriptCataloguePublish(
  request: Request,
  env: Env
): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const expectedToken = env.SUPEROPS_SCRIPT_CATALOGUE_ADMIN_TOKEN?.trim();
  const authorization = request.headers.get("Authorization") ?? "";
  if (!expectedToken || authorization !== `Bearer ${expectedToken}`) {
    return json({ error: "Forbidden" }, 403);
  }
  const contentLength = Number(request.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 100_000) {
    return json({ error: "Catalogue publish payload is too large" }, 413);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  const record = typeof body === "object" && body !== null && !Array.isArray(body) && "record" in body
    ? (body as { record?: unknown }).record
    : body;
  if (typeof record !== "object" || record === null || Array.isArray(record)) {
    return json({ error: "A reviewed catalogue record is required" }, 400);
  }
  try {
    const tenantKey = await scriptCatalogueTenantKey(request, env);
    await runWithScriptCatalogueStore({
      namespace: env.SUPEROPS_SCRIPT_CATALOGUE,
      tenantKey,
      fn: () => getScriptCatalogueStore().publishReviewed(record as never),
    });
    return json({ ok: true, published: true });
  } catch (error) {
    return json({ error: safeCatalogueSyncError(error) }, 400);
  }
}

async function scheduleImmediateInternalContinuation(
  operationId: string,
  ownerHash: string
): Promise<Record<string, unknown> | undefined> {
  const store = getOperationStore();
  const record = await store.get(operationId, ownerHash);
  if (
    !record ||
    record.ownerHash !== ownerHash ||
    record.state !== "ContinuationRequired" ||
    record.pendingItems.length === 0 ||
    record.nextEligibleTime
  ) {
    return undefined;
  }

  let scheduled: Awaited<ReturnType<typeof scheduleApplyTriageContinuation>>;
  try {
    scheduled = await scheduleApplyTriageContinuation(operationId, ownerHash);
  } catch (error) {
    scheduled = {
      scheduled: false,
      reason: error instanceof Error ? error.message : String(error),
      reasonCode: "exceptionDuringScheduling",
    };
  }

  if (scheduled.scheduled) {
    let persistenceError: string | undefined;
    try {
      await store.update(operationId, ownerHash, (current) => ({
        ...current,
        schedulingAttempted: true,
        schedulingSucceeded: true,
        schedulingError: undefined,
        currentSchedulingAttemptCount: 1,
        totalSchedulingAttemptCount: (current.totalSchedulingAttemptCount ??
          current.schedulingAttemptCount ?? 0) + 1,
        schedulingAttemptCount: (current.totalSchedulingAttemptCount ??
          current.schedulingAttemptCount ?? 0) + 1,
      }));
    } catch (error) {
      persistenceError = error instanceof Error ? error.message : String(error);
    }
    return {
      attempted: true,
      scheduled: true,
      status: scheduled.status,
      persistenceError,
      mechanism: "serviceBinding",
    };
  }

  const reason = scheduled.status
    ? `Immediate continuation delivery failed with status ${scheduled.status}.`
    : scheduled.reason ?? "Immediate continuation delivery failed or is not configured.";
  let terminalizationError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await store.terminalizeContinuationFailure({
        operationId,
        ownerHash,
        errorClass: "ContinuationSchedulingFailure",
        outcome: "ContinuationSchedulingFailed",
        reason,
        schedulingFailure: true,
      });
      terminalizationError = undefined;
      break;
    } catch (error) {
      terminalizationError = error;
    }
  }

  return {
    attempted: true,
    scheduled: false,
    status: scheduled.status,
    error: reason,
    reasonCode: scheduled.reasonCode,
    terminalized: terminalizationError === undefined,
    terminalizationError: terminalizationError instanceof Error
      ? terminalizationError.message
      : terminalizationError === undefined ? undefined : String(terminalizationError),
    mechanism: "serviceBinding",
  };
}

async function handleBaseWorkerFetch(
  request: Request,
  env: Env,
  props?: unknown,
  auditContextApplied = false,
  blockedToolNames?: ReadonlySet<string>,
  executionContext?: WorkerExecutionContext
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/internal/triage-run-lease-capability" && request.method === "GET") {
    return json(triageLeaseCapability(env), 200, {"Cache-Control": "no-store"});
  }

  if (url.pathname === "/internal/script-catalogue/publish") {
    return handleInternalScriptCataloguePublish(request, env);
  }

  if (url.pathname === "/internal/operations/continue") {
    return handleInternalContinuation(request, env, executionContext);
  }

  if (url.pathname === "/internal/rate-limit-probe") {
    return handleInternalRateLimitProbe(request, env);
  }

  // CORS preflight
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // Shallow, unauthenticated liveness probe.
  if (url.pathname === "/health" || url.pathname === "/healthz") {
    return json({
      status: "ok",
      transport: "http",
      authMode: env.AUTH_MODE === "gateway" ? "gateway" : "env",
      graphqlCapture: {enabled: env.SUPEROPS_GRAPHQL_CAPTURE_ENABLED === "true", version: GRAPHQL_CAPTURE_VERSION, retentionDays: 7},
      dispatcherReadRecovery: {statusProtocol: "dispatcher-read-status-v1", bookkeepingProtocol: "atomic-read-delivery-v1",
        available: Boolean(env.DISPATCHER_TOKEN && env.SUPEROPS_OPERATION_LEDGER)},
      triageRecovery: {subsetOperationProtocol: "triage-subset-operations-v1", evidenceCheckpointProtocol: "dispatcher-evidence-checkpoint-v1",
        enforced: triageLeaseCapability(env).enforced && triageLeaseCapability(env).startGuardEnforced},
      timestamp: new Date().toISOString(),
    });
  }

  if (url.pathname === "/admin/graphql-captures") {
    const privateHeaders = {"Cache-Control": "no-store, private"};
    if (request.method !== "GET") return json({error: "Method not allowed"}, 405, {...privateHeaders, Allow: "GET"});
    const access = await requireAllowedAccessUser(request, env, new Set([TRIAGE_CAPTURE_ADMIN_EMAIL]));
    if (access instanceof Response) {
      const headers = new Headers(access.headers);
      headers.set("Cache-Control", "no-store, private");
      return new Response(access.body, {status: access.status, headers});
    }
    const date = url.searchParams.get("date") ?? "";
    const allowed = new Set(["date", "captureId", "invocationId", "offset"]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
        [...url.searchParams.keys()].some(key => !allowed.has(key) || url.searchParams.getAll(key).length !== 1)) {
      return json({error: "Invalid or repeated query parameter"}, 400, privateHeaders);
    }
    const namespace = triageCaptureNamespace(env);
    if (!namespace) return json({error: "GraphQL capture storage unavailable"}, 503, privateHeaders);
    // Do not instantiate arbitrary historical/future daily objects on admin reads.
    if (Date.parse(date) > Date.now() || Date.parse(date) + 8 * 86400_000 <= Date.now()) {
      return json({error: "Date outside capture retention window"}, 404, privateHeaders);
    }
    try {
      const query = new URLSearchParams(url.searchParams);
      query.delete("date");
      const stored = await namespace.get(namespace.idFromName(`graphql-capture:${date}`))
        .fetch(new Request(`https://operation.local/graphql-captures?${query}`));
      const headers = new Headers(stored.headers);
      headers.set("Cache-Control", "no-store, private");
      return new Response(stored.body, {status: stored.status, headers});
    } catch { return json({error: "GraphQL capture storage unavailable"}, 503, privateHeaders); }
  }

  if (url.pathname === "/admin/triage-construction-recovery") {
    const privateHeaders = {"Cache-Control": "no-store, private"};
    if (request.method !== "POST") return json({error:"Method not allowed"},405,{...privateHeaders,Allow:"POST"});
    const access = await requireAllowedAccessUser(request,env,new Set([TRIAGE_CAPTURE_ADMIN_EMAIL]));
    if (access instanceof Response) return new Response(access.body,{status:access.status,headers:privateHeaders});
    let body: Record<string,unknown>;
    try {
      const text = await request.text();
      if (text.length > 4096) throw Error("size");
      body = JSON.parse(text);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("shape");
    } catch { return json({error:"invalid_recovery_request"},400,privateHeaders); }
    if (Object.keys(body).some(key=>!["triggerId","attempt","sourceEventId","ticketNumber","dryRun","proof"].includes(key)) ||
        typeof body.triggerId !== "string" || !TRIAGE_CAPTURE_TRIGGER_ID_PATTERN.test(body.triggerId) ||
        !Number.isInteger(body.attempt) || Number(body.attempt)<1 || Number(body.attempt)>99 ||
        !Number.isSafeInteger(body.sourceEventId) || Number(body.sourceEventId)<1 ||
        typeof body.ticketNumber !== "string" || !/^\d{1,24}$/.test(body.ticketNumber) ||
        typeof body.dryRun !== "boolean" || !inspectedConstructionProof(body.proof)) {
      return json({error:"complete_inspected_construction_proof_required"},400,privateHeaders);
    }
    if (!triageLeaseCapability(env).startGuardEnforced) return json({error:"coordinator_guard_unavailable"},503,privateHeaders);
    try {
      const captures = await readTriageAgentMcpCaptures(env,body.triggerId,Number(body.attempt),5,0);
      if (!captures.ok) return json({error:"capture_corroboration_unavailable"},503,privateHeaders);
      const captureProof = constructionCaptureProof(await captures.json(),body.triggerId,Number(body.attempt),body.ticketNumber);
      if (!captureProof) return json({error:"complete_read_only_construction_captures_required"},409,privateHeaders);
      const coordinator = env.TRIAGE_RUN_COORDINATOR!.get(env.TRIAGE_RUN_COORDINATOR!.idFromName("supportdesk-global"));
      const response = await coordinator.fetch(new Request("https://coordinator.internal/internal/admin/construction-recovery", {
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,captureProof}),signal:AbortSignal.timeout(15000),
      }));
      return new Response(response.body,{status:response.status,headers:{...privateHeaders,"Content-Type":"application/json"}});
    } catch { return json({error:"recovery_dependency_unavailable"},503,privateHeaders); }
  }

  if (url.pathname === "/admin/triage-read-failure-recovery") {
    const privateHeaders = {"Cache-Control":"no-store, private"};
    if (request.method !== "POST") return json({error:"Method not allowed"},405,{...privateHeaders,Allow:"POST"});
    const access = await requireAllowedAccessUser(request,env,new Set([TRIAGE_CAPTURE_ADMIN_EMAIL]));
    if (access instanceof Response) return new Response(access.body,{status:access.status,headers:privateHeaders});
    let body: Record<string,unknown>;
    try {
      const text = await request.text();if (text.length > 2048) throw Error("size");
      body = JSON.parse(text);if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("shape");
    } catch {return json({error:"invalid_recovery_request"},400,privateHeaders);}
    if (Object.keys(body).some(key=>!["triggerId","attempt","sourceEventId","ticketNumber","dryRun"].includes(key)) ||
        typeof body.triggerId !== "string" || !TRIAGE_CAPTURE_TRIGGER_ID_PATTERN.test(body.triggerId) ||
        !Number.isInteger(body.attempt) || Number(body.attempt)<1 || Number(body.attempt)>3 ||
        !Number.isSafeInteger(body.sourceEventId) || Number(body.sourceEventId)<1 ||
        typeof body.ticketNumber !== "string" || !/^\d{1,24}$/.test(body.ticketNumber) || typeof body.dryRun !== "boolean") return json({error:"invalid_recovery_request"},400,privateHeaders);
    if (!triageLeaseCapability(env).startGuardEnforced) return json({error:"coordinator_guard_unavailable"},503,privateHeaders);
    try {
      const pages: unknown[] = [];
      for (let attempt=1;attempt<=Number(body.attempt);attempt++) {
        const response = await readTriageAgentMcpCaptures(env,body.triggerId,attempt,5,0);
        if (!response.ok) return json({error:"capture_corroboration_unavailable"},503,privateHeaders);
        pages.push(await response.json());
      }
      const proof = historicalFailedReadProof(pages,body.triggerId,Number(body.attempt),body.ticketNumber);
      if (!proof) return json({error:"complete_read_only_401_corroboration_required"},409,privateHeaders);
      const coordinator = env.TRIAGE_RUN_COORDINATOR!.get(env.TRIAGE_RUN_COORDINATOR!.idFromName("supportdesk-global"));
      const response = await coordinator.fetch(new Request("https://coordinator.internal/internal/admin/failed-read-recovery",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,proof}),signal:AbortSignal.timeout(15000),
      }));
      return new Response(response.body,{status:response.status,headers:{...privateHeaders,"Content-Type":"application/json"}});
    } catch {return json({error:"recovery_dependency_unavailable"},503,privateHeaders);}
  }

  if (url.pathname === "/admin/triage-startup-recovery") {
    const privateHeaders = {"Cache-Control": "no-store, private"};
    if (request.method !== "POST") return json({error:"Method not allowed"},405,{...privateHeaders,Allow:"POST"});
    const access = await requireAllowedAccessUser(request,env,new Set([TRIAGE_CAPTURE_ADMIN_EMAIL]));
    if (access instanceof Response) return new Response(access.body,{status:access.status,headers:privateHeaders});
    let body: Record<string,unknown>;
    try {
      const text = await request.text();
      if (text.length > 2048) throw Error("size");
      body = JSON.parse(text);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("shape");
    } catch { return json({error:"invalid_recovery_request"},400,privateHeaders); }
    if (Object.keys(body).some(key=>!["triggerId","attempt","sourceEventId","ticketNumber","dryRun","proof"].includes(key)) ||
        typeof body.triggerId !== "string" || !TRIAGE_CAPTURE_TRIGGER_ID_PATTERN.test(body.triggerId) ||
        !Number.isInteger(body.attempt) || Number(body.attempt)<1 || Number(body.attempt)>99 ||
        !Number.isSafeInteger(body.sourceEventId) || Number(body.sourceEventId)<1 ||
        typeof body.ticketNumber !== "string" || !/^\d{1,24}$/.test(body.ticketNumber) ||
        typeof body.dryRun !== "boolean" || !inspectedStartupProof(body.proof)) {
      return json({error:"complete_inspected_startup_proof_required"},400,privateHeaders);
    }
    if (!triageLeaseCapability(env).startGuardEnforced) return json({error:"coordinator_guard_unavailable"},503,privateHeaders);
    try {
      const captures = await readTriageAgentMcpCaptures(env,body.triggerId,Number(body.attempt),5,0);
      if (!captures.ok || !emptyStartupCaptures(await captures.json())) return json({error:"empty_complete_capture_corroboration_required"},409,privateHeaders);
      const coordinator = env.TRIAGE_RUN_COORDINATOR!.get(env.TRIAGE_RUN_COORDINATOR!.idFromName("supportdesk-global"));
      const response = await coordinator.fetch(new Request("https://coordinator.internal/internal/admin/startup-recovery", {
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000),
      }));
      return new Response(response.body,{status:response.status,headers:{...privateHeaders,"Content-Type":"application/json"}});
    } catch { return json({error:"recovery_dependency_unavailable"},503,privateHeaders); }
  }

  if (url.pathname === "/admin/triage-read-recovery") {
    const privateHeaders = {"Cache-Control": "no-store, private"};
    if (request.method !== "POST") return json({error: "Method not allowed"},405,{...privateHeaders,Allow:"POST"});
    const access = await requireAllowedAccessUser(request,env,new Set([TRIAGE_CAPTURE_ADMIN_EMAIL]));
    if (access instanceof Response) return new Response(access.body,{status:access.status,headers:privateHeaders});
    let body: Record<string,unknown>;
    try {
      const text = await request.text();
      if (text.length > 2048) throw Error("oversized");
      body = JSON.parse(text);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("shape");
    } catch { return json({error:"invalid_recovery_request"},400,privateHeaders); }
    if (Object.keys(body).some(key=>!["triggerId","attempt","sourceEventId","ticketNumber","dryRun"].includes(key)) ||
        typeof body.triggerId !== "string" || !TRIAGE_CAPTURE_TRIGGER_ID_PATTERN.test(body.triggerId) ||
        !Number.isInteger(body.attempt) || Number(body.attempt)<1 || Number(body.attempt)>99 ||
        !Number.isSafeInteger(body.sourceEventId) || Number(body.sourceEventId)<1 ||
        typeof body.ticketNumber !== "string" || !/^\d{1,24}$/.test(body.ticketNumber) || typeof body.dryRun !== "boolean") {
      return json({error:"invalid_recovery_request"},400,privateHeaders);
    }
    if (!triageLeaseCapability(env).enforced) return json({error:"coordinator_guard_unavailable"},503,privateHeaders);
    try {
      const captures = await readTriageAgentMcpCaptures(env,body.triggerId,Number(body.attempt),5,0);
      const proof = captures.ok ? firstReadRecoveryProof(await captures.json()) : undefined;
      if (!proof) return json({error:"complete_pending_first_read_proof_required"},409,privateHeaders);
      const coordinator = env.TRIAGE_RUN_COORDINATOR!.get(env.TRIAGE_RUN_COORDINATOR!.idFromName("supportdesk-global"));
      const response = await coordinator.fetch(new Request("https://coordinator.internal/internal/admin/read-recovery",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,proof}),signal:AbortSignal.timeout(5000)
      }));
      return new Response(response.body,{status:response.status,headers:{...privateHeaders,"Content-Type":"application/json"}});
    } catch { return json({error:"recovery_dependency_unavailable"},503,privateHeaders); }
  }

  if (url.pathname === "/admin/triage-agent-captures") {
    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405, { Allow: "GET", "Cache-Control": "no-store" });
    }
    const allowedQueryKeys = new Set(["triggerId", "attempt", "limit", "offset"]);
    if ([...url.searchParams.keys()].some((key) => !allowedQueryKeys.has(key)) ||
        [...allowedQueryKeys].some((key) => url.searchParams.getAll(key).length > 1)) {
      return json({ error: "Unsupported or repeated query parameter." }, 400, { "Cache-Control": "no-store" });
    }
    const triggerId = url.searchParams.get("triggerId") ?? "";
    const attempt = Number(url.searchParams.get("attempt") ?? "1");
    const limit = Number(url.searchParams.get("limit") ?? "5");
    const offset = Number(url.searchParams.get("offset") ?? "0");
    if (!TRIAGE_CAPTURE_TRIGGER_ID_PATTERN.test(triggerId) ||
        !Number.isInteger(attempt) || attempt < 1 || attempt > 100 ||
        !Number.isInteger(limit) || limit < 1 || limit > 5 ||
        !Number.isInteger(offset) || offset < 0 || offset > 200) {
      return json({ error: "Invalid triggerId, attempt, limit, or offset." }, 400, { "Cache-Control": "no-store" });
    }
    const accessResult = await requireAllowedAccessUser(
      request,
      env,
      new Set([TRIAGE_CAPTURE_ADMIN_EMAIL])
    );
    if (accessResult instanceof Response) {
      const headers = new Headers(accessResult.headers);
      headers.set("Cache-Control", "no-store, private");
      return new Response(accessResult.body, { status: accessResult.status, statusText: accessResult.statusText, headers });
    }
    try {
      const captures = await readTriageAgentMcpCaptures(env, triggerId, attempt, limit, offset);
      const headers = new Headers(captures.headers);
      headers.set("Cache-Control", "no-store, private");
      return new Response(captures.body, { status: captures.status, headers });
    } catch {
      return json({ error: "Triage Agent capture storage is unavailable." }, 503, { "Cache-Control": "no-store, private" });
    }
  }

  if (url.pathname === "/mcp") {
    const mcpBlockedToolNames =
      blockedToolNames ?? (await blockedToolNamesForWorkerEnv(env, false));
    const runMcpRequest = async (): Promise<Response> => {
    const isGatewayMode = (env.AUTH_MODE ?? "env") === "gateway";

    let creds: SuperOpsCredentials | undefined;
    if (isGatewayMode) {
      // A producer credential owns one dispatcher account. Arbitrary gateway
      // tenant headers cannot authorize that account or select another one.
      if (env.DISPATCHER_TOKEN) return json({error: "Dispatcher gateway tenant mapping is not configured; use the authenticated env-mode deployment."}, 503);
      const resolved = resolveGatewayCredentials(
        (name) => request.headers.get(name) ?? undefined
      );
      if (resolved.error) {
        return json(
          {
            error: "Missing credentials",
            message: resolved.error,
            required: ["X-SuperOps-API-Token", "X-SuperOps-Subdomain"],
          },
          401
        );
      }
      creds = resolved.creds;
      if (creds) creds.dispatcher = env;
    } else if (env.DISPATCHER_TOKEN && env.SUPEROPS_SUBDOMAIN) {
      // Env mode may still omit creds for initialize and tools/list.
      creds = {
        apiToken: env.DISPATCHER_TOKEN,
        dispatcher: env,
        subdomain: env.SUPEROPS_SUBDOMAIN,
        region: env.SUPEROPS_REGION === "eu" ? "eu" : ("us" as "us" | "eu"),
      };
    }

    const rateLimitProbe = isGatewayMode
      ? undefined
      : await rateLimitProbeAdapterForEnv(env);

    // Propagate credentials through AsyncLocalStorage so getCredentials()/
    // getClient() resolve them (process.env is unavailable on workerd).
    const captureAgentMcpCall = (capture: TriageAgentMcpCapture) =>
      persistTriageAgentMcpCapture(env, capture);
    if (creds) {
      return runWithCredentials(creds, () =>
        handleMcp(request, mcpBlockedToolNames, rateLimitProbe, captureAgentMcpCall)
      );
    }
    return handleMcp(request, mcpBlockedToolNames, rateLimitProbe, captureAgentMcpCall);
    };

    const runConfiguredMcpRequest = async () => {
      const tenantKey = await scriptCatalogueTenantKey(request, env);
      return runWithContinuationScheduler(env, () =>
        runWithOperationStore(env, () =>
          runWithScriptCatalogueStore({
            namespace: env.SUPEROPS_SCRIPT_CATALOGUE,
            tenantKey,
            fn: () => runWithExecutionConfig(env, runMcpRequest),
          })
        )
      );
    };

    if (auditContextApplied) {
      return runConfiguredMcpRequest();
    }

    return runWithWorkerAuditContext(request, env, props, runConfiguredMcpRequest);
  }

  return json({ error: "Not found", endpoints: ["/mcp", "/health"] }, 404);
}

const chatGptMcpApiHandler = {
  async fetch(
    request: Request,
    env: Env,
    ctx?: WorkerExecutionContext
  ): Promise<Response> {
    return runWithWorkerAuditContext(request, env, ctx?.props, async () => {
      const blockedToolNames = await blockedToolNamesForWorkerEnv(env, true);
      const blockedToolCall = await rejectBlockedChatGptToolCall(request, blockedToolNames);
      if (blockedToolCall) {
        return blockedToolCall;
      }

      return handleBaseWorkerFetch(request, env, ctx?.props, true, blockedToolNames, ctx);
    });
  },
};

const chatGptDefaultHandler = {
  async fetch(
    request: Request,
    env: Env,
    ctx?: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/.well-known/openid-configuration") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }
      return json(chatGptOpenIdConfiguration(env));
    }
    if (url.pathname === "/authorize") {
      return handleAuthorize(request, env);
    }

    return handleBaseWorkerFetch(request, env, ctx?.props, false, undefined, ctx);
  },
};

function getChatGptOAuthOptions(env: Env): OAuthProviderOptions<Env> {
  const resource = getChatGptMcpResource(env);
  const authServer = getChatGptAuthorizationServer(env);
  const scopes = getChatGptScopes(env);
  const extendedEmail = normalizeEmail(env.CHATGPT_EXTENDED_GRANT_EMAIL);
  const idleSeconds = 90 * 86400;

  return {
    apiRoute: "/mcp",
    apiHandler: chatGptMcpApiHandler as never,
    defaultHandler: chatGptDefaultHandler as never,
    authorizeEndpoint: `${authServer}/authorize`,
    tokenEndpoint: `${authServer}/token`,
    clientRegistrationEndpoint: `${authServer}/register`,
    // ChatGPT retains its DCR client ID across user reconnects. The provider's
    // 90-day default silently deletes that metadata and strands valid grants.
    clientRegistrationTTL: undefined,
    accessTokenTTL: 3600,
    refreshTokenTTL: 30 * 86400,
    async tokenExchangeCallback({ grantType, userId, props, scope }) {
      // Only this allowlisted identity on the existing scope can roll forward.
      // Unselected grants retain their fixed expiry on refresh.
      if (!extendedEmail || normalizeEmail(userId) !== extendedEmail) return;
      if (normalizeEmail(userFromOAuthProps(props)) !== extendedEmail ||
          !allowedAccessEmails(env).has(extendedEmail)) {
        throw new OAuthError("invalid_grant", { description: "Access no longer allowed." });
      }
      if (scope.length !== 1 || scope[0] !== "superops.read" || !scopes.includes(scope[0])) return;
      if (grantType === "authorization_code") return { refreshTokenTTL: idleSeconds };
      if (grantType === "refresh_token") return { refreshTokenIdleTTL: idleSeconds };
    },
    scopesSupported: scopes,
    requiredScopes: scopes,
    resourceMetadata: {
      resource,
      authorization_servers: [authServer],
      bearer_methods_supported: ["header"],
      resource_name: "SuperOps MCP",
    },
    clientRegistrationCallback: validateClientRegistration,
    onError: () => undefined,
  };
}

function getChatGptOAuthProvider(env: Env): OAuthProvider<Env> {
  return new OAuthProvider<Env>(getChatGptOAuthOptions(env));
}

function safeCatalogueSyncError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return raw
    .replace(/\bBearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\b(password|token|secret|api[_-]?key)\b\s*[:=]\s*\S+/gi, "$1=[redacted]")
    .slice(0, 500);
}

type ScheduledExecutionContext = {
  waitUntil(promise: Promise<unknown>): void;
};

// A private service binding only. The default HTTP handler has no queue route.
export class TriageQueueReader extends WorkerEntrypoint<Env> {
  async fetch(request: Request): Promise<Response> {
    return captureGraphql(this.env, this.ctx as ScheduledExecutionContext, () => readTriageQueue(request, this.env));
  }
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx?: WorkerExecutionContext
  ): Promise<Response> {
    return runWithTriageLeaseEnvironment(env, () => captureGraphql(env, ctx, async () => {
      const url = new URL(request.url);
      if (isChatGptDirectRequest(url, env)) {
        // Existing clients also discover this single resource at the origin.
        // The v1 provider serves RFC 9728 metadata at the resource-specific path.
        if (url.pathname === "/.well-known/oauth-protected-resource" &&
            (request.method === "GET" || request.method === "OPTIONS")) {
          url.pathname += new URL(getChatGptMcpResource(env)).pathname;
          request = new Request(url, request);
        }
        return getChatGptOAuthProvider(env).fetch(
          request,
          env,
          ensureExecutionContext(ctx) as never
        );
      }

      return handleBaseWorkerFetch(request, env, ctx?.props, false, undefined, ctx);
    }));
  },
  scheduled(
    _controller: unknown,
    env: Env,
    ctx: ScheduledExecutionContext
  ): void {
    if (!env.DISPATCHER_TOKEN || !env.SUPEROPS_SUBDOMAIN) return;
    const credentials: SuperOpsCredentials = {
      apiToken: env.DISPATCHER_TOKEN,
      dispatcher: env,
      subdomain: env.SUPEROPS_SUBDOMAIN,
      region: env.SUPEROPS_REGION === "eu" ? "eu" : "us",
    };
    const work = captureGraphql(env, ctx, async () => {
      const tenantKey = await envTenantOwnerHash({
        subdomain: credentials.subdomain,
        region: credentials.region,
      });
      return runWithAuditContext(
        {
          requestId: `script-catalogue-nightly-${new Date().toISOString()}`,
          ownerHash: tenantKey,
          ownerIdentityRequired: false,
          ...runtimeFlagsFromEnv(env),
        },
        () => runWithCredentials(credentials, () =>
          runWithExecutionConfig(env, () =>
            runWithExecutionContext("superops_script_catalogue_sync", () =>
              runWithScriptCatalogueStore({
                namespace: env.SUPEROPS_SCRIPT_CATALOGUE,
                tenantKey,
                fn: () => syncScriptCatalogue(),
              })
            )
          )
        )
      );
    }).catch((error) => {
      console.error("SuperOps script catalogue nightly sync failed:", safeCatalogueSyncError(error));
    });
    ctx.waitUntil(work);
  },
};
