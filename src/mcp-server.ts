/**
 * Shared MCP server factory for SuperOps.ai.
 *
 * This module is **side-effect free** (importing it never starts a transport),
 * so it can be reused by every entrypoint:
 * - `index.ts`  — stdio + Node HTTP transport
 * - `worker.ts` — Cloudflare Workers (Web Standard) transport
 *
 * All SuperOps.ai tools are exposed upfront (flat architecture) for universal
 * MCP client compatibility.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { assertTriageRunStart, assertTriageRunWriteLease, recordTriageRunQuery, recordTriageRunPreparation, recordTriageRunReadFailure, runWithTriageRunContext } from "./triage-run-lease.js";
import { attachSafeErrorContract, safeSuperOpsErrorMetadata } from "./error-contract.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import type { Domain, DomainTools, ToolDefinition } from "./types.js";
import { getCredentials, getClient } from "./client.js";
import { dispatcherDiagnostics, dispatcherEnvironment } from "./dispatcher.js";
import { dispatcherReadFailure, withDispatcherReadScope } from "./dispatcher-read-journal.js";
import { setServerRef } from "./utils/server-ref.js";
import {
  auditToolCall,
  blockedToolReason,
  classifyTool,
  errorSummaryFromResult,
  sanitizeError,
  sanitizeText,
  sanitizeToolResult,
  toolAuditMetadata,
  type ToolResult,
  type ToolCategory,
  type AuditMetadata,
} from "./audit.js";
import {
  executionDiagnostics,
  getExecutionConfig,
  getExecutionState,
  finishExecution,
  logExecutionDiagnostics,
  runWithExecutionContext,
} from "./execution.js";
import { boundedToolResult } from "./utils/tool-result.js";
import { beginTriageTiming } from "./triage-timing.js";
import { publishToolDefinition } from "./tool-catalogue.js";
import {
  parseTriageAgentCaptureContext,
  stripTriageAgentCaptureContext,
  TRIAGE_AGENT_CAPTURE_CONTEXT_SCHEMA,
  type TriageAgentMcpCapture,
} from "./triage-agent-capture.js";
import {
  handleTriageEmergingIssueUpsert,
  triageEmergingIssueTool,
} from "./triage-emerging-issue.js";
import {
  currentOwnerHash,
  getOperationStore,
  operationResultView,
  type OperationLedgerRecord,
} from "./operation-store.js";
import { type RateLimitProbeAdapter } from "./rate-limit-probe.js";

// Lazy-loaded domain modules
const domainCache = new Map<Domain, DomainTools>();

// All domain tools, collected once at startup.
//
// The tool set is static and credential-independent, but a fresh server is
// created per request (for credential isolation), so the assembled list is
// memoized at module scope to avoid rebuilding it on every request.
let allDomainTools: ToolDefinition[] | null = null;

export async function loadDomain(domain: Domain): Promise<DomainTools> {
  const cached = domainCache.get(domain);
  if (cached) {
    return cached;
  }

  let tools: DomainTools;
  switch (domain) {
    case "clients": {
      const { getClientsTools } = await import("./domains/clients.js");
      tools = getClientsTools();
      break;
    }
    case "tickets": {
      const { getTicketsTools } = await import("./domains/tickets.js");
      tools = getTicketsTools();
      break;
    }
    case "assets": {
      const { getAssetsTools } = await import("./domains/assets.js");
      tools = getAssetsTools();
      break;
    }
    case "scripts": {
      const { getScriptsTools } = await import("./domains/scripts.js");
      tools = getScriptsTools();
      break;
    }
    case "script_catalogue": {
      const { getScriptCatalogueTools } = await import("./domains/script-catalogue.js");
      tools = getScriptCatalogueTools();
      break;
    }
    case "alerts": {
      const { getAlertsTools } = await import("./domains/alerts.js");
      tools = getAlertsTools();
      break;
    }
    case "technicians": {
      const { getTechniciansTools } = await import("./domains/technicians.js");
      tools = getTechniciansTools();
      break;
    }
    case "custom": {
      const { getCustomTools } = await import("./domains/custom.js");
      tools = getCustomTools();
      break;
    }
    default:
      throw new Error(`Unknown domain: ${domain}`);
  }

  domainCache.set(domain, tools);
  return tools;
}

/**
 * Domain metadata for navigation
 */
const domainDescriptions: Record<Domain, string> = {
  clients:
    "Client/company management - list, get, search accounts and company information",
  tickets:
    "Ticket management - list, get, read-only created-time historical query/reporting, create tickets, and manage support workflow",
  assets:
    "Asset management - list and get hardware/software assets, endpoint inventory",
  scripts:
    "Script management - list saved RMM scripts, inspect safe metadata, review execution activity, and gated single-asset execution",
  script_catalogue:
    "Central authoritative SuperOps script catalogue - recommend exact read-only RMM scripts from the last complete nightly snapshot",
  alerts:
    "Alert management - list, retrieve, create, resolve, and summarise SuperOps alerts",
  technicians:
    "Technician management - list and get support staff and technician information",
  custom: "Custom queries - execute advanced GraphQL queries with full API access",
};

/**
 * Load all domain tools (lazy-loaded on first access)
 */
