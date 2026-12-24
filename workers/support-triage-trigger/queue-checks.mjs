import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const source=readFileSync(new URL('./src/index.js',import.meta.url),'utf8');
const exposed='CoordinatorEngine,createInitialState,loadConfig,reviewQueue,publicQueueReview,readQueueService,normalizeState,'+
  'retainRetry,heldRetries,queuedOverlapsReconciliationHold,scopeOverlapsAttention,parkRetryForDisjointQueue,'+
  'promoteReconciliationHold,promoteDueDeferredDispatch,nextScheduledAt,safeCoordinatorStatus,parseTriageResultReport';
const mod=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {'+exposed+'};').toString('base64'));
const {vars}=JSON.parse(readFileSync(new URL('./wrangler.jsonc',import.meta.url),'utf8'));
const start=Date.parse('2026-01-15T06:00:00Z');
const iso=ms=>new Date(ms).toISOString();
const row=(i=1,created=start-5000,updated=created)=>({id:String(10000+i),number:String(100+i),created,updated});
const empty={status:'complete',metadata:{failureStage:'bounded_query',ticketsConsidered:0,ticketsCompleted:0,ticketsDeferred:0}};
function fixture(changes={}){
  let now=start;
  const paths=[], calls=[], alarms=[], replies=[];
  const queueReader={fetch:async req=>{
    const path=new URL(req.url).pathname;
    paths.push(path);
    const next=replies.shift();
    if(next instanceof Error)throw next;
    if(next instanceof Response)return next;
    if(Array.isArray(next))return Response.json({status:'complete',rows:next});
    if(typeof next==='string')return Response.json({status:'complete',marker:next});
    return Response.json(next??{});
  }};
  const config={...mod.loadConfig({...vars,GRAPH_WEBHOOK_CLIENT_STATE:'fixture',TRIAGE_QUEUE_READER:queueReader}),...changes};
  let state={...mod.createInitialState(),subscription:{id:'primary',expirationDateTime:iso(now+3600000)}};
  const store={load:async()=>structuredClone(state),save:async s=>{state=structuredClone(s)},setAlarm:async at=>alarms.push(at)};
  const agent={getRunDiagnostics:async()=>({status:'completed',httpStatus:200}),trigger:async(...args)=>{
    calls.push(args);return {kind:'accepted',runId:'apirun_synthetic_'+calls.length};
  }};
  const engine=new mod.CoordinatorEngine({config,store,agent,now:()=>now});
  return {config,engine,paths,calls,alarms,replies,get state(){return state},get now(){return now},
    accept:async id=>engine.accept({value:[{subscriptionId:'primary',clientState:'fixture',changeType:'created',resourceData:{id}}]}),
    at:t=>{now=t},wake:async(t=alarms.at(-1))=>{now=t;return engine.processAlarm()},
    seed:obj=>{Object.assign(state,obj)}};
}
test('two independent complete empty reads avoid both Agent starts, with a retained ingestion check',async()=>{
  const f=fixture();
  f.replies.push([],[]);
  await f.accept('one');
  assert.equal((await f.wake()).status,'retry_scheduled');
  const held=f.state.reconciliationHold;
  assert.equal(held.dueAt,f.now+120000);
  assert.equal(held.scope.createdFrom,iso(start-300000));
  assert.equal(held.queueCheckOnly,true);
  assert.equal(held.dispatchAttempt,0);
  assert.equal(f.state.pending,false);
  assert.equal((await f.wake(held.dueAt-1)).status,'retry_scheduled');
  assert.deepEqual(f.paths,['/queue']);
  assert.equal((await f.wake()).status,'complete');
  assert.deepEqual(f.paths,['/queue','/queue']);
  assert.equal(f.calls.length,0);
  assert.deepEqual(f.state.runWriteLeases,[]);
  assert.equal(f.state.lastResultReport,null);
  assert.equal(f.state.reconciliationHold,null);
  assert.equal(f.state.needsAttentionCount,0);
  assert.deepEqual(f.state.dispatchHistory.filter(e=>e.event.startsWith('queue_check_')).map(e=>e.event),['queue_check_deferred','queue_check_empty']);
  assert(!f.state.dispatchHistory.some(e=>['batch_completed','result_callback_received','agent_accepted'].includes(e.event)));
});
test('eligible first read retains the normal Agent, frozen window and lease',async()=>{
  const f=fixture();
  f.replies.push([row()]);
  await f.accept('one');
  assert.equal((await f.wake()).status,'accepted');
  assert.equal(f.calls.length,1);
  assert.deepEqual(f.paths,['/queue']);
  assert.equal(f.calls[0][1].createdFrom,iso(start-60000));
  assert.equal(f.calls[0][1].createdTo,iso(start+16000));
  assert.equal(f.state.runWriteLeases.length,1);
  assert.equal(f.state.runWriteLeases[0].triggerId,f.calls[0][0]);
});
for(const [name,created] of [['lower boundary',start-300000],['delayed ticket',start+59000],['late visibility',start-1000]]) {
  test('one normal Agent for '+name+' after an initially empty window',async()=>{
    const f=fixture();
    f.replies.push([],[row(1,created)],'absent');
    await f.accept('one');await f.wake();
    const first=f.state.reconciliationHold;
    assert.equal((await f.wake()).status,'accepted');
    assert.equal(f.calls.length,1);
    assert.equal(f.calls[0][0],first.triggerId);
    assert.equal(f.calls[0][2],1);
    assert.equal(f.state.runWriteLeases.length,1);
    assert.deepEqual(f.paths,['/queue','/queue','/marker/10001']);
    assert.equal((await f.engine.reportResult({...empty,triggerId:first.triggerId,attempt:1})).status,'complete');
    assert.equal(f.state.pending,false);
  });
}
test('verified existing markers can close a read-only repeat, not an uncertain marker',async()=>{
  for(const [proof,expected] of [['present',0],['absent',1],['unknown',1],[new Error('offline'),1]]){
    const f=fixture();
    f.replies.push([],[row(1),row(2)],'present',proof);
    await f.accept('one');await f.wake();await f.wake();
    assert.equal(f.calls.length,expected);
    assert.deepEqual(f.paths,['/queue','/queue','/marker/10001','/marker/10002']);
  }
});
test('window is half-open and larger matches fall through without reading every note',async()=>{
  for(const [rows,n] of [[[row(1,start-300001),row(2,start+91000)],0],[[row(1),row(2),row(3)],1]]){
    const f=fixture();
    f.replies.push([],rows);
    await f.accept('one');await f.wake();await f.wake();
    assert.equal(f.calls.length,n);
    assert.deepEqual(f.paths,['/queue','/queue']);
  }
});
test('unavailable and malformed replies preserve the normal search and never manufacture an empty decision',async()=>{
  for(const reply of [new Error('offline'), new Response(null,{status:503}), {status:'partial',rows:[]}, {},
    [row(),row()],[{...row(),created:'bad'}],[{...row(),id:10001}],Array(101).fill(row())]){
    const f=fixture();
    f.replies.push(reply);
    await f.accept('one');
    assert.equal((await f.wake()).status,'accepted');
    assert.equal(f.calls.length,1);
    assert(f.state.dispatchHistory.some(e=>e.event==='queue_check_unavailable'));
  }
});
test('throttle respects the shared delay then gives the original Agent one turn',async()=>{
  const f=fixture();
  f.replies.push(new Response(null,{status:429,headers:{'Retry-After':'72'}}));
  await f.accept('one');
  const result=await f.wake();
  assert.equal(result.status,'retry_scheduled');
  assert.equal(f.state.sharedRateLimitUntil,f.now+72000);
  assert.equal(f.calls.length,0);
  assert.equal((await f.wake(result.nextAt-1)).status,'retry_scheduled');
  assert.equal((await f.wake(result.nextAt)).status,'accepted');
  assert.deepEqual(f.paths,['/queue']);
  assert.equal(f.calls[0][2],1);
});
test('fresh mail is not blocked by a deferred empty check and a later check stays disjoint',async()=>{
  const f=fixture();
  f.replies.push([],[row(1,start+24000)],[]);
  await f.accept('one');await f.wake();
  const first=f.state.reconciliationHold;
  f.at(start+26000);await f.accept('two');
  assert.equal((await f.wake()).status,'accepted');
  assert.equal(f.calls.length,1);
  assert.equal(f.state.attentionBlockedWindow,null);
  assert(Date.parse(f.calls[0][1].createdFrom)>=Date.parse(first.scope.createdTo));
  await f.engine.reportResult({status:'complete',triggerId:f.calls[0][0],attempt:1});
  await f.wake(first.dueAt);
  assert.equal(f.calls.length,1);
  assert.equal(f.state.reconciliationHold,null);
  const done=f.state.dispatchHistory.find(e=>e.event==='queue_check_empty');
  assert.equal(done.scopeCreatedTo,first.scope.createdTo);
});
test('the attention boundary prevents an empty check widening into an unresolved write',async()=>{
  const f=fixture();
  const fence={mode:'new-email-tickets',source:'EMAIL',createdFrom:iso(start-270000),createdTo:iso(start-85000)};
  f.seed({needsAttentionScope:fence,needsAttentionScopes:[fence],candidateAttentionFenceActive:true});
  f.replies.push([],[row(1,start-150000)]);
  await f.accept('one');await f.wake();
  assert.equal(f.state.reconciliationHold.scope.createdFrom,iso(start-60000));
  await f.wake();
  assert.equal(f.calls.length,0);
  assert.deepEqual(f.state.needsAttentionScopes,[fence]);
});
test('disabled rollout, absent binding and exact operator replays take the original path',async()=>{
  for(const variant of ['disabled','unbound','operator']){
    const f=fixture(variant==='disabled'?{queueCheckEnabled:false}:variant==='unbound'?{queueReader:undefined}:{});
    await f.accept('one');
    if(variant==='operator') f.seed({pendingTriggerScope:{mode:'new-email-tickets',source:'EMAIL',createdFrom:iso(start-30000),
      createdTo:iso(start),targetTicketNumbers:['123'],replayOfEventId:22}});
    assert.equal((await f.wake()).status,'accepted');
    assert.deepEqual(f.paths,[]);
    if(variant==='operator')assert.deepEqual(f.calls[0][1].targetTicketNumbers,['123']);
  }
});

