import { afterEach, describe, expect, it, vi } from "vitest";
import { queueMarker, queueRows, readTriageQueue } from "./triage-queue-reader.js";
import worker, { TriageQueueReader, type Env } from "./worker.js";

const env: Env = {
  AUTH_MODE: "env", SUPEROPS_SUBDOMAIN: "synthetic", MCP_ENABLED: "true",
  DISPATCHER_TOKEN: "test-dispatcher", SUPEROPS_REGION: "us",
};
const call = (path = "/queue") => new Request("https://triage.internal" + path);
const info = { page: 1, pageSize: 100, totalCount: 1, hasMore: false };
const row = { ticketId: "9876543210123456789", displayId: "12345", source: "EMAIL", status: "New Calls",
  createdTime: "2026-01-01T07:05:02.321", updatedTime: "2026-01-01T07:05:02.322Z" };
const result = { tickets: [row], listInfo: info };
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("private queue reader", () => {
  it("checks the precise server-side status and projects minimal email metadata", async () => {
    const submit = vi.fn(async () => Response.json({data: {getTicketList: {
      tickets: [{...row, subject: "excluded"}, {...row, source: "INTEGRATION", ticketId: "18", displayId: 18}],
      listInfo: {...info, totalCount: 2},
    }}}));
    vi.stubGlobal("fetch", submit);
    const response = await new TriageQueueReader({}, env).fetch(call());
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({status: "complete", rows: [{
      id: row.ticketId, number: row.displayId, created: Date.parse(row.createdTime + "Z"), updated: Date.parse(row.updatedTime),
    }]});
    expect(submit).toHaveBeenCalledTimes(1);
    const [url, init] = submit.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://superops-api-dispatcher.taskgroup.co.uk/graphql");
    const {query, variables} = JSON.parse(String(init.body));
    expect(query).toMatch(/^query getTicketList/);
    expect(query).not.toMatch(/subject|description|content|requester|mutation|attachments/);
    expect(variables.input).toEqual({page: 1, pageSize: 100, sort: [{attribute: "createdTime", order: "DESC"}],
      condition: {attribute: "status", operator: "is", value: "New Calls"}});
  });

  it("has no public route, rejects arbitrary targets and respects MCP disablement", async () => {
    const submit = vi.fn();
    vi.stubGlobal("fetch", submit);
    for (const path of ["/queue", "/marker/12"]) {
      expect((await worker.fetch(call(path), env)).ok).toBe(false);
    }
    for (const path of ["/", "/queue?custom=1", "/marker/0", "/marker/12/3", "/marker/foo", "/graphql"]) {
      expect((await readTriageQueue(call(path), env)).status).toBe(404);
    }
    expect((await readTriageQueue(new Request(call(), {method: "POST"}), env)).ok).toBe(false);
    for (const config of [{MCP_ENABLED: "false"}, {AUTH_MODE: "gateway"}, {DISPATCHER_TOKEN: ""}]) {
      expect((await readTriageQueue(call(), {...env, ...config})).status).toBe(503);
    }
    expect(submit).not.toHaveBeenCalled();
  });

  it("rejects any gap, duplicate or ambiguous identity before concluding empty", () => {
    expect(queueRows({tickets: [], listInfo: {...info, totalCount: 0}})).toEqual([]);
    expect(queueRows({...result, tickets: [{...row, source: "POLICY"}]})).toEqual([]);
    for (const invalid of [null, {}, {tickets: []}, {...result, tickets: []},
      ...[{page: 2}, {pageSize: 50}, {hasMore: true}, {hasMore: undefined}, {totalCount: 2}]
        .map(bad => ({...result, listInfo: {...info, ...bad}})),
      ...[{status: "Resolved"}, {createdTime: null}, {createdTime: "2026-02-30T01:15:12"},
        {ticketId: 9900000000000000000}, {source: "email"}, {source: null}, {displayId: ""}]
        .map(bad => ({...result, tickets: [{...row,...bad}]})),
      {tickets: [row, row],listInfo: {...info,totalCount: 2}},
      {tickets: Array(101).fill(row), listInfo: {...info,totalCount: 101}},
    ]) expect(queueRows(invalid)).toBeUndefined();
  });

  it("keeps the inventory available when SuperOps omits zero seconds on an exact minute", () => {
    const exactMinute = {...row, createdTime:"2026-01-01T07:25", updatedTime:"2026-01-01T07:25",
      technician:null, firstResponseTime:null};
    const project = (ticket: unknown) => queueRows({tickets:[exactMinute, ticket], listInfo:{...info, totalCount:2}}, true);
    const second = {...exactMinute, ticketId:"123", displayId:123, createdTime:"2026-01-01T07:24Z",
      updatedTime:"2026-01-01T07:24:00.001Z"};
    const rows = project(second);
    const at = Date.parse("2026-01-01T07:25:00.000Z");
    expect(rows).toHaveLength(2);
    expect(rows?.[0]).toMatchObject({created:at, updated:at, untouched:true});
    expect(rows?.[1]).toMatchObject({created:at-60000, updated:at-59999});
    expect(rows?.[1]).not.toHaveProperty("untouched");
    for (const bad of ["2026-02-30T07:25","2026-01-01T07","2026-01-01T24:00","2026-01-01T07:60",
      "2026-01-01T07:25.0","2026-01-01T07:25+01:00","2026-01-01T07:25:"]) {
      expect(project({...second, createdTime:bad})).toBeUndefined();
    }
  });

  it("only flags unchanged, unassigned and unanswered mail when both run guards are enforced", async () => {
    const fresh = {...row, updatedTime: row.createdTime, technician: null, firstResponseTime: null};
    const project = (ticket: unknown, enabled = true) => queueRows({...result, tickets: [ticket]}, enabled)?.[0];
    expect(project(fresh)).toMatchObject({untouched: true});
    expect(project(fresh, false)).not.toHaveProperty("untouched");
    for (const change of [{technician: {}}, {technician: undefined}, {firstResponseTime: undefined},
      {firstResponseTime: row.updatedTime}, {updatedTime: row.updatedTime}, {updatedTime: null}]) {
      expect(project({...fresh, ...change})).not.toHaveProperty("untouched");
    }
    const submit = vi.fn(async () => Response.json({data:{getTicketList:{...result, tickets:[fresh]}}}));
    vi.stubGlobal("fetch", submit);
    const guarded = {...env, TRIAGE_RUN_WRITE_GUARD_ENABLED:"true", TRIAGE_RUN_START_GUARD_ENABLED:"true",
      TRIAGE_RUN_COORDINATOR:{idFromName:(name: string) => name, get:()=>({fetch: async () => {throw Error("unused");}})}};
    for (const [config, allowed] of [[guarded,true],[{...guarded,TRIAGE_RUN_START_GUARD_ENABLED:"false"},false],
      [{...guarded, TRIAGE_RUN_WRITE_GUARD_ENABLED:"false"},false]] as const) {
      const reply = await (await readTriageQueue(call(), config)).json() as {rows: {untouched?: boolean}[]};
      expect(reply.rows[0].untouched === true).toBe(allowed);
      expect(JSON.stringify(reply)).not.toMatch(/technician|firstResponseTime/);
    }
  });

  it("distinguishes an empty notes list from staff activity without exposing any note", async () => {
    for (const notes of [[], [{privacyType:"PRIVATE",content:"Internal"}], [{privacyType:"PUBLIC",content:"Public"}]]) {
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({data:{getTicketNoteList:notes}})));
      const reply = await (await readTriageQueue(call("/marker/1234"), env)).json();
      expect(reply).toEqual({status:"complete",marker:"absent",...(notes.length === 0 ? {noNotes:true} : {})});
    }
  });

  it("checks only private markers and never forwards note contents", async () => {
    expect(queueMarker(null)).toBe("unknown");
    expect(queueMarker([])).toBe("absent");
    expect(queueMarker([{privacyType: "PUBLIC", content: "TRIAGE SUMMARY"}])).toBe("absent");
    expect(queueMarker([{privacyType: "PRIVATE", content: "Re TRIAGE SUMMARY"}])).toBe("absent");
    expect(queueMarker([{privacyType: "PRIVATE"}])).toBe("unknown");
    expect(queueMarker({notes: [],listInfo:{hasMore:true}})).toBe("unknown");
    const notes = [{privacyType: "PRIVATE", content: "<strong>TRIAGE SUMMARY</strong><br><br>Example only"}];
    const submit = vi.fn(async () => Response.json({data:{getTicketNoteList: notes}}));
    vi.stubGlobal("fetch", submit);
    expect(await (await readTriageQueue(call("/marker/1234"), env)).json()).toEqual({status:"complete", marker:"present"});
    const [, init] = submit.mock.calls[0] as unknown as [string, RequestInit];
    const {variables, query} = JSON.parse(String(init.body));
    expect(variables).toEqual({input: {ticketId: "1234"}});
    expect(query).not.toMatch(/mutation|author|attachment/);
  });

  it.each([["/queue",true],["/marker/1234",true],["/queue",false]] as const)(
    "retrieves a delayed receipt once within the queue deadline (%s, ready %s)", async (path, ready) => {
      vi.useFakeTimers();
      const start = Date.now(), requestId = crypto.randomUUID(), calls:string[] = [];
      vi.stubGlobal("fetch", vi.fn(async (url:string, init?:RequestInit) => {
        calls.push(init?.method ?? "");
        if (init?.method === "POST") return Response.json({requestId, source:"superops-mcp", status:"queued"},
          {status:202,headers:{"X-Dispatcher-Request-Id":requestId,"X-Dispatcher-Status":"queued"}});
        expect(url.endsWith("/v1/requests/"+requestId)).toBe(true);
        if (!ready || Date.now()-start<5300) return Response.json({requestId, source:"superops-mcp", status:"queued"});
        return Response.json({requestId, source:"superops-mcp", status:"succeeded", httpStatus:200,
          response:{data:path==="/queue"?{getTicketList:result}:{getTicketNoteList:[]}}});
      }));
      const pending = readTriageQueue(call(path),env);
      await vi.advanceTimersByTimeAsync(7100);
      const r = await pending;
      expect(r.status).toBe(ready?200:503);
      expect(await r.json()).toMatchObject({status:ready?"complete":"unavailable"});
      expect(calls).toEqual(["POST",...Array(6).fill("GET")]);
    });

  it("passes a bounded throttle delay without resubmitting the read", async () => {
    for (const response of [new Response("", {status: 429, headers: {"Retry-After": "75"}}),
      Response.json({errors: [{message: "rate limit exceeded", extensions: {code: "RATE_LIMIT_EXCEEDED", retryAfter: 75}}]})]) {
      const submit = vi.fn(async () => response);
      vi.stubGlobal("fetch", submit);
      const result = await readTriageQueue(call(), env);
      expect(result.status).toBe(429);
      expect(result.headers.get("Retry-After")).toBe("75");
      expect(submit).toHaveBeenCalledTimes(1);
    }
  });

  it("does not treat upstream errors as a complete list or expose their contents", async () => {
    for (const response of [Response.json({data: {getTicketList: {} }}),
      Response.json({errors: [{message: "example error"}]}), new Response("example", {status: 503})]) {
      const submit = vi.fn(async () => response);
      vi.stubGlobal("fetch", submit);
      expect(await (await readTriageQueue(call(), env)).json()).toEqual({status:"unavailable"});
      expect(submit).toHaveBeenCalledTimes(1);
    }
  });
});