async function getAllDomainTools(): Promise<ToolDefinition[]> {
  if (allDomainTools !== null) {
    return allDomainTools;
  }

  const domains: Domain[] = [
    "clients",
    "tickets",
    "assets",
    "scripts",
    "script_catalogue",
    "alerts",
    "technicians",
    "custom",
  ];
  const tools: ToolDefinition[] = [];

  for (const domain of domains) {
    const domainTools = await loadDomain(domain);
    tools.push(...domainTools.tools);
  }

  allDomainTools = tools;
  return tools;
}

export type McpServerOptions = {
  blockedToolNames?: ReadonlySet<string>;
  rateLimitProbe?: RateLimitProbeAdapter;
  triageAgentCapture?: (capture: TriageAgentMcpCapture) => Promise<void>;
};

function toolWithTriageCaptureContext(tool: ToolDefinition): ToolDefinition {
  if (!tool.name.startsWith("superops_")) return tool;
  return {
    ...tool,
    inputSchema: {
      ...tool.inputSchema,
      properties: {
        ...tool.inputSchema.properties,
        triageCapture: TRIAGE_AGENT_CAPTURE_CONTEXT_SCHEMA,
      },
    },
  };
}

export async function blockedToolNamesByCategory(
  categories: ReadonlySet<ToolCategory>
): Promise<Set<string>> {
  if (categories.size === 0) {
    return new Set();
  }

  const domainTools = await getAllDomainTools();
  return new Set(
    domainTools
      .filter((tool) => categories.has(classifyTool(tool.name).category))
      .map((tool) => tool.name)
  );
}

const CHATGPT_DIRECT_TRIAGE_PLAN_TOOL_NAME = "superops_tickets_apply_triage_plan";
const CHATGPT_DIRECT_OPERATION_CANCEL_TOOL_NAME = "superops_operations_cancel";
const CHATGPT_DIRECT_SCRIPT_EXECUTION_TOOL_NAME = "superops_scripts_execute_on_asset";
const CHATGPT_DIRECT_NAVIGATION_TOOL_NAME = "superops_navigate";

// API-triggered triage must start from its trusted half-open time window. Keep
// the normal direct read surface available by default, but allow production to
// opt into a smaller catalogue that removes broad/preparation reads which can
// otherwise add an unnecessary discovery turn or queue-wide SuperOps call.
const CHATGPT_DIRECT_TARGETED_TRIAGE_BLOCKED_TOOL_NAMES = [
  "superops_status",
  "superops_test_connection",
  "superops_operations_get",
  "superops_operations_results",
  "superops_operations_cancel",
  "superops_tickets_list",
  "superops_tickets_recent",
  "superops_tickets_created_between",
  "superops_tickets_report",
  "superops_tickets_triage_snapshot",
  "superops_tickets_field_options",
  "superops_operations_dispatcher_diagnostics",
] as const;

export type ChatGptDirectToolPolicy = {
  generalMutatingToolsAllowed?: boolean;
  customMutationsAllowed?: boolean;
  reviewedTriagePlanAllowed?: boolean;
  scriptExecutionAllowed?: boolean;
  targetedTriageOnly?: boolean;
};

/**
 * ChatGPT direct-route policy derives its synchronous-mutation and broad-query
 * blocklist from the same assembled registry returned by tools/list.
 */
export async function chatGptDirectBlockedToolNames(
  policy: ChatGptDirectToolPolicy = {}
): Promise<Set<string>> {
  const categories = new Set<ToolCategory>(["custom_query"]);
  if (policy.generalMutatingToolsAllowed !== true) {
    categories.add("write");
  }
  if (policy.customMutationsAllowed !== true) {
    categories.add("custom_mutation");
  }
  if (policy.scriptExecutionAllowed !== true) {
    categories.add("script_execution");
  }

  const blocked = await blockedToolNamesByCategory(categories);
  // Navigation only describes tools that are already exposed by tools/list.
  // Blocking it on the direct route prevents an avoidable discovery turn in
  // API-triggered automation while leaving the actual read/write tools intact.
  blocked.add(CHATGPT_DIRECT_NAVIGATION_TOOL_NAME);
  if (policy.reviewedTriagePlanAllowed === true) {
    blocked.delete(CHATGPT_DIRECT_TRIAGE_PLAN_TOOL_NAME);
    blocked.delete(CHATGPT_DIRECT_OPERATION_CANCEL_TOOL_NAME);
  } else {
    blocked.add(CHATGPT_DIRECT_TRIAGE_PLAN_TOOL_NAME);
    blocked.add(CHATGPT_DIRECT_OPERATION_CANCEL_TOOL_NAME);
  }
  if (policy.scriptExecutionAllowed === true) {
    blocked.delete(CHATGPT_DIRECT_SCRIPT_EXECUTION_TOOL_NAME);
  } else {
    blocked.add(CHATGPT_DIRECT_SCRIPT_EXECUTION_TOOL_NAME);
  }
  // Apply this last so the targeted catalogue remains authoritative even when
  // a broader direct-route policy has explicitly enabled operation controls.
  if (policy.targetedTriageOnly === true) {
    for (const toolName of CHATGPT_DIRECT_TARGETED_TRIAGE_BLOCKED_TOOL_NAMES) {
      blocked.add(toolName);
    }
  }
  return blocked;
}

export const chatGptDirectBlockedMutationToolNames =
  chatGptDirectBlockedToolNames;
