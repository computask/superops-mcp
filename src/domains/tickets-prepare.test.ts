import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "../mcp-server.js";
import { runWithTriageLeaseEnvironment } from "../triage-run-lease.js";
vi.mock("../client.js", async importOriginal => ({
  ...await importOriginal<typeof import("../client.js")>(), getClient: vi.fn(),
  getCredentials: vi.fn(() => ({ apiToken: "synthetic", subdomain: "prepare-tests", region: "us" })),
}));
import { getClient, SuperOpsError } from "../client.js";
import { getTicketsTools, resetTicketFieldOptionsCacheForTests } from "./tickets.js";
import { currentOwnerHash, getOperationStore, runWithOperationStore, stableHash } from "../operation-store.js";
import { runWithExecutionContext, runWithExecutionConfig, recordTypedSubrequestStart } from "../execution.js";
import { publishToolDefinition } from "../tool-catalogue.js";

const query = vi.fn(); const mutate = vi.fn();
const original = { ticketId: "synthetic-ticket-90101", displayId: "90101", subject: "Synthetic access request",
  status: "New Calls", updatedTime: "2026-10-04T09:00:00Z", client: { accountId: "synthetic-client", name: "Synthetic Client" } };
const note = "<strong>TRIAGE SUMMARY</strong><br><br><strong>Ticket goal:</strong> Restore access.<br><br><strong>What needs to be known:</strong> Verified synthetic request.<br><br><strong>Next step:</strong> Engineer investigation.<br><br><strong>When:</strong> Next available slot.";
function proposal() { return { batchId: "synthetic-preparation-90101", policyMode: "scheduled-new-calls-v1",
  expectedCandidateTicketNumbers: ["90101"], actions: [{ ticketNumber: "90101", expectedTicketId: original.ticketId,
    expectedSubject: original.subject, expectedStatus: original.status, expectedUpdatedTime: original.updatedTime,
    expectedClient: original.client.name, expectedClientHash: "2993553194649526272", contentVerified: true,
    action: "leave", policyDisposition: "customer_request", policyReason: "customer_or_requester_work",
    contentEvidenceState: "meaningful", note, isPublicNote: false,
    target: { impact: "Low", urgency: "Low", category: "1. Support request", subcategory: "Network" } }] }; }
function fields() { return ["impact", "urgency", "subcategory"].map(columnName => ({ id: columnName, columnName,
  options: [{ id: columnName, value: columnName === "subcategory" ? "Network" : "Low",
    ...(columnName === "subcategory" ? { parentOption: { id: "support", value: "1. Support request" } } : {}) }],
  ...(columnName === "subcategory" ? { parentField: { id: "category", columnName: "category" } } : {}) })); }
