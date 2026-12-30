import { describe, expect, it, vi } from "vitest";
import { getExecutionState } from "./execution.js";
import { SuperOpsContinuationWorkflow } from "./continuation-workflow.js";
import {
  getOperationStore,
  runWithOperationStore,
  stableHash,
  SuperOpsOperationLedger,
} from "./operation-store.js";

function terminalRecord() {
  return {
    responseVersion: 1 as const,
    operationId: "workflow-op",
    toolName: "superops_tickets_apply_triage_plan",
    ownerHash: stableHash("workflow-owner"),
    createdAt: "2026-07-18T00:00:00.000Z",
    updatedAt: "2026-07-18T00:00:01.000Z",
    expiresAt: "2999-01-01T00:00:00.000Z",
    originalRequestHash: stableHash("workflow-op"),
    state: "Completed" as const,
    expectedItems: ["57400"], currentItem: "57400",
    completedItems: ["57400"], failedItems: [], skippedItems: [], unattemptedItems: [], pendingItems: [],
    itemStates: { "57400": {
      itemKey: "57400", stage: "Completed" as const, outcome: "Updated",
      idempotencyKey: "item-57400", writeAttempted: true, writeMayHaveSucceeded: true,
      partialWrite: false, retryCount: 0,
    } },
    summary: { updated: 1 }, compactResults: [{ ticketNumber: "57400", finalOutcome: "Updated" }],
    partialWriteCount: 0, ambiguousWriteCount: 0, rateLimitedItems: [], continuationCount: 1,
  };
}

function activeRecord() {
  return {
    ...terminalRecord(),
    operationId: "workflow-exhausted-op",
    state: "ContinuationRequired" as const,
    completedItems: [],
    failedItems: [],
    pendingItems: ["57400"],
    unattemptedItems: ["57400"],
    compactResults: [],
    itemStates: {
      "57400": {
        ...terminalRecord().itemStates["57400"],
        stage: "Unattempted" as const,
        outcome: "NotAttemptedExecutionStopped",
        writeAttempted: false,
        writeMayHaveSucceeded: false,
        partialWrite: false,
      },
    },
  };
}

function ownerScopedDurableNamespace() {
  const valuesByName = new Map<string, Map<string, unknown>>();
  const ledgers = new Map<string, SuperOpsOperationLedger>();
  const valuesFor = (name: string) => {
    let values = valuesByName.get(name);
    if (!values) {
      values = new Map<string, unknown>();
      valuesByName.set(name, values);
    }
    return values;
  };
  const namespace = {
    idFromName: (name: string) => name,
    get: (id: unknown) => {
      const name = String(id);
      let ledger = ledgers.get(name);
      if (!ledger) {
        const values = valuesFor(name);
        ledger = new SuperOpsOperationLedger({
          storage: {
            get: async <T = unknown>(key: string) => values.get(key) as T | undefined,
            put: async (key: string | Record<string, unknown>, value?: unknown) => {
              if (typeof key === "string") values.set(key, value);
              else for (const [entryKey, entryValue] of Object.entries(key)) values.set(entryKey, entryValue);
            },
            delete: async (key: string) => values.delete(key),
            list: async <T = unknown>(options?: { prefix?: string }) => new Map(
              [...values.entries()].filter(([key]) => !options?.prefix || key.startsWith(options.prefix))
            ) as Map<string, T>,
          },
        });
        ledgers.set(name, ledger);
      }
      return { fetch: (request: Request) => ledger!.fetch(request) };
    },
  };
  return { namespace };
}

function workflowStep(afterDo?: (name: string) => void) {
  return {
    sleepUntil: vi.fn(async (_name: string, _timestamp: Date | number) => undefined),
    do: vi.fn(async (
      name: string,
      configOrCallback: unknown,
      maybeCallback?: () => Promise<unknown>
    ) => {
      const callback = typeof configOrCallback === "function"
        ? configOrCallback as () => Promise<unknown>
        : maybeCallback!;
      const result = await callback();
      afterDo?.(name);
      return result;
    }),
  };
}