// Navigation / discovery tool - helps the LLM find the right tools
const navigationTool: ToolDefinition = {
  name: "superops_navigate",
  description:
    "Discover available SuperOps.ai tools by domain. Returns tool names and descriptions for the selected domain. All tools are callable at any time — this is a help/discovery aid, not a prerequisite.",
  inputSchema: {
    type: "object",
    properties: {
      domain: {
        type: "string",
        description: `The domain to explore:
- clients: ${domainDescriptions.clients}
- tickets: ${domainDescriptions.tickets}
- assets: ${domainDescriptions.assets}
- scripts: ${domainDescriptions.scripts}
- script_catalogue: ${domainDescriptions.script_catalogue}
- alerts: ${domainDescriptions.alerts}
- technicians: ${domainDescriptions.technicians}
- custom: ${domainDescriptions.custom}`,
        enum: ["clients", "tickets", "assets", "scripts", "script_catalogue", "alerts", "technicians", "custom"],
      },
    },
    required: ["domain"],
  },
};

// Status tool - shows credentials status and available domains
const statusTool: ToolDefinition = {
  name: "superops_status",
  description: "Show credentials status and available domains",
  inputSchema: {
    type: "object",
    properties: {},
  },
};

const operationTools: ToolDefinition[] = [
  {
    name: "superops_operations_get",
    description:
      "Read durable execution status for one SuperOps MCP operation by operation ID. Does not call SuperOps.",
    inputSchema: {
      type: "object",
      properties: {
        operationId: {
          type: "string",
          description: "Durable operation ID returned by an incomplete operation.",
        },
      },
      required: ["operationId"],
    },
  },
  {
    name: "superops_operations_results",
    description:
      "List recent durable operation summaries visible to the current authenticated caller. Does not call SuperOps.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "superops_operations_dispatcher_diagnostics",
    description:
      "Read redacted upstream attempt status and error codes for receipts attached to one owner-visible durable operation, or for up to 20 exact dispatcher receipt IDs. Never returns request/response bodies, headers, tokens, or idempotency keys; does not resubmit work.",
    inputSchema: {
      type: "object",
      properties: {
        operationId: {
          type: "string",
          description: "Exact durable operation ID from superops_operations_get or superops_operations_results.",
        },
        requestIds: {
          type: "array",
          items: {type: "string", pattern: "^[0-9a-fA-F-]{36}$"},
          minItems: 1,
          maxItems: 20,
          description: "Exact dispatcher receipt UUIDs from safe MCP diagnostics. Use instead of operationId when inspecting read-call receipts not stored on a durable operation.",
        },
      },
    },
  },
  {
    name: "superops_operations_cancel",
    description:
      "High-risk durable-control tool. Atomically cancels one nonterminal operation after a matching status read. It never calls SuperOps, refuses active leases, and preserves ambiguous or partial-write evidence as terminal reconciliation failures.",
    inputSchema: {
      type: "object",
      properties: {
        operationId: {
          type: "string",
          description: "Exact durable operation ID to cancel.",
        },
        expectedUpdatedAt: {
          type: "string",
          description: "Exact updatedAt from the latest superops_operations_get response.",
        },
        reason: {
          type: "string",
          description: "Optional bounded operational reason; do not include ticket or customer content.",
          maxLength: 240,
        },
      },
      required: ["operationId", "expectedUpdatedAt"],
    },
  },
  triageEmergingIssueTool,
];
// Connection test tool
const testConnectionTool: ToolDefinition = {
  name: "superops_test_connection",
  description:
    "Test the connection to SuperOps.ai API using configured credentials.",
  inputSchema: {
    type: "object",
    properties: {},
  },
};

/**
 * Resolve per-request gateway credentials from a header accessor.
 *
 * Works with any transport: pass a getter that returns a (lowercased) header
 * value. Returns `{ creds }` on success, or `{ error }` when required headers
 * are missing.
 */
export function resolveGatewayCredentials(
  getHeader: (lowerName: string) => string | undefined
): {
  creds?: { apiToken: string; subdomain: string };
  error?: string;
} {
  const apiToken = getHeader("x-superops-api-token");
  const subdomain = getHeader("x-superops-subdomain");
  if (!apiToken || !subdomain) {
    return {
      error:
        "Gateway mode requires X-SuperOps-API-Token and X-SuperOps-Subdomain headers",
    };
  }
  return { creds: { apiToken, subdomain } };
}

function errorResult(message: string, metadata?: Record<string, unknown>): ToolResult {
  return {
    content: [{ type: "text", text: `Error: ${message}` }],
    isError: true,
    ...(metadata ? { structuredContent: metadata } : {}),
  };
}

