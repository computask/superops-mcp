import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./src/index.js', import.meta.url), 'utf8');
const internals = 'CoordinatorEngine,GraphSubscriptionManager,createInitialState,loadConfig,safeInboxStatus,createPendingTriggerScope';
const {CoordinatorEngine, GraphSubscriptionManager, createInitialState, loadConfig, safeInboxStatus, createPendingTriggerScope}
  = await import('data:text/javascript;base64,' + Buffer.from(source + '\nexport {' + internals + '};').toString('base64'));
const {vars} = JSON.parse(readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8'));
const primary = 'desk@example.invalid', secondary = 'other@example.invalid';
const start = Date.parse('2026-12-22T03:25:00Z');
const clientState = 'synthetic-graph-state';
const expiry = new Date(start + 40 * 60000).toISOString();

function fixture(overrides = {}) {
  let now = start;
  const config = loadConfig({...vars, GRAPH_SUPPORT_MAILBOX_UPN:primary, GRAPH_TASKGROUP_MAILBOX_UPN:secondary,
    GRAPH_WEBHOOK_CLIENT_STATE:clientState, GRAPH_TENANT_ID:'synthetic', GRAPH_CLIENT_ID:'synthetic',
    GRAPH_CLIENT_SECRET:'synthetic', GRAPH_API_BASE_URL:'https://graph.example.invalid/v1.0',
    GRAPH_NOTIFICATION_URL:'https://local.invalid/graph/notifications',
    GRAPH_LIFECYCLE_NOTIFICATION_URL:'https://local.invalid/graph/lifecycle', ...overrides});
  let state = {...createInitialState(), triggerSequence:123, lastGraphSweepAt:start - 60000,
    subscription:{id:'original', resource:'primary', expirationDateTime:expiry}};
  delete state.taskGroupInbox; // A coordinator stored by the previous release.
  const alarms = [], calls = [], issued = [], reads = [], renewals = [], tokens = [];
  const mail = new Map(), errors = new Map();
  const mockGraph = async (input, init) => {
    const url = new URL(input);
    if (url.hostname === 'login.microsoftonline.com') {
      tokens.push(now);
      return Response.json({access_token:'synthetic-grant'});
    }
    assert.equal(url.hostname, 'graph.example.invalid');
    assert.equal(init.headers.Authorization, 'Bearer synthetic-grant');
    const path = decodeURIComponent(url.pathname);
    if (path.endsWith('/subscriptions')) {
      const body = JSON.parse(init.body);
      assert.equal(body.changeType, 'created');
      assert.equal(body.notificationUrl, config.graphNotificationUrl);
      assert.equal(body.lifecycleNotificationUrl, config.graphLifecycleNotificationUrl);
      assert.equal(body.clientState, clientState);
      const upn = decodeURIComponent(body.resource).split('/')[2];
      assert.equal(decodeURIComponent(body.resource), "/users/" + upn + "/mailFolders('inbox')/messages");
      if (errors.has('create:' + upn)) return Response.json({error:{code:'AccessDenied'}}, {status:403});
      const sub = {id:'sub-' + issued.length, resource:body.resource, expirationDateTime:body.expirationDateTime};
      issued.push({upn, sub});
      return Response.json(sub);
    }
    if (init.method === 'PATCH') {
      const id = path.split('/').at(-1);
      renewals.push(id);
      if (errors.has(id)) return Response.json({}, {status:errors.get(id)});
      return Response.json({id, ...JSON.parse(init.body)});
    }
    const upn = path.split('/')[3];
    assert.equal(path, "/v1.0/users/" + upn + "/mailFolders('inbox')/messages");
    assert.equal(init.method, 'GET');
    assert.equal(url.searchParams.get('$select'), 'id,createdDateTime,receivedDateTime');
    assert.equal(url.searchParams.get('$top'), '100');
    reads.push({upn, since:Date.parse(url.searchParams.get('$filter').split(' ge ')[1])});
    if (errors.has(upn)) return Response.json({error:{code:'SyntheticError'}}, {status:errors.get(upn)});
    return Response.json(mail.get(upn) ?? {value:[]});
  };
  const store = {load:async () => structuredClone(state), save:async s => {state = structuredClone(s);},
    setAlarm:async time => alarms.push(time)};
  const engine = new CoordinatorEngine({config, store, now:() => now, graph:new GraphSubscriptionManager(config, mockGraph),
    agent:{trigger:async (...args) => {calls.push(args); return {kind:'accepted',runId:'apirun_synthetic'};}}});
  return {engine, config, get state(){return state;}, get now(){return now;}, tokens, calls, issued, renewals, reads, mail, errors, alarms,
    advance(ms){now += ms; engine.deps.graph = new GraphSubscriptionManager(config, mockGraph);},
    async tick(){return [await engine.maintainSubscription(), await engine.sweepRecentMessages()];}};
}
const signal = (subscriptionId,id) => ({subscriptionId,clientState,changeType:'created',resourceData:{id}});
const lifecycle = (subscriptionId,lifecycleEvent) => ({subscriptionId,clientState,lifecycleEvent});

test('upgrade retains the original subscription, only creates the second one, and makes metadata-only reads', async () => {
  const f = fixture();
  const [sub, sweep] = await f.tick();
  assert.equal(sub.status,'updated');
  assert.equal(sweep.status,'updated');
  assert.deepEqual(f.issued.map(i => i.upn), [secondary]);
  assert.equal(f.state.subscription.id, 'original');
  assert.equal(f.state.taskGroupInbox.subscription.id, 'sub-0');
  assert.deepEqual(f.reads, [{upn:primary,since:start - 180000}, {upn:secondary,since:start - 120000}]);
  assert.equal(f.tokens.length, 1);
  assert.equal(f.state.triggerSequence,123);
  assert.equal(f.state.pending,false);
  assert.equal(f.alarms.length,0);
  assert.equal(f.calls.length,0);
  assert(!JSON.stringify(f.state).includes('synthetic-grant'));
  f.advance(60_000);
  await f.tick();
  assert.equal(f.issued.length,1);
  assert.equal(f.tokens.length,2);
  assert.equal(f.state.lastGraphSweepAt,f.now);
  assert.equal(f.state.taskGroupInbox.lastGraphSweepAt,f.now);
  const safe = JSON.stringify([safeInboxStatus(f.state),safeInboxStatus(f.state.taskGroupInbox)]);
  assert(!/example\.invalid|original|sub-0|synthetic|users\//i.test(safe));
});

test('two webhook deliveries share one fast EMAIL batch, both duplicate Inbox reads are harmless', async () => {
  const f = fixture();
  await f.tick();
  const values = [signal('sub-0','new-tg'),signal('original','new-ct')];
  assert.equal((await f.engine.accept({value:values})).accepted,2);
  assert.equal((await f.engine.accept({value:values})).duplicates,2);
  f.mail.set(secondary,{value:[{id:'new-tg'}]});
  f.mail.set(primary,{value:[{id:'new-ct'}]});
  const sweep = await f.engine.sweepRecentMessages();
  assert.equal(sweep.accepted,0);
  assert.equal(sweep.duplicates,2);
  assert.equal(f.state.triggerSequence,124);
  assert.equal(f.state.queuedPending,false);
  assert.equal(f.state.pendingNotificationLookbackMs,60000);
  assert.equal(f.state.dueAt,start + 16000);
  assert.equal(f.state.taskGroupInbox.lastCreatedWebhookAt,start);
  f.advance(16000);
  assert.equal((await f.engine.processAlarm()).status,'accepted');
  assert.equal(f.calls.length,1);
  assert.deepEqual(f.calls[0][1], {mode:'new-email-tickets', source:'EMAIL',
    createdFrom:new Date(start - 60000).toISOString(), createdTo:new Date(f.now).toISOString()});
  assert(!JSON.stringify(f.calls).includes('new-tg'));
});

test('Task Group sweep alone finds mail and suppresses a later webhook, then protects the active lease', async () => {
  const f = fixture();
  f.mail.set(secondary,{value:[{id:'swept'}, {id:'old',receivedDateTime:new Date(start - 300000).toISOString()}]});
  const [,sweep] = await f.tick();
  assert.equal(sweep.accepted,1);
  assert.equal(f.state.pendingNotificationLookbackMs,300000);
  assert.equal(f.state.taskGroupInbox.lastNewMessageSignalAt,start);
  assert.equal(f.state.lastNewMessageSignalAt,null);
  assert.equal((await f.engine.accept({value:[signal('sub-0','swept')]})).duplicates,1);
  assert.equal(createPendingTriggerScope(f.state, f.config, start + 16000).source,'EMAIL');
  f.advance(16000);
  await f.engine.processAlarm();
  assert.equal(f.calls.length,1);
  const leaseId = f.state.pendingTriggerId;
  await f.engine.accept({value:[signal('original','newer')]});
  assert.equal(f.state.queuedPending,true);
  assert.equal(f.state.pendingTriggerId,leaseId);
  assert.equal(f.calls.length,1);
});

for (const [broken, healthy] of [[secondary,primary],[primary,secondary]]) {
  test('one failed read preserves its cursor and the other Inbox can still queue work: ' + broken, async () => {
    const f = fixture();
    await f.tick();
    f.advance(60000);
    f.errors.set(broken,403);
    f.mail.set(healthy,{value:[{id:'eligible'}]});
    const [,sweep] = await f.tick();
    assert.equal(sweep.status,'failed');
    assert.equal(sweep.partial,true);
    assert.equal(sweep.httpStatus,403);
    assert.equal(sweep.accepted,1);
    const healthyState = healthy === primary ? f.state : f.state.taskGroupInbox;
    const failedState = broken === primary ? f.state : f.state.taskGroupInbox;
    assert.equal(healthyState.lastGraphSweepAt,f.now);
    assert.equal(failedState.lastGraphSweepAt,start);
    assert.equal(failedState.lastGraphSweepErrorStatus,403);
    assert(f.state.pending && f.alarms.length);
    f.errors.clear();
    f.advance(60000);
    const [,recovered] = await f.tick();
    assert.equal(recovered.status,'updated');
    assert.equal(recovered.accepted,0);
    assert.equal(recovered.duplicates,1);
    assert.equal(f.reads.filter(r => r.upn === broken).at(-1).since,start - 120000);
    assert.equal(f.reads.filter(r => r.upn === healthy).at(-1).since,start - 60000);
    assert.equal(f.state.lastGraphSweepErrorAt,null);
    assert.equal(f.state.taskGroupInbox.lastGraphSweepErrorStatus,null);
  });
}

test('subscription denied in the new Inbox leaves the original fast path and the new sweep working', async () => {
  const f = fixture();
  f.errors.set('create:' + secondary,403);
  f.mail.set(secondary,{value:[{id:'only-sweep'}]});
  const [sub,sweep] = await f.tick();
  assert.equal(sub.status,'failed');
  assert.equal(sweep.accepted,1);
  assert.equal(f.state.subscription.id,'original');
  assert.equal(f.state.taskGroupInbox.subscription,null);
  assert.equal(safeInboxStatus(f.state.taskGroupInbox).subscriptionErrorStatus,403);
  assert.equal((await f.engine.accept({value:[signal('original','still-live')]})).accepted,1);
  f.errors.clear();
  f.advance(5000);
  await f.tick();
  assert.equal(f.state.taskGroupInbox.lastSubscriptionErrorAt,null);
  assert.equal(f.state.taskGroupInbox.subscription.id,'sub-0');
});

test('subscription lifecycle events only affect the matching Inbox, no Agent work or old subscription replay', async () => {
  const f = fixture();
  await f.tick();
  const events = [lifecycle('original','reauthorizationRequired'),lifecycle('sub-0','subscriptionRemoved'),
    lifecycle('sub-0','reauthorizationRequired'),lifecycle('sub-0','missed')];
  await f.engine.accept({value:events});
  assert.equal(f.state.pending,false);
  assert.equal(f.state.taskGroupInbox.pendingGraphLifecycle,'subscriptionRemoved');
  f.advance(60000);
  await f.tick();
  assert.deepEqual(f.renewals,['original']);
  assert.deepEqual(f.issued.map(i => i.upn),[secondary,secondary]);
  assert.equal(f.state.taskGroupInbox.subscription.id,'sub-1');
  const invalid = [lifecycle('sub-0','subscriptionRemoved'), signal('unknown','one'),
    {...signal('sub-1','two'),clientState:'wrong'}, signal(undefined,'missing')];
  assert.equal((await f.engine.accept({value:invalid})).rejected,4);
  assert.equal(f.state.taskGroupInbox.pendingGraphLifecycle,null);
  assert.equal(f.state.taskGroupInbox.lastCreatedWebhookAt,null);
  assert.equal(f.state.pending,false);
  assert.equal(f.state.triggerSequence,123);
  assert.equal(f.calls.length,0);
});

test('renewal which finds a missing secondary subscription recreates only that resource', async () => {
  const f = fixture();
  await f.tick();
  f.advance(31*60000);
  f.errors.set('sub-0',404);
  await f.tick();
  assert.deepEqual(f.renewals.sort(),['original','sub-0']);
  assert.deepEqual(f.issued.map(i => i.upn),[secondary,secondary]);
  assert.equal(f.state.subscription.id,'original');
  assert.equal(f.state.taskGroupInbox.subscription.id,'sub-1');
  assert.equal(f.calls.length,0);
});

test('pagination and denied reads are visible per Inbox, neither invents a new-mail event', async () => {
  const f = fixture();
  f.mail.set(secondary, {value:[], '@odata.nextLink':'https://example.invalid/do-not-follow'});
  const [,sweep] = await f.tick();
  assert.equal(sweep.partial,true);
  assert.equal(f.state.taskGroupInbox.lastGraphSweepPartial,true);
  assert.equal(f.state.lastGraphSweepPartial,false);
  f.errors.set(primary,429);
  f.errors.set(secondary,403);
  f.advance(60000);
  const [,fail] = await f.tick();
  assert.equal(fail.status, 'failed');
  assert.equal(f.state.lastGraphSweepAt,start);
  assert.equal(f.state.taskGroupInbox.lastGraphSweepAt,start);
  assert.equal(f.state.pending,false);
  assert.equal(f.calls.length,0);
});

test('an unset or identical second address retains one original subscription and one sweep', async () => {
  for (const upn of ['',primary.toUpperCase()]) {
    const f = fixture({GRAPH_TASKGROUP_MAILBOX_UPN:upn});
    await f.tick();
    assert.equal(f.reads.length,1);
    assert.equal(f.issued.length,0);
    assert.equal((await f.engine.accept({value:[signal('original','mail')]})).accepted,1);
  }
});
test('turning off the existing trigger stops both subscription maintenance and discovery', async () => {
  const f = fixture({AUTOMATED_TRIAGE_TRIGGER_ENABLED:'false'});
  const [sub,sweep] = await f.tick();
  assert.equal(sub.status,'disabled');
  assert.equal(sweep.status,'disabled');
  assert.equal(f.tokens.length,0);
  assert.equal(f.reads.length,0);
  assert.equal(f.calls.length,0);
});