async function completeWorkflowOperation(
  operationId: string,
  ownerHash: string,
  env: { SUPEROPS_OPERATION_LEDGER?: unknown } = {}
) {
  await runWithOperationStore(env, async () => {
    const store = getOperationStore();
    await store.update(operationId, ownerHash, (current) => ({
      ...current,
      itemStates: Object.fromEntries(current.expectedItems.map((itemKey) => [
        itemKey,
        {
          ...current.itemStates[itemKey],
          stage: "Completed" as const,
          outcome: "Updated",
          verificationState: "Verified" as const,
          writeAttempted: true,
          writeMayHaveSucceeded: true,
          partialWrite: false,
          lease: undefined,
        },
      ])),
      nextEligibleTime: undefined,
    }));
  });
}
describe("SuperOps continuation Workflow", () => {
  it("durably sleeps then calls the guarded real continuation route with compact identity", async () => {
    const initial = {
      ...activeRecord(),
      operationId: "workflow-op",
      originalRequestHash: stableHash("workflow-op"),
    };
    await runWithOperationStore({}, () => getOperationStore().put(initial));
    const requests: Request[] = [];
    const service = { fetch: vi.fn(async (request: Request) => {
      requests.push(request);
      await completeWorkflowOperation(initial.operationId, initial.ownerHash);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) };
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: service,
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });
    const sleeps: number[] = [];
    const step = {
      sleepUntil: vi.fn(async (_name: string, timestamp: Date | number) => {
        sleeps.push(Number(timestamp));
      }),
      do: vi.fn(async (_name: string, configOrCallback: unknown, maybeCallback?: () => Promise<unknown>) => {
        const callback = typeof configOrCallback === "function"
          ? configOrCallback as () => Promise<unknown>
          : maybeCallback!;
        return callback();
      }),
    };
    const payload = {
      operationId: "workflow-op",
      ownerHash: stableHash("workflow-owner"),
      nextEligibleTime: new Date(Date.now() + 60_000).toISOString(),
      scheduleIdentity: "wf-123",
    };
    await workflow.run({
      payload, timestamp: new Date(), instanceId: "wf-123", workflowName: "test",
    }, step);
    expect(sleeps).toEqual([Date.parse(payload.nextEligibleTime)]);
    expect(requests).toHaveLength(1);
    expect(requests[0].headers.get("X-SuperOps-Internal-Continuation")).toBe("internal-token");
    await expect(requests[0].json()).resolves.toEqual({
      toolName: "superops_tickets_apply_triage_plan",
      operationId: "workflow-op",
      ownerHash: stableHash("workflow-owner"),
    });
    const record = await getOperationStore().get("workflow-op");
    expect(record).toMatchObject({ wakeAttemptCount: 1, wakeDeliveryCount: 1 });
    expect(JSON.stringify(requests)).not.toContain("note");
  });

  it("delivers immediately when the durable wake time is already in the past", async () => {
    const initial = activeRecord();
    await runWithOperationStore({}, () => getOperationStore().put(initial));
    const service = { fetch: vi.fn(async () => {
      await completeWorkflowOperation(initial.operationId, initial.ownerHash);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) };
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: service,
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });
    const step = {
      sleepUntil: vi.fn(async () => {
        throw new Error("You can't sleep until a time in the past, time-traveler");
      }),
      do: vi.fn(async (_name: string, configOrCallback: unknown, maybeCallback?: () => Promise<unknown>) => {
        const callback = typeof configOrCallback === "function"
          ? configOrCallback as () => Promise<unknown>
          : maybeCallback!;
        return callback();
      }),
    };

    await expect(workflow.run({
      payload: {
        operationId: initial.operationId,
        ownerHash: initial.ownerHash,
        nextEligibleTime: "2026-07-18T00:05:00.000Z",
        scheduleIdentity: "wf-past-wake",
      },
      timestamp: new Date(),
      instanceId: "wf-past-wake",
      workflowName: "test",
    }, step)).resolves.toEqual({ operationId: initial.operationId, delivered: true });

    expect(step.sleepUntil).not.toHaveBeenCalled();
    expect(service.fetch).toHaveBeenCalledTimes(1);
  });

  it("leaves time to register an almost-due wait before delivering a single checked wake", async () => {
    const initial = { ...activeRecord(), operationId: "workflow-near-due" };
    await runWithOperationStore({}, () => getOperationStore().put(initial));
    const service = { fetch: vi.fn(async () => {
      await completeWorkflowOperation(initial.operationId, initial.ownerHash);
      return new Response(null, {status: 200});
    }) };
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: service,
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });
    const step = workflowStep();
    const start = Date.now();
    const payload = {operationId: initial.operationId, ownerHash: initial.ownerHash,
      nextEligibleTime: new Date(start + 650).toISOString(), scheduleIdentity: "wf-near-due"};
    await workflow.run({payload, timestamp: new Date(), instanceId: "wf-near-due", workflowName: "test"}, step);
    expect(step.sleepUntil).toHaveBeenCalledTimes(1);
    expect(Number(vi.mocked(step.sleepUntil).mock.calls[0][1])).toBeGreaterThanOrEqual(start + 2000);
    expect(service.fetch).toHaveBeenCalledTimes(1);
  });

  it("retries a Too Early internal wake and records only the successful delivery", async () => {
    const initial = activeRecord();
    await runWithOperationStore({}, () => getOperationStore().put(initial));
    let calls = 0;
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: {
        fetch: vi.fn(async () => {
          calls += 1;
          if (calls === 1) {
            return new Response(JSON.stringify({ ok: false, retryable: true }), { status: 425 });
          }
          await completeWorkflowOperation(initial.operationId, initial.ownerHash);
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }),
      },
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });
    const step = {
      sleepUntil: vi.fn(async () => undefined),
      do: vi.fn(async (
        name: string,
        configOrCallback: unknown,
        maybeCallback?: () => Promise<unknown>
      ) => {
        const callback = typeof configOrCallback === "function"
          ? configOrCallback as () => Promise<unknown>
          : maybeCallback!;
        if (name !== "deliver-checked-continuation") return callback();
        try {
          return await callback();
        } catch {
          return callback();
        }
      }),
    };

    await expect(workflow.run({
      payload: {
        operationId: initial.operationId,
        ownerHash: initial.ownerHash,
        nextEligibleTime: "2026-07-18T00:05:00.000Z",
        scheduleIdentity: "wf-too-early",
      },
      timestamp: new Date(),
      instanceId: "wf-too-early",
      workflowName: "test",
    }, step)).resolves.toEqual({ operationId: initial.operationId, delivered: true });

    expect(calls).toBe(2);
    await expect(getOperationStore().get(initial.operationId)).resolves.toMatchObject({
      wakeAttemptCount: 2,
      wakeDeliveryCount: 1,
      lastWakeAttemptAt: expect.any(String),
      lastWakeSucceededAt: expect.any(String),
    });
  });
  it("creates a fresh accounting context for each Workflow delivery", async () => {
    const firstRecord = { ...activeRecord(), operationId: "workflow-fresh-1", originalRequestHash: stableHash("workflow-fresh-1") };
    const secondRecord = { ...activeRecord(), operationId: "workflow-fresh-2", originalRequestHash: stableHash("workflow-fresh-2") };
    await runWithOperationStore({}, async () => {
      await getOperationStore().put(firstRecord);
      await getOperationStore().put(secondRecord);
    });

    const snapshots: Array<{ invocationId?: string; operationId?: string; subrequests: number }> = [];
    const service = { fetch: vi.fn(async (request: Request) => {
      const state = getExecutionState();
      snapshots.push({
        invocationId: state?.invocationId,
        operationId: state?.operationId,
        subrequests: state?.subrequests ?? 0,
      });
      const body = await request.clone().json() as { operationId: string; ownerHash: string };
      await completeWorkflowOperation(body.operationId, body.ownerHash);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) };
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: service,
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });

    for (const record of [firstRecord, secondRecord]) {
      await workflow.run({
        payload: {
          operationId: record.operationId,
          ownerHash: record.ownerHash,
          nextEligibleTime: "2026-07-18T00:05:00.000Z",
          scheduleIdentity: `wf-${record.operationId}`,
        },
        timestamp: new Date(),
        instanceId: `wf-${record.operationId}`,
        workflowName: "test",
      }, workflowStep());
    }

    expect(service.fetch).toHaveBeenCalledTimes(2);
    expect(snapshots).toEqual([
      expect.objectContaining({ operationId: "workflow-fresh-1", subrequests: 1 }),
      expect.objectContaining({ operationId: "workflow-fresh-2", subrequests: 1 }),
    ]);
    expect(snapshots[0].invocationId).toBeTruthy();
    expect(snapshots[1].invocationId).toBeTruthy();
    expect(snapshots[0].invocationId).not.toBe(snapshots[1].invocationId);
  });

  it("counts Durable Object store and service-binding calls during Workflow delivery", async () => {
    const durable = ownerScopedDurableNamespace();
    await runWithOperationStore({ SUPEROPS_OPERATION_LEDGER: durable.namespace }, () =>
      getOperationStore().put({
        ...activeRecord(),
        operationId: "workflow-op",
        originalRequestHash: stableHash("workflow-op"),
      })
    );

    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_OPERATION_LEDGER: durable.namespace,
      SUPEROPS_CONTINUATION_SERVICE: {
        fetch: vi.fn(async () => {
          await completeWorkflowOperation(
            "workflow-op",
            stableHash("workflow-owner"),
            { SUPEROPS_OPERATION_LEDGER: durable.namespace }
          );
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }),
      },
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });
    const snapshots: Array<{ subrequests: number; durableObjectCalls: number; serviceBindingCalls: number }> = [];

    await workflow.run({
      payload: {
        operationId: "workflow-op",
        ownerHash: stableHash("workflow-owner"),
        nextEligibleTime: "2026-07-18T00:05:00.000Z",
        scheduleIdentity: "wf-123",
      },
      timestamp: new Date(),
      instanceId: "wf-123",
      workflowName: "test",
    }, workflowStep((name) => {
      if (name !== "deliver-checked-continuation") return;
      const state = getExecutionState();
      snapshots.push({
        subrequests: state?.subrequests ?? 0,
        durableObjectCalls: state?.requests.filter((request) => request.operationType === "durableObject").length ?? 0,
        serviceBindingCalls: state?.requests.filter((request) => request.operationType === "serviceBinding").length ?? 0,
      });
    }));

    expect(snapshots).toEqual([{
      subrequests: expect.any(Number),
      durableObjectCalls: expect.any(Number),
      serviceBindingCalls: 1,
    }]);
    expect(snapshots[0].durableObjectCalls).toBeGreaterThanOrEqual(6);
  });
  it("terminalizes a 2xx Workflow delivery that makes no durable progress", async () => {
    const initial = activeRecord();
    await runWithOperationStore({}, () => getOperationStore().put(initial));
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: {
        fetch: vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })),
      },
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });

    await expect(workflow.run({
      payload: {
        operationId: initial.operationId,
        ownerHash: initial.ownerHash,
        nextEligibleTime: "2026-07-18T00:05:00.000Z",
        scheduleIdentity: "wf-no-progress",
      },
      timestamp: new Date(),
      instanceId: "wf-no-progress",
      workflowName: "test",
    }, workflowStep())).resolves.toEqual({
      operationId: initial.operationId,
      delivered: false,
    });

    await expect(getOperationStore().get(initial.operationId)).resolves.toMatchObject({
      state: "CompletedWithFailures",
      wakeAttemptCount: 1,
      itemStates: {
        "57400": {
          stage: "FailedBeforeWrite",
          outcome: "ContinuationDeliveryFailed",
        },
      },
    });
  });
  it("records exhausted Workflow delivery as a durable terminal failure", async () => {
    const initial = activeRecord();
    await runWithOperationStore({}, () => getOperationStore().put(initial));
    const workflow = new SuperOpsContinuationWorkflow(undefined, {
      SUPEROPS_CONTINUATION_SERVICE: {
        fetch: vi.fn(async () => new Response("unavailable", { status: 503 })),
      },
      SUPEROPS_INTERNAL_CONTINUATION_TOKEN: "internal-token",
    });
    const step = {
      sleepUntil: vi.fn(async () => undefined),
      do: vi.fn(async (
        _name: string,
        configOrCallback: unknown,
        maybeCallback?: () => Promise<unknown>
      ) => {
        const callback = typeof configOrCallback === "function"
          ? configOrCallback as () => Promise<unknown>
          : maybeCallback!;
        return callback();
      }),
    };

    await expect(workflow.run({
      payload: {
        operationId: initial.operationId,
        ownerHash: initial.ownerHash,
        nextEligibleTime: "2026-07-18T00:05:00.000Z",
        scheduleIdentity: "wf-exhausted",
      },
      timestamp: new Date(),
      instanceId: "wf-exhausted",
      workflowName: "test",
    }, step)).resolves.toEqual({
      operationId: initial.operationId,
      delivered: false,
    });

    const stored = await getOperationStore().get(initial.operationId);
    expect(stored).toMatchObject({
      state: "CompletedWithFailures",
      wakeDeliveryError: "Workflow continuation delivery retry limit exhausted.",
      itemStates: {
        "57400": {
          stage: "FailedBeforeWrite",
          outcome: "ContinuationDeliveryFailed",
          errorClass: "ContinuationExecutionFailure",
          writeAttempted: false,
        },
      },
    });
  });
});