async function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  rateLimitProbe?: RateLimitProbeAdapter
): Promise<ToolResult> {
  const blockedReason = blockedToolReason(name);
  if (blockedReason) {
    return errorResult(blockedReason);
  }

  // Handle test connection
  if (name === "superops_test_connection") {
    const creds = getCredentials();
    if (!creds) {
      return errorResult("SuperOps API credentials are not configured.");
    }

    try {
      // Deliberately bounded health probe, not a complete-list tool.
      await getClient().query("query ConnectionProbe($input: ListInfoInput!) { getClientList(input: $input) { clients { accountId } listInfo { page pageSize hasMore totalCount } } }", {input: {page: 1, pageSize: 1}});

      return {
        content: [
          {
            type: "text",
            text: `Connection successful!\n\nCredentials configured for:\n- Subdomain: ${creds.subdomain}\n- Region: ${creds.region ?? "us"}\n\nAPI is responding correctly.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Connection test failed: ${sanitizeError(error)}`,
          },
        ],
        isError: true,
      };
    }
  }

  // Handle navigation / discovery helper
  if (name === "superops_navigate") {
    const { domain } = args as { domain?: string };
    const validDomains: Domain[] = [
      "clients",
      "tickets",
      "assets",
      "scripts",
      "script_catalogue",
      "alerts",
      "technicians",
      "custom",
    ];

    if (!domain || !validDomains.includes(domain as Domain)) {
      return {
        content: [
          {
            type: "text",
            text: `Invalid domain. Please choose from: ${validDomains.join(", ")}`,
          },
        ],
        isError: true,
      };
    }

    const domainTools = await loadDomain(domain as Domain);
    const toolSummary = domainTools.tools
      .map((t) => `- ${t.name}: ${t.description}`)
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `${domainDescriptions[domain as Domain]}\n\nAvailable tools:\n${toolSummary}\n\nYou can call any of these tools directly.`,
        },
      ],
    };
  }

  // Handle status
  if (name === "superops_status") {
    const creds = getCredentials();
    const credStatus = creds
      ? `Configured (subdomain: ${creds.subdomain}, region: ${creds.region ?? "us"})`
      : "NOT CONFIGURED - SuperOps API credentials are required";

    return {
      content: [
        {
          type: "text",
          text: `SuperOps.ai MCP Server Status\n\nCredentials: ${credStatus}\nAvailable domains: ${Object.keys(domainDescriptions).join(", ")}\n\nAll tools are available at all times. Use superops_navigate to discover tools by domain.`,
        },
      ],
    };
  }

  if (name === "superops_operations_get") {
    const operationId = typeof args.operationId === "string" ? args.operationId.trim() : "";
    if (!operationId) {
      return errorResult("operationId is required.");
    }
    const ownerHash = currentOwnerHash();
    const record = await getOperationStore().get(operationId, ownerHash);
    if (!record || record.ownerHash !== ownerHash) {
      return errorResult("Operation was not found or is not visible to this caller.");
    }
    return {
      content: [{ type: "text", text: JSON.stringify(operationResultView(record), null, 2) }],
    };
  }

  if (name === "superops_operations_results") {
    const records = await getOperationStore().list(currentOwnerHash());
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(records, null, 2),
        },
      ],
    };
  }
  if (name === "superops_operations_dispatcher_diagnostics") {
    const operationId = typeof args.operationId === "string" ? args.operationId.trim() : "";
    const suppliedIds = args.requestIds;
    if (operationId && suppliedIds !== undefined) return errorResult("Provide operationId or requestIds, not both.");
    let receipts: Array<{itemId?: string; requestId: string; state?: string}>;
    let operation: OperationLedgerRecord | undefined;
    if (operationId) {
      const ownerHash = currentOwnerHash();
      const record = await getOperationStore().get(operationId, ownerHash);
      if (!record || record.ownerHash !== ownerHash) return errorResult("Operation was not found or is not visible to this caller.");
      operation = record;
      receipts = record.expectedItems.flatMap((itemId) => {
        const receipt = record.itemStates[itemId]?.dispatcherReceipt;
        if (!receipt || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(receipt.requestId)) return [];
        return [{itemId, requestId: receipt.requestId, state: receipt.state}];
      }).slice(0, 20);
    } else if (Array.isArray(suppliedIds) && suppliedIds.length > 0 && suppliedIds.length <= 20 && suppliedIds.every((id) => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))) {
      receipts = [...new Set(suppliedIds as string[])].map((requestId) => ({requestId}));
    } else {
      return errorResult("Provide an owner-visible operationId or 1–20 valid dispatcher requestIds.");
    }
    const credentials = getCredentials();
    const diagnostics = await Promise.all(receipts.map(async (receipt) => {
      try {
        return {...(receipt.itemId ? {itemId: receipt.itemId} : {}), receiptState: receipt.state,
          ...(await dispatcherDiagnostics(receipt.requestId, credentials?.dispatcher ?? dispatcherEnvironment()) as Record<string, unknown>)};
      } catch (error) {
        return {...(receipt.itemId ? {itemId: receipt.itemId} : {}), receiptState: receipt.state,
          error: sanitizeText(error instanceof Error ? error.message : "Dispatcher diagnostics failed.")};
      }
    }));
    return {
      content: [{type: "text", text: JSON.stringify({...(operationId ? {operationId} : {}), receiptCount: receipts.length,
        truncated: operation ? operation.expectedItems.filter((itemId) => Boolean(operation?.itemStates[itemId]?.dispatcherReceipt?.requestId)).length > receipts.length : false,
        receipts: diagnostics}, null, 2)}],
    };
  }
  if (name === "superops_operations_cancel") {
    const operationId = typeof args.operationId === "string" ? args.operationId.trim() : "";
    const expectedUpdatedAt = typeof args.expectedUpdatedAt === "string"
      ? args.expectedUpdatedAt.trim()
      : "";
    const reason = typeof args.reason === "string" ? args.reason.trim() : undefined;
    if (!operationId || !expectedUpdatedAt || !Number.isFinite(Date.parse(expectedUpdatedAt))) {
      return errorResult("operationId and a valid expectedUpdatedAt are required.");
    }
    if (reason && reason.length > 240) {
      return errorResult("reason must not exceed 240 characters.");
    }
    const ownerHash = currentOwnerHash();
    const cancelled = await getOperationStore().cancel({
      operationId,
      ownerHash,
      expectedUpdatedAt,
      reason,
    });
    return {
      content: [{ type: "text", text: JSON.stringify(operationResultView(cancelled), null, 2) }],
    };
  }
  if (name === "superops_triage_emerging_issue_upsert") {
    return handleTriageEmergingIssueUpsert(args);
  }
  if (name.startsWith("superops_rate_limit_probe_")) {
    if (!rateLimitProbe) {
      return errorResult("The rate-limit probe is disabled on this MCP runtime.");
    }
    return rateLimitProbe.handleCall(name, args);
  }
  // Check for credential issues before domain calls
  const creds = getCredentials();
  if (!creds) {
    return errorResult("SuperOps API credentials are not configured.");
  }

  // Route to appropriate domain handler based on tool name prefix
  if (name.startsWith("superops_clients_")) {
    const domainTools = await loadDomain("clients");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_tickets_")) {
    const domainTools = await loadDomain("tickets");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_assets_")) {
    const domainTools = await loadDomain("assets");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_scripts_")) {
    const domainTools = await loadDomain("scripts");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_script_catalog_")) {
    const domainTools = await loadDomain("script_catalogue");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_alerts_")) {
    const domainTools = await loadDomain("alerts");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_technicians_")) {
    const domainTools = await loadDomain("technicians");
    return domainTools.handleCall(name, args);
  }
  if (name.startsWith("superops_custom_")) {
    const domainTools = await loadDomain("custom");
    return domainTools.handleCall(name, args);
  }

  // Unknown tool
  return {
    content: [
      {
        type: "text",
        text: `Unknown tool: ${name}. Use superops_navigate to discover available tools by domain.`,
      },
    ],
    isError: true,
  };
}