test('a real zero-candidate query may use a cheap recheck, never pending or unsafe work',async()=>{
  for(const change of [null, {queryCompleted:false}, {applyIntentObserved:true}, {writeCheckObserved:true},
    {authorizedItems:['123']}, {operationReferences:[{operationId:'op'}]}, {rejectedCallbackUnsafe:true},
    {pendingRead:{state:'running'}}, {queryTicketNumbers:['103']}]){
    const f=fixture();
    f.replies.push(new Error('slow'),[]);
    await f.accept('agent');await f.wake();
    const lease=f.state.runWriteLeases[0];
    Object.assign(lease,{queryCompleted:true,queryTicketNumbers:[],queryInvocationId:'00000000-0000-4000-8000-000000000012'});
    f.at(start+50000);
    const r=await f.engine.reportResult({...empty,triggerId:lease.triggerId,attempt:1});
    assert.equal(r.status,'retry_scheduled');
    Object.assign(f.state.runWriteLeases[0],change);
    if(change?.pendingRead){
      f.state.runWriteLeases[0].pendingRead={...change.pendingRead,deadlineAt:iso(start+300000),nextEligibleAt:iso(start+200000)};
    }
    await f.wake(r.nextAt);
    assert.equal(f.paths.length,change?1:2,JSON.stringify(change));
    if(!change){
      assert.equal(f.calls.length,1);
      assert.equal(f.state.pending,false);
      assert.equal(f.state.runWriteLeases.length,1);
    }
  }
});
function hold(n=1,delay=60000){
  const time=start-1000000*n;
  return {triggerId:'triage-'+n+'-00000000-0000-4000-8000-000000000001',
    scope:{mode:'new-email-tickets',source:'EMAIL',createdFrom:iso(time-60000),createdTo:iso(time)},
    notificationWindowStartedAt:time, notificationWindowEndedAt:time,notificationLookbackMs:60000,
    lastNotificationAt:time,debounceWindowStartedAt:null, retryCount:2,dispatchAttempt:2,dueAt:start+delay};
}
test('a second pending retry survives behind an empty check, keeps its identity and runs in due order',()=>{
  const f=fixture(),state=f.state;
  const h=hold(1,90000),important=hold(2,30000);
  Object.assign(h,{emptyTargetedRecoveryPending:true,queueCheckOnly:true,dispatchAttempt:0,retryCount:0});
  assert.equal(mod.retainRetry(state,h),true);
  Object.assign(state,{pending:true,executionPhase:'retry_wait',pendingReason:'new_message',pendingTriggerId:important.triggerId,
    pendingTriggerScope:important.scope, pendingNotificationWindowStartedAt:important.notificationWindowStartedAt,
    pendingNotificationWindowEndedAt:important.notificationWindowEndedAt,pendingNotificationLookbackMs:60000,
    retryCount:2,dispatchAttempt:2,dueAt:important.dueAt,queuedPending:true,queuedNotificationWindowStartedAt:start,
    queuedNotificationWindowEndedAt:start+16000,queuedNotificationLookbackMs:60000,queuedDueAt:start,triggerSequence:2});
  assert.equal(mod.parkRetryForDisjointQueue(state,start,f.config),true);
  assert.equal(state.needsAttentionCount,0);
  const restored=mod.normalizeState(structuredClone(state));
  assert.equal(restored.reconciliationHold.triggerId,important.triggerId);
  assert.equal(restored.reconciliationBacklog[0].triggerId,h.triggerId);
  assert.equal(mod.safeCoordinatorStatus(restored,start).reconciliationHoldCount,2);
  assert.equal(f.engine.finishCurrent(restored,start),important.dueAt);
  assert.equal(mod.promoteReconciliationHold(restored,start+30000),true);
  assert.equal(restored.pendingTriggerId,important.triggerId);
  assert.deepEqual(restored.pendingTriggerScope,important.scope);
  assert.equal(restored.dispatchAttempt,2);
  assert.equal(restored.retryCount,2);
  assert.equal(restored.emptyTargetedRecoveryPending,false);
  assert.equal(f.engine.finishCurrent(restored,start+30000),h.dueAt);
  assert.equal(mod.promoteReconciliationHold(restored,h.dueAt),true);
  assert.equal(restored.pendingTriggerId,h.triggerId);
  assert.equal(restored.queueCheckOnly,true);
  assert.deepEqual(mod.heldRetries(restored),[]);
});
test('all held windows remain fences, including named tickets in the backlog',()=>{
  const f=fixture(),s=f.state;
  const a=hold(7,15000),b=hold(6,20000);
  Object.assign(b.scope,{targetTicketNumbers:['124'],replayOfEventId:555});
  mod.retainRetry(s,a);mod.retainRetry(s,b);
  const restored=mod.normalizeState(s);
  Object.assign(restored,{queuedPending:true,queuedNotificationWindowStartedAt:b.notificationWindowStartedAt-10000,
    queuedNotificationWindowEndedAt:b.notificationWindowEndedAt+5000,queuedNotificationLookbackMs:60000,queuedDueAt:start+40000});
  assert.equal(mod.queuedOverlapsReconciliationHold(restored,f.config),true);
  assert.equal(mod.scopeOverlapsAttention(restored,f.config,{...b.scope,targetTicketNumbers:undefined,replayOfEventId:undefined}),true);
  assert.equal(mod.nextScheduledAt(restored,start,f.config),a.dueAt);
  assert.equal(mod.promoteDueDeferredDispatch(restored,a.dueAt,f.config),true);
  assert.equal(restored.pendingTriggerId,a.triggerId);
  assert.deepEqual(restored.reconciliationHold.scope,b.scope);
});
test('backpressure leaves the current retry untouched and never drops an existing hold',()=>{
  const f=fixture(),s=f.state;
  for(let i=1;i<=8;i++)assert.equal(mod.retainRetry(s,hold(i)),true);
  assert.equal(mod.retainRetry(s,hold(9)),false);
  const h=hold(10,30000);
  Object.assign(s,{pending:true,pendingTriggerScope:h.scope,pendingTriggerId:h.triggerId,executionPhase:'retry_wait',
    pendingNotificationWindowStartedAt:h.notificationWindowStartedAt,pendingNotificationWindowEndedAt:h.notificationWindowEndedAt,
    retryCount:1,dispatchAttempt:1,dueAt:h.dueAt,queuedPending:true,queuedNotificationWindowStartedAt:start,
    queuedNotificationWindowEndedAt:start+10000,queuedNotificationLookbackMs:60000,queuedDueAt:start});
  const before=structuredClone(s);
  assert.equal(mod.parkRetryForDisjointQueue(s,start,f.config),false);
  assert.deepEqual(s,before);
});
test('overdue retries progress under steady fresh arrivals, respecting shared throttling',()=>{
  const f=fixture(),s=f.state;
  const h=hold(3,-65000);
  mod.retainRetry(s,h);
  Object.assign(s,{sharedRateLimitUntil:start+1000,queuedPending:true,queuedNotificationWindowStartedAt:start,
    queuedNotificationWindowEndedAt:start+16000,queuedNotificationLookbackMs:60000,queuedDueAt:start});
  assert.equal(mod.promoteDueDeferredDispatch(s,start,f.config),false);
  assert.equal(mod.promoteDueDeferredDispatch(s,start+1000,f.config),true);
  assert.equal(s.pendingTriggerId,h.triggerId);
  assert(s.queuedPending);
});
test('ten-minute review requires a complete queue and a negative private marker, without an Agent',async()=>{
  const f=fixture(),t=start-600000;
  f.replies.push([row(1,t+1),row(2,t),row(3,t-1),row(4,t-2)],'present','absent','unknown');
  const review=await mod.reviewQueue(f.config,null,start);
  assert.equal(review.status,'partial');
  assert.equal(review.overTenMinutes,3);
  assert.equal(review.total,4);
  assert.equal(review.missing,1);
  assert.equal(review.unchecked,1);
  assert.equal(review.lastComplete,null);
  assert.deepEqual(f.paths,['/queue','/marker/10004','/marker/10003','/marker/10002']);
  assert.equal(f.calls.length,0);
  assert(!/1000[1-4]|cache|marker|ticketId/.test(JSON.stringify(mod.publicQueueReview(review))));
  f.replies.push([]);
  const ok=await mod.reviewQueue(f.config,review,start+300000);
  assert.equal(ok.status,'complete');
  assert.equal(ok.missing,0);
  assert.equal(ok.lastMissing,start);
  assert.equal(ok.lastComplete,start+300000);
  f.replies.push({status:'partial'});
  const failed=await mod.reviewQueue(f.config,ok,start+600000);
  assert.equal(failed.status,'unavailable');
  assert.equal(mod.publicQueueReview(failed).missing,null);
  assert.equal(failed.lastComplete,ok.lastComplete);
});
test('the background check caps work, rotates unknowns and invalidates changed markers',async()=>{
  const f=fixture(),t=start-900000;
  const rows=[row(1,t),row(2,t),row(3,t),row(4,t),row(5,t)];
  f.replies.push(rows,'present','absent','present');
  const r1=await mod.reviewQueue(f.config,null,start);
  assert.equal(r1.unchecked,2);
  assert.equal(r1.missing,1);
  f.replies.push(rows,'present','present','present');
  const r2=await mod.reviewQueue(f.config,r1,start+300000);
  assert.equal(r2.status,'complete');
  assert.equal(r2.missing,0);
  assert.deepEqual(f.paths.slice(-4),['/queue','/marker/10004','/marker/10005','/marker/10002']);
  f.replies.push([row(1,t,start+300000),row(2,t)],'absent');
  const r3=await mod.reviewQueue(f.config,r2,start+600000);
  assert.equal(r3.missing,1);
  assert.deepEqual(f.paths.slice(-2),['/queue','/marker/10001']);
  f.replies.push([row(2,t)],'absent');
  assert.equal((await mod.reviewQueue(f.config,r3,start+3900000)).missing,1);
});
test('a failed note read does not starve the next ticket, including records with no revision',async()=>{
  const f=fixture(),rows=[row(1,start-800000,null),row(2,start-700000,null)];
  f.replies.push(rows,new Error('timeout'),rows,'present','absent');
  const r=await mod.reviewQueue(f.config,null,start);
  assert.equal(r.unchecked,2);
  const r2=await mod.reviewQueue(f.config,r,start+300000);
  assert.equal(r2.missing,1);
  assert.deepEqual(f.paths.slice(-2),['/marker/10002','/marker/10001']);
});