async function prepare(input = proposal()) {
  const response = await getTicketsTools().handleCall("superops_tickets_prepare_triage_plan", input);
  return { response, data: JSON.parse(response.content[0].text) };
}
function pausedHistoryFromInstructions() {
  const text = readFileSync(new URL("../../agent/superops-triage-instructions.md", import.meta.url), "utf8");
  const example = text.match(/While history is paused use exactly: ([^.]+)\./)![1];
  return Object.fromEntries(example.split(", ").map(pair => pair.split(" ")));
}
describe("read-only complete triage preparation", () => {
  beforeEach(() => { vi.clearAllMocks(); resetTicketFieldOptionsCacheForTests();
    vi.mocked(getClient).mockReturnValue({ query, mutate } as never);
    query.mockImplementation(async (document: string) => {
      if (document.includes("getFields")) return { getFields: fields() };
      if (document.includes("getClientList")) return { getClientList: { clients: [{ accountId: "2993553194649526272", name: "TaskGroup" }], listInfo: { hasMore: false } } };
      return { getTicket: structuredClone(original) };
    });
  });
  it("derives the canonical hash without a mutation or durable operation", async () => {
    const { data } = await prepare();
    expect(data.complete).toBe(true);
    expect(data.preparedPlan.actions[0].expectedClientHash).toBe(stableHash(original.client.name));
    expect(data.preparedPlan.preparationFingerprint).toMatch(/^[a-f0-9]{64}$/);
    expect(data.preparedPlan).toMatchObject({ dryRun: false, stopOnFirstFailure: false,
      allowResolveFullFallbackToUpdate: false, allowWriteIfUpdatedTimeChanged: false,
      allowWriteWithoutVerifiedContent: false });
    expect(mutate).not.toHaveBeenCalled();
    expect(await getOperationStore().get(proposal().batchId, currentOwnerHash())).toBeUndefined();
    const definition = getTicketsTools().tools.find(tool => tool.name === "superops_tickets_prepare_triage_plan")!;
    const schema = definition.inputSchema.properties.actions as { items: { properties: { target: { properties: Record<string, unknown> } } } };
    expect(schema.items.properties.target.properties).not.toHaveProperty("techGroupName");
    expect(schema.items.properties).toMatchObject({
      expectedClient: {description: expect.stringContaining("Required for every assigned client")},
      expectedClientHash: {description: expect.stringContaining("Never put a client ID here")},
    });
    expect(publishToolDefinition(definition).annotations?.readOnlyHint).toBe(true);
  });
  it.each([
    ["expected_client_missing", original.client, undefined],
    ["expected_client_mismatch", original.client, "Synthetic client"],
    ["expected_client_mismatch", original.client, "SyntheticClient"],
    ["expected_client_mismatch", original.client, original.client.accountId],
    ["assigned_client_incomplete", {name: original.client.name}, original.client.name],
    ["assigned_client_incomplete", {accountId: original.client.accountId}, original.client.name],
    ["client_data_unavailable", undefined, original.client.name],
  ] as const)("reports %s without filling or replacing the frozen client", async (issue,client,expectedClient) => {
    const input = proposal();
    if (expectedClient === undefined) delete (input.actions[0] as Partial<typeof input.actions[0]>).expectedClient;
    else input.actions[0].expectedClient = expectedClient;
    query.mockResolvedValue({getTicket: {...original, client}});
    const {data} = await prepare(input);
    expect(data).toMatchObject({ok:false, complete:false, operationCreated:false, preparationOutcome:"unavailable",
      results:[{ticketNumber:"90101", finalOutcome:"Blocked", writeAttempted:false, failureStage:"preparationValidation", preparationIssue:issue}]});
    expect(data.preparedPlan).toBeUndefined();
    expect(query).toHaveBeenCalledTimes(1);
    expect(mutate).not.toHaveBeenCalled();
  });
  it("requires the exact observed name even for an existing TaskGroup assignment", async () => {
    const input=proposal();
    const client={accountId:"2993553194649526272",name:"TaskGroup"};
    const normal=query.getMockImplementation()!;
    query.mockImplementation(async (doc: string,...args: unknown[]) => doc.includes("getFields")
      ? normal(doc,...args) : {getTicket:{...original,client}});
    input.actions[0].expectedClient="Task Group";
    expect((await prepare(input)).data.results[0].preparationIssue).toBe("expected_client_mismatch");
    input.actions[0].expectedClient=client.name;
    const {data}=await prepare(input);
    expect(data.complete).toBe(true);
    expect(data.preparedPlan.actions[0].target).not.toHaveProperty("clientName");
    expect(data.preparedPlan.actions[0].target).not.toHaveProperty("clientId");
    expect(mutate).not.toHaveBeenCalled();
  });
  it("derives an omitted display number from the exact immutable identity without another read or a write", async () => {
    const input=proposal();
    delete (input.actions[0] as Partial<typeof input.actions[0]>).ticketNumber;
    const {data}=await prepare(input);
    expect(data.complete).toBe(true);expect(data.preparationOutcome).toBe("ready");
    expect(data.preparedPlan.actions[0]).toMatchObject({ticketNumber:"90101",expectedTicketId:original.ticketId});
    expect(data.corrections).toContainEqual({ticketNumber:"90101",fields:["ticketNumber"]});
    expect(query.mock.calls.filter(([document])=>document.includes("getTicket(")).length).toBe(1);
    expect(data.operationCreated).toBe(false);expect(mutate).not.toHaveBeenCalled();
    expect(await getOperationStore().get(input.batchId,currentOwnerHash())).toBeUndefined();
    const schema=getTicketsTools().tools.find(tool=>tool.name==="superops_tickets_prepare_triage_plan")!.inputSchema.properties.actions as {items:{required:string[]}};
    expect(schema.items.required).toEqual(["expectedTicketId","action"]);
    const applySchema=getTicketsTools().tools.find(tool=>tool.name==="superops_tickets_apply_triage_plan")!.inputSchema.properties.actions as {items:{required:string[]}};
    expect(applySchema.items.required).toContain("ticketNumber");
  });
  it.each([null,""," "])("rejects a supplied invalid display number instead of correcting it",async ticketNumber=>{
    const input=proposal();Object.assign(input.actions[0],{ticketNumber});
    const {data}=await prepare(input);expect(data.preparationOutcome).toBe("validation_failed");
    expect(data.preparedPlan).toBeUndefined();expect(query).not.toHaveBeenCalled();expect(mutate).not.toHaveBeenCalled();
  });
  it("rejects missing immutable identity before reads even when the display number is omitted",async()=>{
    const input=proposal();delete (input.actions[0] as Partial<typeof input.actions[0]>).ticketNumber;
    delete (input.actions[0] as Partial<typeof input.actions[0]>).expectedTicketId;
    const {data}=await prepare(input);expect(data.complete).toBe(false);expect(data.preparationOutcome).toBe("validation_failed");
    expect(query).not.toHaveBeenCalled();expect(mutate).not.toHaveBeenCalled();
  });
  it.each([{ticketId:"different"},{displayId:"90102"},{displayId:undefined}])("rejects canonical identity or fixed-scope disagreement",async change=>{
    const input=proposal();delete (input.actions[0] as Partial<typeof input.actions[0]>).ticketNumber;
    query.mockResolvedValue({getTicket:{...original,...change}});
    const {data}=await prepare(input);expect(data.complete).toBe(false);expect(data.preparationOutcome).toBe("validation_failed");
    expect(data.preparedPlan).toBeUndefined();expect(mutate).not.toHaveBeenCalled();
  });
  it("maps reversed decisions by immutable ID, never by candidate array position",async()=>{
    const input=proposal();input.expectedCandidateTicketNumbers.push("90102");
    input.actions.unshift({...structuredClone(input.actions[0]),ticketNumber:"90102",expectedTicketId:"synthetic-ticket-90102"});
    for(const action of input.actions) delete (action as Partial<typeof action>).ticketNumber;
    query.mockImplementation(async(document:string,variables:{input?:{ticketId?:string}})=>document.includes("getFields")?{getFields:fields()}:
      {getTicket:{...original,ticketId:variables.input?.ticketId,displayId:variables.input?.ticketId==="synthetic-ticket-90102"?"90102":"90101"}});
    const {data}=await prepare(input);expect(data.complete).toBe(true);
    expect(data.preparedPlan.actions.map((action:{ticketNumber:string})=>action.ticketNumber)).toEqual(["90102","90101"]);
    expect(query.mock.calls.filter(([document])=>document.includes("getTicket(")).length).toBe(2);expect(mutate).not.toHaveBeenCalled();
  });
  it("rejects duplicate immutable IDs before reads",async()=>{
    const input=proposal();input.expectedCandidateTicketNumbers.push("90102");
    input.actions.push({...structuredClone(input.actions[0]),ticketNumber:"90102"});
    const {data}=await prepare(input);expect(data.complete).toBe(false);expect(query).not.toHaveBeenCalled();expect(mutate).not.toHaveBeenCalled();
  });
  it("does not replace frozen expectations when a staff edit occurs during number derivation",async()=>{
    const input=proposal();delete (input.actions[0] as Partial<typeof input.actions[0]>).ticketNumber;
    query.mockResolvedValue({getTicket:{...original,updatedTime:"2026-10-04T09:01:00Z"}});
    const {data}=await prepare(input);expect(data.complete).toBe(false);expect(data.preparedPlan).toBeUndefined();expect(mutate).not.toHaveBeenCalled();
  });
  it("keeps an unavailable canonical read distinct from a validation failure",async()=>{
    const input=proposal();delete (input.actions[0] as Partial<typeof input.actions[0]>).ticketNumber;
    query.mockRejectedValue(new SuperOpsError("synthetic provider error","rate_limit_exceeded",120));
    const {data}=await prepare(input);expect(data.preparationOutcome).toBe("unavailable");expect(data.preparedPlan).toBeUndefined();
    expect(mutate).not.toHaveBeenCalled();
  });
  it("fills both fixed fallback fields for an explicit null client", async () => {
    query.mockImplementation(async (document: string) => document.includes("getFields") ? { getFields: fields() } :
      document.includes("getClientList") ? { getClientList: { clients: [{ name: "TaskGroup", accountId: "2993553194649526272" }], listInfo: { hasMore: false } } } : { getTicket: { ...original, client: null } });
    const { data } = await prepare();
    expect(data.complete).toBe(true);
    expect(data.preparedPlan.actions[0].target).toMatchObject({ clientName: "TaskGroup", clientId: "2993553194649526272" });
    expect(mutate).not.toHaveBeenCalled();
  });

  it("accepts non-empty HTML section bodies after a label line break", async () => {
    const input = { ...proposal(), policyMode: "email-new-calls-v2" };
    Object.assign(input.actions[0], { historyAssessment: pausedHistoryFromInstructions(),
      note: note.replace(/<\/strong>(?!<br><br>)/g, "</strong><br>") });
    const { data } = await prepare(input);
    expect(data.complete).toBe(true); expect(data.operationCreated).toBe(false);
    expect(data.preparedPlan.actions[0].note).toBe(input.actions[0].note);
    expect(mutate).not.toHaveBeenCalled();
  });

  it("rejects an empty HTML section without borrowing the next label or its body", async () => {
    const input = { ...proposal(), policyMode: "email-new-calls-v2" };
    Object.assign(input.actions[0], { historyAssessment: pausedHistoryFromInstructions(),
      note: note.replace("</strong> Restore access.", "</strong><br>") });
    const { data } = await prepare(input);
    expect(data.complete).toBe(false); expect(data.error).toContain("non-empty Ticket goal:");
    expect(data.preparedPlan).toBeUndefined(); expect(query).not.toHaveBeenCalled(); expect(mutate).not.toHaveBeenCalled();
  });
  for (const [label, change] of [
    ["unknown client", { client: undefined }], ["changed timestamp", { updatedTime: "2026-10-04T09:01:00Z" }],
    ["changed immutable identity", { ticketId: "different" }], ["changed client", { client: { accountId: "other", name: "Other" } }],
  ] as const) it(`rejects ${label} without returning a prepared plan`, async () => {
    query.mockResolvedValue({ getTicket: { ...original, ...change } });
    const { data } = await prepare(); expect(data.complete).toBe(false); expect(data.preparedPlan).toBeUndefined(); expect(mutate).not.toHaveBeenCalled();
  });
  it("rejects the wrong category parent before any operation exists", async () => {
    const input = proposal(); input.actions[0].target.category = "5. Non-technical query";
    const { data } = await prepare(input);
    expect(data.complete).toBe(false); expect(data.results[0].failureReason).toContain("belongs under category");
    expect(data.preparedPlan).toBeUndefined(); expect(mutate).not.toHaveBeenCalled();
  });
  it("accounts for a bad candidate separately and requires a new complete preparation for the eligible subset", async () => {
    const input = proposal();
    input.expectedCandidateTicketNumbers.push("90102");
    input.actions.push({...structuredClone(input.actions[0]), ticketNumber: "90102", expectedTicketId: "synthetic-ticket-90102"});
    query.mockImplementation(async (document: string, variables: {ticketId?: string}) => document.includes("getFields") ? {getFields: fields()} :
      {getTicket: variables?.ticketId === "synthetic-ticket-90102" ? {...original, ticketId: "synthetic-ticket-90102", displayId: "90102", client: undefined} : structuredClone(original)});
    const {data} = await prepare(input);
    expect(data.complete).toBe(false); expect(data.operationCreated).toBe(false); expect(data.preparedPlan).toBeUndefined();
    expect(data.eligibleCandidateTicketNumbers).toEqual(["90101"]);
    expect(data.deferredCandidateTicketNumbers).toEqual(["90102"]);
    const preparedSubset = await prepare(proposal());
    expect(preparedSubset.data.complete).toBe(true); expect(preparedSubset.data.preparedPlan.expectedCandidateTicketNumbers).toEqual(["90101"]);
    expect(mutate).not.toHaveBeenCalled();
  });
  it("freezes the same filtered query in MCP and the coordinator and proves a mixed dry run privately", async () => {
    const source = readFileSync("workers/support-triage-trigger/src/index.js","utf8").replace(/\nexport \{[\s\S]*$/, "");
    const trigger = runInNewContext(source + ";({TriageCoordinator,createInitialState,subsetOperationId})",
      {crypto, Request, Response, URL, Date, TextEncoder, TextDecoder, console, structuredClone, AbortSignal});
    const vars = JSON.parse(readFileSync("workers/support-triage-trigger/wrangler.jsonc","utf8")).vars;
    const now = Date.now(), triggerId = "triage-7-00000000-0000-4000-8000-000000000007";
    const previous = "triage-6-00000000-0000-4000-8000-000000000006";
    const window = {createdFrom:"2026-10-04T08:59:00.000Z",createdTo:"2026-10-04T09:02:00.000Z"};
    const scope = {...window,mode:"new-email-tickets",source:"EMAIL"};
    const base = {attempt:1,scope,issuedAt:now-10000,expiresAt:now+200000,revokedAt:null,authorizedItems:[],
      assessmentTrackingProtocol:"triage-prewrite-reassessment-v1",assessmentOnly:true};
    const storage = {value:{...trigger.createInitialState(),pending:true,executionPhase:"awaiting_result",
      pendingTriggerId:triggerId,pendingTriggerScope:scope,dispatchAttempt:1,
      runWriteLeases:[{...base,triggerId:previous,operationReference:{operationId:trigger.subsetOperationId(previous,["90100"]),
        ownerHash:"1234abcd",ticketNumbers:["90100"]}},{...base,triggerId}]},
      async get(){return structuredClone(this.value);}, async put(_key:string, value:unknown){this.value=structuredClone(value);},
      sql:{exec:()=>({toArray:()=>[],one:()=>({event_id:0})})}};
    const coordinator = new trigger.TriageCoordinator({storage},vars);
    const observed:string[]=[];
    const env = {TRIAGE_RUN_START_GUARD_ENABLED:"true",TRIAGE_RUN_WRITE_GUARD_ENABLED:"true",TRIAGE_RUN_COORDINATOR:{
      idFromName:(name:string)=>name,get:()=>({fetch:async(req:Request)=>{
        observed.push(await req.clone().text());
        return coordinator.fetch(req);
      }})}};
    const tickets = ["90102","90101","90100"].map((displayId,i)=>{
      const time = i===2 ? "2026-10-04T09:00Z" : "2026-10-04T09:00:0"+(2-i)+"Z";
      return {...original,ticketId:"500"+displayId,displayId,source:"EMAIL",createdTime:time,updatedTime:time};
    });
    query.mockImplementation(async (document:string,variables:{input?:{ticketId?:string}})=>{
      if (document.includes("getTicketList")) return {getTicketList:{tickets,listInfo:{page:1,pageSize:100,totalCount:3,hasMore:false}}};
      if (document.includes("getFields")) return {getFields:fields()};
      return {getTicket:tickets.find(t=>t.ticketId===variables?.input?.ticketId)};
    });
    const server=createMcpServer(), client=new Client({name:"synthetic-overlap",version:"1"});
    const [a,b]=InMemoryTransport.createLinkedPair(); await server.connect(a); await client.connect(b);
    const rpc=async(name:string,args:Record<string,unknown>)=>{
      const response=await runWithTriageLeaseEnvironment(env,()=>client.callTool({name,arguments:{
        ...args,triageCapture:{triggerId,attempt:1}}})) as {content:Array<{text:string}>};
      return JSON.parse(response.content[0].text);
    };
    try {
      const result=await rpc("superops_tickets_query",{...window,fieldProfile:"minimal",sources:["EMAIL"],status:["New Calls"]});
      expect(result).toMatchObject({pagination:{complete:true,recordsMatched:2,recordsReturned:2},excludedByPriorOperationCount:1});
      expect(result.records.map((r:{displayId:string})=>r.displayId)).toEqual(["90102","90101"]);
      expect(storage.value.runWriteLeases[1].queryTicketNumbers).toEqual(["90102","90101"]);
      const actions=tickets.slice(0,2).reverse().map((t,i)=>({...proposal().actions[0],ticketNumber:t.displayId,
        expectedTicketId:t.ticketId,expectedUpdatedTime:t.updatedTime,historyAssessment:pausedHistoryFromInstructions(),
        expectedClient:i===1?"Synthetic mismatch":t.client.name}));
      const partial=await rpc("superops_tickets_prepare_triage_plan",{batchId:triggerId,policyMode:"email-new-calls-v2",
        expectedCandidateTicketNumbers:["90102","90101"],actions});
      expect(partial).toMatchObject({complete:false,operationCreated:false,eligibleCandidateTicketNumbers:["90101"],
        deferredCandidateTicketNumbers:["90102"]});
      expect(partial.preparedPlan).toBeUndefined();
      expect(partial.results[1].preparationIssue).toBe("expected_client_mismatch");
      expect(storage.value.runWriteLeases[1].preparationObservation).toMatchObject({state:"unavailable",
        partition:{protocol:"triage-query-partition-v1",eligible:[{number:"90101",id:"50090101",
          updated:Date.parse("2026-10-04T09:00:01Z")}],blocked:["90102"]}});
      expect(observed.join(" ")).not.toMatch(/Synthetic|summary|clientName|subject|expectedClient|noteBody/i);
      expect(mutate).not.toHaveBeenCalled();
    } finally {await client.close();await server.close();}
  });
  it("rejects unsafe policy overrides and public notes before reads", async () => {
    const input = proposal(); input.actions[0].isPublicNote = true;
    expect((await prepare(input)).response.isError).toBe(true); expect(query).not.toHaveBeenCalled();
  });
  it("does not silently return a prepared subset when the execution budget stops", async () => {
    query.mockImplementation(async () => { recordTypedSubrequestStart({ type: "verificationRead" }); return { getTicket: original }; });
    const input = proposal(); input.expectedCandidateTicketNumbers.push("90102");
    input.actions.push({ ...input.actions[0], ticketNumber: "90102", expectedTicketId: "synthetic-90102" });
    const { data } = await runWithExecutionConfig({ SUPEROPS_EXECUTION_SUBREQUEST_BUDGET: "2", SUPEROPS_EXECUTION_SUBREQUEST_SAFETY_MARGIN: "1" },
      () => runWithExecutionContext("superops_tickets_prepare_triage_plan", () => prepare(input)));
    expect(data.complete).toBe(false); expect(data.preparedPlan).toBeUndefined(); expect(data.results).toHaveLength(2); expect(mutate).not.toHaveBeenCalled();
  });
  it("rejects accidental prepared-plan changes or version drift before ledger creation", async () => {
    const { data } = await prepare(); query.mockClear();
    for (const plan of [{ ...data.preparedPlan, batchId: "changed" }, { ...data.preparedPlan, policyContractVersion: "old" }]) {
      expect((await getTicketsTools().handleCall("superops_tickets_apply_triage_plan", plan)).isError).toBe(true);
    }
    expect(query).not.toHaveBeenCalled(); expect(mutate).not.toHaveBeenCalled();
  });
  it("accepts equivalent disabled overrides but still blocks an engineer edit after preparation", async () => {
    await runWithOperationStore({}, async () => {
      const { data } = await prepare({ ...proposal(), batchId: "synthetic-prepared-stale" }); query.mockClear();
      query.mockResolvedValue({ getTicket: { ...original, updatedTime: "2026-10-04T09:01:00Z" } });
      const plan = { ...data.preparedPlan };
      delete plan.allowResolveFullFallbackToUpdate; delete plan.allowWriteIfUpdatedTimeChanged;
      delete plan.allowWriteWithoutVerifiedContent;
      const response = await getTicketsTools().handleCall("superops_tickets_apply_triage_plan", plan);
      expect(response.content[0].text).not.toContain("checksum does not match");
      expect(JSON.parse(response.content[0].text).results[0]).toMatchObject({ finalOutcome: "SkippedChangedSinceSnapshot" });
      expect(query).toHaveBeenCalled(); expect(mutate).not.toHaveBeenCalled();
    });
  });
  for (const change of [
    { status: "Awaiting Engineer", updatedTime: "2026-10-04T09:01:00Z" },
    { client: { accountId: "other", name: "Other" }, updatedTime: "2026-10-04T09:01:00Z" },
    { subject: "An engineer changed the subject", updatedTime: "2026-10-04T09:01:00Z" },
  ]) it("accounts for a staff edit as a protected stale skip before any write", async () => {
    await runWithOperationStore({}, async () => {
      const { data } = await prepare({ ...proposal(), batchId: "synthetic-prepared-staff-change" });
      query.mockResolvedValue({ getTicket: { ...original, ...change } });
      const response = await getTicketsTools().handleCall("superops_tickets_apply_triage_plan", data.preparedPlan);
      const result = JSON.parse(response.content[0].text).results[0];
      expect(result).toMatchObject({ finalOutcome: "SkippedChangedSinceSnapshot", writeAttempted: false });
      expect(mutate).not.toHaveBeenCalled();
    });
  });
  it("applies one complete prepared proposal and returns the stored result for duplicate calls", async () => {
    await runWithOperationStore({}, async () => {
      const ticket: Record<string, unknown> = structuredClone(original);
      const notes: Array<Record<string, unknown>> = [];
      query.mockImplementation(async (document: string) => {
        if (document.includes("getFields")) return { getFields: fields() };
        if (document.includes("getTicketNoteList")) return { getTicketNoteList: structuredClone(notes) };
        return { getTicket: structuredClone(ticket) };
      });
      mutate.mockImplementation(async (document: string, variables: { input: Record<string, unknown> }) => {
        if (document.includes("createTicketNote")) {
          notes.push({ noteId: "synthetic-prepared-note", content: variables.input.content, privacyType: "PRIVATE" });
          return { createTicketNote: { noteId: "synthetic-prepared-note", privacyType: "PRIVATE" } };
        }
        Object.assign(ticket, variables.input, { updatedTime: "2026-10-04T09:01:00Z" });
        return { updateTicket: { ticketId: original.ticketId } };
      });
      const { data } = await prepare({ ...proposal(), batchId: "synthetic-prepared-duplicate" });
      const first = await getTicketsTools().handleCall("superops_tickets_apply_triage_plan", data.preparedPlan);
      expect(JSON.parse(first.content[0].text).results[0]).toMatchObject({ finalOutcome: "Left", verified: true });
      expect(JSON.parse(first.content[0].text).operation.state).toBe("Completed");
      const writes = mutate.mock.calls.length;
      expect(writes).toBeGreaterThan(0); expect(notes).toHaveLength(1);
      query.mockClear();
      const duplicate = { ...data.preparedPlan };
      delete duplicate.allowResolveFullFallbackToUpdate; delete duplicate.allowWriteIfUpdatedTimeChanged;
      delete duplicate.allowWriteWithoutVerifiedContent;
      const second = await getTicketsTools().handleCall("superops_tickets_apply_triage_plan", duplicate);
      expect(JSON.parse(second.content[0].text).operation.state).toBe("Completed");
      expect(mutate).toHaveBeenCalledTimes(writes); expect(query).not.toHaveBeenCalled();
      expect(notes).toHaveLength(1);
    });
  });
  it("reports central-client attempts without an outer retry or raw provider reason", async () => {
    query.mockImplementation(async () => {
      for (let attempt = 0; attempt < 3; attempt++) recordTypedSubrequestStart({ type: "metadataValidation", operationName: "getFields", retryCount: attempt });
      throw new SuperOpsError("private provider detail", "rate_limit_exceeded", 120);
    });
    const result = await runWithExecutionContext("superops_tickets_field_options", () =>
      getTicketsTools().handleCall("superops_tickets_field_options", { fields: ["impact"] }));
    expect(JSON.parse(result.content[0].text)).toMatchObject({ attempts: 3, retried: true, rateLimited: true, retryScope: "read" });
    expect(query).toHaveBeenCalledTimes(1); expect(result.content[0].text).not.toContain("private provider detail");
  });
});