function enrichAuditMetadataFromResult(
  toolName: string,
  result: ToolResult,
  metadata: AuditMetadata | undefined
): AuditMetadata | undefined {
  if (result.isError) {
    return metadata;
  }

  const text = result.content.find((item) => item.type === "text")?.text;
  if (!text) {
    return metadata;
  }

  try {
    const parsed = JSON.parse(text) as {
      source?: { status?: unknown; page?: unknown; max?: unknown };
      initialCandidateCount?: unknown;
      candidateTicketNumbers?: unknown;
      operation?: {
        state?: unknown;
        complete?: unknown;
        continuationRequired?: unknown;
      };
      results?: Array<{
        finalOutcome?: unknown;
        failureStage?: unknown;
      }>;
    };
    if (toolName === "superops_tickets_triage_snapshot") {
      return {
        ...metadata,
        triageSnapshot: {
          status: parsed.source?.status,
          page: parsed.source?.page,
          max: parsed.source?.max,
          candidateCount: parsed.initialCandidateCount,
          ticketNumbers: parsed.candidateTicketNumbers,
          safeRead: true,
        },
      };
    }
    if (toolName === "superops_tickets_apply_triage_plan") {
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      return {
        ...metadata,
        triageApply: {
          operationState: parsed.operation?.state,
          complete: parsed.operation?.complete,
          continuationRequired: parsed.operation?.continuationRequired,
          finalOutcomes: results.map((item) => item.finalOutcome),
          failureStages: results
            .map((item) => item.failureStage)
            .filter((stage) => typeof stage === "string" && stage.length > 0),
        },
      };
    }
    return metadata;
  } catch {
    return metadata;
  }
}

function isTriageTelemetryTool(toolName: string): boolean {
  return toolName === "superops_tickets_query" ||
    toolName === "superops_tickets_get_safe" ||
    toolName === "superops_tickets_get_safe_by_number" ||
    toolName === "superops_tickets_field_options" ||
    toolName === "superops_tickets_triage_snapshot" ||
    toolName === "superops_tickets_prepare_triage_plan" ||
    toolName === "superops_tickets_triage_evidence_recover" ||
    toolName === "superops_tickets_apply_triage_plan";
}

function safeRetryTrace(details: unknown): unknown[] | undefined {
  if (!Array.isArray(details)) return undefined;
  return details.flatMap((value) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return [];
    const item = value as Record<string, unknown>;
    const required = [
      "attempt",
      "source",
      "retryAfterSupplied",
      "parsedDelayMs",
      "cappedDelayMs",
      "actualDelayMs",
    ];
    if (!required.every((key) => key in item)) return [];
    return [{
      attempt: item.attempt,
      source: item.source,
      retryAfterSupplied: item.retryAfterSupplied,
      suppliedDelayMs: item.suppliedDelayMs,
      parsedDelayMs: item.parsedDelayMs,
      cappedDelayMs: item.cappedDelayMs,
      actualDelayMs: item.actualDelayMs,
      operationName: item.operationName,
      itemKey: item.itemKey,
    }];
  });
}

const SAFE_FAILURE_DIAGNOSTIC_TOKEN = /^[A-Za-z0-9._:-]{1,128}$/;
const SAFE_FAILURE_DIAGNOSTIC_OPERATION = /^[A-Za-z_][A-Za-z0-9_]{0,96}$/;
const SAFE_FAILURE_DIAGNOSTIC_ITEM = /^[A-Za-z0-9._:#-]{1,128}$/;

function safeFailureDiagnosticToken(value: unknown): string | undefined {
  return typeof value === "string" && SAFE_FAILURE_DIAGNOSTIC_TOKEN.test(value)
    ? value
    : undefined;
}

function safeFailureDiagnosticMessage(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  let message = sanitizeText(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (message.length === 0) return undefined;
  message = message
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/((?:token|secret|password|api[_-]?key|authorization|cookie)\s*[:=]\s*)\S+/gi, "$1[redacted]")
    .replace(/https?:\/\/\S+/gi, "[redacted-url]")
    .replace(/[A-Za-z]:\\[^\s)"']+/g, "[redacted-path]")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
    .replace(/\b(subject|description|content|note|requester|client|company|customer)\s*[:=]\s*[^;]+/gi, "$1: [redacted]");
  return message.length > 512 ? `${message.slice(0, 509)}...` : message;
}

function triageFailureDiagnostics(
  toolName: string,
  result: ToolResult,
  diagnostics: Record<string, unknown>,
): Array<Record<string, unknown>> | undefined {
  const entries: Array<Record<string, unknown>> = [];
  const requestTrace = Array.isArray(diagnostics.requestTrace)
    ? diagnostics.requestTrace.filter(
      (value): value is Record<string, unknown> =>
        typeof value === "object" && value !== null && !Array.isArray(value),
    )
    : [];
  const failedRequest = [...requestTrace].reverse().find((request) =>
    request.ok === false ||
    (typeof request.status === "number" && request.status >= 400) ||
    request.status === "networkError" ||
    request.status === "requestTimeout",
  );

  if (result.isError) {
    const diagnostic: Record<string, unknown> = {
      stage: "mcp_tool",
      errorType: "McpToolError",
      errorCode: "tool_error_without_failed_request",
      message: result.structuredContent?.readRecoveryDurable === true
        ? safeFailureDiagnosticMessage(`${result.structuredContent.errorClass}: ${result.structuredContent.reasonCode}`)
        : safeFailureDiagnosticMessage(errorSummaryFromResult(result)),
    };
    if (failedRequest) {
      diagnostic.errorType = safeFailureDiagnosticToken(failedRequest.errorClass);
      diagnostic.errorCode = safeFailureDiagnosticToken(failedRequest.graphqlCode ?? failedRequest.errorClass);
      if (typeof failedRequest.status === "number") diagnostic.httpStatus = failedRequest.status;
      if (typeof failedRequest.index === "number") diagnostic.requestIndex = failedRequest.index;
      if (typeof failedRequest.operationName === "string" && SAFE_FAILURE_DIAGNOSTIC_OPERATION.test(failedRequest.operationName)) {
        diagnostic.operationName = failedRequest.operationName;
      }
      if (typeof failedRequest.itemKey === "string" && SAFE_FAILURE_DIAGNOSTIC_ITEM.test(failedRequest.itemKey)) {
        diagnostic.itemKey = failedRequest.itemKey;
      }
    }
    if (diagnostic.message !== undefined || diagnostic.httpStatus !== undefined || diagnostic.errorCode !== undefined) {
      entries.push(diagnostic);
    }
  }

  if (toolName === "superops_tickets_apply_triage_plan" || toolName === "superops_tickets_prepare_triage_plan") {
    const text = result.content.find((item) => item.type === "text")?.text;
    if (text) {
      try {
        const parsed = JSON.parse(text) as { results?: unknown };
        if (Array.isArray(parsed.results)) {
          for (const value of parsed.results) {
            if (typeof value !== "object" || value === null || Array.isArray(value)) continue;
            const item = value as Record<string, unknown>;
            const stage = safeFailureDiagnosticToken(item.failureStage);
            const errorType = safeFailureDiagnosticToken(
              item.primaryGraphqlClassification ?? item.terminalFailureClass ?? item.initialFailureClass,
            );
            const errorCode = safeFailureDiagnosticToken(
              item.primaryGraphqlCode ?? item.terminalFailureClass ?? item.terminalReason ??
                (toolName === "superops_tickets_prepare_triage_plan" ? item.preparationIssue : undefined),
            );
            const message = safeFailureDiagnosticMessage(
              item.failureReason ?? item.terminalFailureReason ?? item.initialFailureReason,
            );
            const itemKey = typeof item.ticketNumber === "string" && SAFE_FAILURE_DIAGNOSTIC_ITEM.test(item.ticketNumber)
              ? item.ticketNumber
              : undefined;
            if (stage === undefined && errorType === undefined && errorCode === undefined && message === undefined) continue;
            entries.push({
              ...(stage === undefined ? {} : { stage }),
              ...(errorType === undefined ? {} : { errorType }),
              ...(errorCode === undefined ? {} : { errorCode }),
              ...(message === undefined ? {} : { message }),
              ...(itemKey === undefined ? {} : { itemKey }),
            });
            if (entries.length >= 32) break;
          }
        }
      } catch {
        // The normal tool-result sanitizer already handles malformed text;
        // diagnostic telemetry remains optional and bounded.
      }
    }
  }

  return entries.length > 0 ? entries.slice(0, 32) : undefined;
}

function appendTriageExecutionTelemetry(
  toolName: string,
  result: ToolResult,
): ToolResult {
  if (!isTriageTelemetryTool(toolName)) return result;
  const diagnostics = executionDiagnostics();
  if (!diagnostics) return result;

  const subrequests = diagnostics.subrequests as {
    used?: unknown;
    budget?: unknown;
    safetyMargin?: unknown;
  } | undefined;
  const retries = diagnostics.retries as {
    count?: unknown;
    details?: unknown;
  } | undefined;
  const trace = {
    executionTraceId: diagnostics.executionTraceId,
    invocationId: diagnostics.invocationId,
    operationId: diagnostics.operationId,
    toolName: diagnostics.toolName,
    durationMs: diagnostics.durationMs,
    subrequestsUsed: subrequests?.used,
    subrequestBudget: subrequests?.budget,
    subrequestSafetyMargin: subrequests?.safetyMargin,
    retryCount: retries?.count,
    requestsByType: diagnostics.requestsByType,
    requestTrace: diagnostics.requestTrace,
    requestTraceTruncated: diagnostics.requestTraceTruncated,
    retryTrace: safeRetryTrace(retries?.details),
    failureDiagnostics: triageFailureDiagnostics(toolName, result, diagnostics),
  };
  if (getExecutionConfig().callAuditEnabled) {
    // A compact allowlisted event survives even when no upstream call was
    // made (validation/policy failure). No raw result, message or input values.
    const requests = Array.isArray(trace.requestTrace) ? trace.requestTrace as Record<string, unknown>[] : [];
    console.log(JSON.stringify({
      event: "mcp.triage_execution_finished", timestamp: new Date().toISOString(),
      invocationId: trace.invocationId, executionTraceId: trace.executionTraceId,
      toolName, success: !result.isError, durationMs: trace.durationMs,
      subrequestsUsed: trace.subrequestsUsed,
      dispatcherSubmissions: requests.filter(r => r.provider === "dispatcher" && r.type !== "dispatcherPoll").length,
      mutationSubmissions: requests.filter(r => r.provider === "dispatcher" && r.operationType === "mutation").length,
      failureCodes: trace.failureDiagnostics?.map(d => ({stage:d.stage,errorType:d.errorType,errorCode:d.errorCode,requestIndex:d.requestIndex})),
    }));
  }

  // Some MCP clients expose only the first text content item to the model even
  // though the protocol permits multiple content items. Keep the original
  // result shape for existing clients, but also place the safe telemetry in
  // the primary text item so the Agent cannot silently lose the call trace.
  const telemetryText = JSON.stringify({ mcpExecution: trace });
  // Error metadata has already passed the strict allowlist. Add only this
  // server-owned trace afterwards, so structured-only clients retain the
  // same execution evidence without passing through arbitrary result fields.
  const structuredErrorTelemetry = result.isError
    ? { structuredContent: { ...result.structuredContent, mcpExecution: trace } }
    : {};
  const [firstContent, ...remainingContent] = result.content;
  if (firstContent?.type === "text") {
    let primaryText = firstContent.text;
    try {
      const parsed = JSON.parse(primaryText) as unknown;
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        primaryText = JSON.stringify({
          ...(parsed as Record<string, unknown>),
          mcpExecution: trace,
        }, null, 2);
      } else {
        primaryText = `${primaryText}\n\n${telemetryText}`;
      }
    } catch {
      primaryText = `${primaryText}\n\n${telemetryText}`;
    }

    return {
      ...result,
      ...structuredErrorTelemetry,
      content: [
        { ...firstContent, text: primaryText },
        ...remainingContent,
        { type: "text", text: telemetryText },
      ],
    };
  }

  return {
    ...result,
    ...structuredErrorTelemetry,
    content: [
      ...result.content,
      { type: "text", text: telemetryText },
    ],
  };
}

/**
 * Create and configure an MCP Server instance with all request handlers.
 * Called once for stdio, or per-request for HTTP / Workers transports.
 */
export function createMcpServer(options: McpServerOptions = {}): Server {
  const blockedToolNames = options.blockedToolNames ?? new Set<string>();
  const server = new Server(
    {
      name: "superops-mcp",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );
  setServerRef(server);

  // List available tools - returns the assembled catalogue minus tools blocked
  // by the current route/runtime policy.
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const domainTools = await getAllDomainTools();
    const tools = [
      navigationTool,
      statusTool,
      testConnectionTool,
      ...operationTools,
      ...domainTools,
      ...(options.rateLimitProbe?.tools ?? []),
    ];
    return {
      tools: tools
        .filter((tool) => !blockedToolNames.has(tool.name))
        .map(toolWithTriageCaptureContext)
        .map(publishToolDefinition),
    };
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name } = request.params;
    const rawArgs = (request.params.arguments ?? {}) as Record<string, unknown>;
    const captureContext = parseTriageAgentCaptureContext(rawArgs.triageCapture);
    const args = stripTriageAgentCaptureContext(rawArgs);

    return runWithTriageRunContext(captureContext, () => runWithExecutionContext(name, () => withDispatcherReadScope({
      workflow: JSON.stringify(["tool", captureContext?.triggerId ?? "manual", name]), automatic: Boolean(captureContext),
      // Evidence is a frozen snapshot. Resume its exact successful receipts;
      // apply/verification continue to use fresh authoritative read scopes.
      reuseDelivered: Boolean(captureContext) && name === "superops_tickets_triage_evidence_recover",
    }, async () => {
      const started = Date.now();
      const timing = beginTriageTiming(name, rawArgs, getExecutionState()?.invocationId);
      let timingOutcome: "success" | "error" = "error";
      let metadata = toolAuditMetadata(name, args);

      const captureResult = async (output: ToolResult): Promise<void> => {
        if (!name.startsWith("superops_") || !captureContext || !options.triageAgentCapture) return;
        try {
          await options.triageAgentCapture({
            captureId: crypto.randomUUID(),
            ...captureContext,
            toolName: name,
            startedAt: new Date(started).toISOString(),
            completedAt: new Date().toISOString(),
            input: rawArgs,
            output: output as unknown as Record<string, unknown>,
          });
        } catch (error) {
          console.warn(JSON.stringify({
            event: "triage_agent_mcp_capture_failed",
            triggerSequence: captureContext.triggerId.match(/^triage-(\d+)-/)?.[1] ?? null,
            attempt: captureContext.attempt,
            toolName: name,
            errorClass: error instanceof Error ? error.name : "unknown",
          }));
        }
      };

      try {
        if (rawArgs.triageCapture !== undefined && !captureContext) throw new Error("Invalid automatic triage correlation; no tool executed.");
        await assertTriageRunStart({readRecoveryToolName:name,...(name === "superops_tickets_prepare_triage_plan"
          ? {preparationInvocationId: getExecutionState()?.invocationId} : {})});
        if (name === "superops_tickets_apply_triage_plan") {
          await assertTriageRunWriteLease({operationId: typeof args.batchId === "string" ? args.batchId : undefined});
        }
        let result = boundedToolResult(
          sanitizeToolResult(
              blockedToolNames.has(name)
              ? errorResult(`${name} is disabled by this MCP server configuration.`)
              : await executeToolCall(name, args, options.rateLimitProbe)
          )
        );
        if (["read", "custom_query"].includes(classifyTool(name).category)) {
          // Reporting retains partial records instead of throwing. Its failed
          // first page must still expose the server-owned durable receipt.
          const readFailure = safeSuperOpsErrorMetadata(dispatcherReadFailure(), true);
          if (readFailure) {
            let unusableQuery = false;
            if (name === "superops_tickets_query") {
              try {
                const query = JSON.parse(result.content.find(item => item.type === "text")?.text ?? "{}");
                unusableQuery = query.pagination?.complete === false && Array.isArray(query.records) && query.records.length === 0;
              } catch { /* Keep the existing error classification for non-JSON results. */ }
            }
            result = {...result, ...(unusableQuery ? {isError: true} : {}), structuredContent: readFailure};
          }
        }
        if (name === "superops_tickets_query") {
          try {
            const block = result.content.find(item => item.type === "text");
            const narrowed = await recordTriageRunQuery(args, JSON.parse(block?.text ?? "{}"), result.structuredContent, dispatcherReadFailure());
            if (block && narrowed) block.text = JSON.stringify(narrowed);
          }
          catch { /* An unavailable observation must not discard usable read evidence. */ }
        }
        if (name === "superops_tickets_prepare_triage_plan") {
          try { await recordTriageRunPreparation(args, JSON.parse(result.content.find(item => item.type === "text")?.text ?? "{}")); }
          catch { /* Lost reporting evidence stays conservative; preparation grants no approval. */ }
        }
        if (result.isError) await recordTriageRunReadFailure(name, dispatcherReadFailure());
        metadata = enrichAuditMetadataFromResult(name, result, metadata);
        const errorSummary = result.structuredContent?.readRecoveryDurable === true
          ? `Dispatcher read recovery: ${result.structuredContent.reasonCode}` : errorSummaryFromResult(result);
        finishExecution(result.isError ? "toolError" : "completed");
        auditToolCall({
          toolName: name,
          success: !result.isError,
          durationMs: Date.now() - started,
          errorSummary,
          metadata,
        });
        logExecutionDiagnostics(!result.isError, errorSummary);
        const finalResult = boundedToolResult(appendTriageExecutionTelemetry(name, attachSafeErrorContract(result)));
        timingOutcome = result.isError ? "error" : "success";
        timing("execution_finished", timingOutcome);
        await captureResult(finalResult);
        return finalResult as never;
      } catch (error) {
        timingOutcome = "error";
        await recordTriageRunReadFailure(name, dispatcherReadFailure() ?? error);
        const safeMetadata = safeSuperOpsErrorMetadata(error, ["read", "custom_query"].includes(classifyTool(name).category));
        const result = errorResult(safeMetadata
          ? safeMetadata.rateLimited ? "SuperOps request was rate limited; use the bounded retry metadata." : "SuperOps request failed; inspect safe diagnostics."
          : sanitizeError(error), safeMetadata);
        const errorSummary = errorSummaryFromResult(result);
        finishExecution("unhandledError");
        auditToolCall({
          toolName: name,
          success: false,
          durationMs: Date.now() - started,
          errorSummary,
          metadata,
        });
        logExecutionDiagnostics(false, errorSummary);
        const finalResult = boundedToolResult(appendTriageExecutionTelemetry(name, attachSafeErrorContract(result)));
        timing("execution_finished", "error");
        await captureResult(finalResult);
        return finalResult as never;
      } finally {
        // After the awaited private capture, immediately before the handler returns.
        // This is not proof that the remote Agent has received the response.
        timing("response_ready", timingOutcome);
      }
    })));
  });

  return server;
}
