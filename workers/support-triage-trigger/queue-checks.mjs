import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const source=readFileSync(new URL('./src/index.js',import.meta.url),'utf8');
const exposed='CoordinatorEngine,createInitialState,loadConfig,reviewQueue,publicQueueReview,readQueueService,normalizeState,'+
  'scheduleQueueRecovery,recoverySummary,checkRunWriteLease,normalizedTriageRunScope,recoveryScope,recoveryEligible,subsetOperationId,freezeQueryPartition,'+
  'retainRetry,heldRetries,queuedOverlapsReconciliationHold,scopeOverlapsAttention,parkRetryForDisjointQueue,'+
  'promoteReconciliationHold,promoteDueDeferredDispatch,nextScheduledAt,safeCoordinatorStatus,parseTriageResultReport,buildAgentInput,partitionFreshEmail';
const mod=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {'+exposed+'};').toString('base64'));
const {vars}=JSON.parse(readFileSync(new URL('./wrangler.jsonc',import.meta.url),'utf8'));
const start=Date.parse('2026-01-15T06:00:00Z');
const iso=ms=>new Date(ms).toISOString();
const row=(i=1,created=start-5000,updated=created)=>({id:String(10000+i),number:String(100+i),created,updated});
const empty={status:'complete',metadata:{failureStage:'bounded_query',ticketsConsidered:0,ticketsCompleted:0,ticketsDeferred:0}};
function fixture(changes={}){
  let now=start;
  const paths=[], calls=[], alarms=[], replies=[], checkpoints=[];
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
  const store={load:async()=>structuredClone(state),save:async s=>{state=structuredClone(s);checkpoints.push(structuredClone(s))},setAlarm:async at=>alarms.push(at)};
  const agent={getRunDiagnostics:async()=>({status:'completed',httpStatus:200}),trigger:async(...args)=>{
    calls.push(args);return {kind:'accepted',runId:'apirun_synthetic_'+calls.length};
  }};
  const engine=new mod.CoordinatorEngine({config,store,agent,now:()=>now});
  return {config,engine,paths,calls,alarms,replies,checkpoints,get state(){return state},get now(){return now},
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
const preparationId='00000000-0000-4000-8000-000000000123';
async function afterClientFailure(options={}){
  const f=fixture();
  f.replies.push([row()]);
  await f.accept('client-preparation');
  assert.equal((await f.wake()).status,'accepted');
  const first=f.state.runWriteLeases[0],triggerId=first.triggerId;
  const input=mod.buildAgentInput(triggerId,first.scope,1,true,true);
  assert.match(input,/actions\[i\]\.expectedClient to the exact client string/);
  assert.match(input,/Never replace a supplied value/);
  Object.assign(first,{startGuardProtocol:'triage-run-start-v1',mcpWorkStartedAt:f.now,queryCompleted:true,
    queryTicketNumbers:['101'],queryInvocationId:'00000000-0000-4000-8000-000000000111',
    nonReadWorkObserved:true,preparationObservation:{state:'unavailable',ticketNumbers:['101'],
      invocationId:preparationId,clientIssue:'expected_client_missing',...options.observation}});
  f.at(start+90000);
  const failed=await f.engine.reportResult({triggerId,attempt:1,status:'terminal_failure',metadata:{
    failureStage:'triage_apply',ticketsConsidered:1,ticketsCompleted:0,ticketsDeferred:1,
    ticketOutcomes:[{ticketNumber:'101',outcome:'not_attempted',stage:'triage_apply',reasonCode:'validation'}],
    failureDiagnostics:[{stage:'triage_apply',errorType:'validation',errorCode:'plan_validation_failed'}],
    mcpExecution:{toolName:'superops_tickets_prepare_triage_plan',invocationId:preparationId}}});
  assert.equal(failed.status,'retry_scheduled');
  assert.equal((await f.wake(failed.nextAt)).status,'accepted','never suppress the first reassessment');
  assert.equal(f.calls.length,2);
  assert.deepEqual(f.paths,['/queue']);
  const retry=f.state.runWriteLeases[1];
  Object.assign(retry,{startGuardProtocol:'triage-run-start-v1',mcpWorkStartedAt:f.now});
  f.at(f.now+35000);
  const next=await f.engine.reportResult({triggerId,attempt:2,...empty,
    metadata:{...empty.metadata,ticketOutcomes:[],...(options.queryTelemetry?{mcpExecution:{toolName:'superops_tickets_query'}}:{})}});
  assert.equal(next.status,'retry_scheduled');
  return {f,next};
}
test('a blocked client check and an empty reassessment keep the failure visible without a third empty Agent',async()=>{
  const {f,next}=await afterClientFailure();
  f.replies.push([]);
  await f.wake(next.nextAt);
  assert.deepEqual(f.paths,['/queue','/queue']);
  assert.equal(f.calls.length,2);
  assert.equal(f.state.pending,false);
  const logs=f.state.dispatchHistory;
  const failure=logs.find(r=>r.event==='result_callback_received'&&r.attempt===1);
  assert.equal(failure.resultStatus,'terminal_failure');
  assert.equal(failure.ticketsCompleted,0);
  assert(failure.failureDiagnostics.some(d=>d.errorCode==='expected_client_missing'&&d.itemKey==='101'));
  assert.equal(logs.filter(e=>e.event==='queue_check_empty').length,1);
  assert.equal(logs.filter(e=>e.event==='batch_completed').length,0);
});
test('late or returning mail and an unavailable list retain the normal Agent retry',async()=>{
  for(const reply of [[row()],[row(2,start+50000)],new Error('unavailable')]){
    const {f,next}=await afterClientFailure({queryTelemetry:true});
    f.replies.push(reply);
    assert.equal((await f.wake(next.nextAt)).status,'accepted');
    assert.equal(f.calls.length,3);
    assert.deepEqual(f.paths,['/queue','/queue']);
  }
});
test('a superseded, incomplete or unrelated observation cannot settle a retry',async()=>{
  for(const observation of [{clientIssue:undefined},{clientIssue:'not_valid'},{state:'ready'},
    {ticketNumbers:['102']},{invocationId:'00000000-0000-4000-8000-000000000999'}]){
    const {f,next}=await afterClientFailure({observation});
    f.replies.push([]);
    await f.wake(next.nextAt);
    assert.deepEqual(f.paths,['/queue']);
    assert.equal(f.calls.length,3);
    const failure=f.state.dispatchHistory.find(r=>r.event==='result_callback_received'&&r.attempt===1);
    assert(!failure.failureDiagnostics.some(d=>d.errorCode==='expected_client_missing'));
  }
});
test('an intent, write or unknown assessment never uses the client recheck shortcut',async()=>{
  for(const patch of [{applyIntentObserved:true},{intentUnsettled:true},{writeCheckObserved:true},
    {rejectedCallbackUnsafe:true},{assessmentOnly:false},{authorizedItems:['101']},{startGuardProtocol:undefined},
    {assessmentTrackingProtocol:undefined},{operationReferences:[{operationId:'earlier'}]}]){
    const {f,next}=await afterClientFailure();
    Object.assign(f.state.runWriteLeases[0],patch);
    f.replies.push([]);
    await f.wake(next.nextAt);
    assert.deepEqual(f.paths,['/queue']);
    assert.equal(f.calls.length,3);
  }
});
test('an unexplained list, a pending read or another tool never counts as an empty client recheck',async()=>{
  for(const patch of ['pending','outside','other','intent','conflict','foreign','unknown','diagnostic']){
    const {f,next}=await afterClientFailure();
    const lease=f.state.runWriteLeases[1],last=f.state.lastResultReport.metadata;
    if(patch==='pending')lease.pendingRead={state:'running',deadlineAt:iso(start+900000),nextEligibleAt:iso(start+400000)};
    if(patch==='outside')lease.scope.createdFrom=iso(start-900000);
    if(patch==='other')last.mcpExecution={toolName:'superops_tickets_triage_evidence_recover'};
    if(patch==='intent')lease.intentUnsettled=true;
    if(patch==='conflict')lease.queryTicketNumbers=['102'];
    if(patch==='foreign')f.state.dispatchHistory.find(e=>e.event==='result_callback_received').mcpExecution.invocationId='other';
    if(patch==='unknown')lease.queryCompleted=undefined;
    if(patch==='diagnostic')last.failureDiagnostics=[{errorCode:'upstream_unavailable'}];
    f.replies.push([]);
    await f.wake(next.nextAt);
    assert.deepEqual(f.paths,['/queue'],patch);
    assert(!f.state.dispatchHistory.some(e=>e.event==='queue_check_empty'),patch);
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

const minute = 60000;
test('unavailable queue passes preserve recent checks without reporting or acting on a stale list',async()=>{
  const f=fixture(), rows=[row(1,start-800000),row(2,start-750000),row(3,start-700000)];
  const changed=[rows[0],rows[1],{...rows[2],updated:start+minute}];
  f.replies.push(rows,'present','absent','present',rows,'absent',new Error('delayed'),
    new Response(null,{status:429,headers:{'Retry-After':'480'}}),changed,'absent');
  const once=await mod.reviewQueue(f.config,null,start);
  const before=await mod.reviewQueue(f.config,once,start+5*minute);
  assert.equal(before.missing,1);
  const down=await mod.reviewQueue(f.config,before,start+10*minute);
  const throttled=await mod.reviewQueue(f.config,down,start+15*minute);
  assert.equal(down.status,'unavailable');
  assert.equal(throttled.status,'throttled');
  assert.equal(throttled.due,start+23*minute);
  for(const r of [down,throttled]){
    const summary=mod.publicQueueReview(r);
    assert.equal(summary.total,null);
    assert.equal(summary.missing,null);
    assert.equal(summary.lastCompleteAt,iso(before.at));
    assert.equal(mod.scheduleQueueRecovery(f.state,f.config,r,r.at),false);
    assert.equal(mod.recoverySummary(f.state,f.config,r,r.at),'unavailable');
  }
  const after=await mod.reviewQueue(f.config,throttled,start+24*minute);
  assert.equal(after.status,'complete');
  assert.equal(after.noteReads,1);
  assert.equal(after.reused,2);
  assert.equal(after.cachedMissing,1);
  assert.equal(after.missing,2);
  assert.equal(after.oldestNoteCheck,start);
  assert.equal(f.paths.at(-1),'/marker/10003');
  f.replies.push(new Error('down after expiration'),rows,'present','present','present');
  const expired=await mod.reviewQueue(f.config,after,start+90*minute);
  assert.equal(expired.cache.length,0);
  const back=await mod.reviewQueue(f.config,expired,start+95*minute);
  assert.equal(back.noteReads,3);
  assert.equal(back.reused,0);
  assert.equal(f.calls.length,0);
});
test('a burst drains in exact non-overlapping trios with one saved remainder across restarts',async()=>{
  const f=fixture();
  const rows=Array.from({length:80},(_,i)=>row(i+1,start-59000+i*800)).reverse();
  const ids=new Set(),visited=[];
  await f.accept('busy');
  for(let turn=0;turn<27;turn++){
    f.replies.push(rows);
    if(turn===26)f.replies.push('absent');
    const result=await f.wake();
    assert.equal(result.status,'accepted','turn '+turn+': '+result.status);
    const [id,scope,attempt]=f.calls.at(-1);
    assert(!ids.has(id));ids.add(id);
    assert.equal(attempt,1);
    assert.match(mod.buildAgentInput(id,scope,attempt,true),/exactly ONE immutable ticket ID per call/);
    const selected=rows.filter(t=>iso(t.created)>=scope.createdFrom&&iso(t.created)<scope.createdTo);
    assert.equal(selected.length,turn===26?2:3);
    visited.push(...selected.map(t=>t.number));
    assert.equal(scope.createdFrom,turn?f.calls[turn-1][1].createdTo:iso(start-60000));
    assert.equal(f.state.runWriteLeases.at(-1).scope.createdTo,scope.createdTo);
    const restored=mod.normalizeState(JSON.parse(JSON.stringify(f.state)));
    if(turn<26){
      const held=restored.reconciliationHold;
      assert.equal(held.scope.createdFrom,scope.createdTo);
      assert.equal(held.scope.createdTo,iso(start+16000));
      assert.notEqual(held.triggerId,id);
      assert.equal(held.dispatchAttempt,0);
      assert.equal(held.queueCheckOnly,false);
      assert.equal(held.emptyTargetedRecoveryPending,true);
      assert(f.checkpoints.some(s=>s.pendingTriggerId===id && s.reconciliationHold?.triggerId===held.triggerId &&
        s.pendingTriggerScope.createdTo===held.scope.createdFrom&&s.dispatchAttempt===0));
    }else assert.equal(restored.reconciliationHold,null);
    f.seed(restored);
    await f.engine.reportResult({status:'complete',triggerId:id,attempt});
  }
  assert.equal(f.calls.length,27);
  assert.deepEqual(visited.sort(),rows.map(t=>t.number).sort());
  assert.equal(f.state.pending,false);
  assert.equal(f.state.reconciliationHold,null);
  assert.equal(f.state.needsAttentionCount,0);
});
test('new mail overlapping an unstarted burst remainder cannot quarantine it or bypass the next split',async()=>{
  const f=fixture(),rows=Array.from({length:10},(_,i)=>row(i+1,start-10000+i*1000));
  f.replies.push(rows,rows.slice(3));
  await f.accept('first');await f.wake();
  const retained=structuredClone(f.state.reconciliationHold);
  assert.equal(retained.scope.createdFrom,iso(rows[3].created));
  f.seed(mod.normalizeState(JSON.parse(JSON.stringify(f.state))));
  f.at(start+30000);await f.accept('later');
  assert(f.state.queuedPending);
  assert.equal(f.state.attentionBlockedWindow,null);
  assert.deepEqual(f.state.reconciliationHold,retained);
  assert(!f.state.dispatchHistory.some(e=>e.event==='attention_prefix_parked'));
  f.at(start+48000);
  await f.engine.reportResult({status:'complete',triggerId:f.calls[0][0],attempt:1});
  assert.equal(f.state.pendingTriggerId,retained.triggerId);
  assert.equal((await f.wake()).status,'accepted');
  assert.equal(f.calls[1][1].createdFrom,retained.scope.createdFrom);
  assert.equal(f.calls[1][1].createdTo,iso(rows[6].created));
  assert.equal(f.state.reconciliationHold.scope.createdFrom,iso(rows[6].created));
  assert.equal(f.state.reconciliationHold.scope.createdTo,retained.scope.createdTo);
  assert(f.state.queuedPending);
});
test('a later notification cannot jump ahead of an older ordinary window still waiting for ingestion',async()=>{
  const f=fixture();
  f.replies.push([row()],[row(2,start+20000),row(3,start+120000)],[row(4,start+138000)]);
  await f.accept('one');await f.wake();
  f.at(start+20000);await f.accept('early');
  f.at(start+120000);await f.accept('late');
  const due=f.state.queuedDueAt;
  assert.equal(due,start+136000);
  f.at(start+126000);
  await f.engine.reportResult({status:'complete',triggerId:f.calls[0][0],attempt:1});
  f.seed(mod.normalizeState(JSON.parse(JSON.stringify(f.state))));
  f.at(start+130000);await f.accept('later');
  assert.equal(f.state.pendingNotificationWindowStartedAt,start+20000);
  assert.equal(f.state.dueAt,due);
  assert.equal(f.state.queuedNotificationWindowStartedAt,start+130000);
  assert.equal(f.state.queuedDueAt,start+146000);
  assert.equal(f.calls.length,1);
  assert.equal((await f.wake()).status,'accepted');
  assert.equal(f.now,due);
  assert.equal(f.calls[1][1].createdFrom,iso(start-40000));
  assert.equal(f.calls[1][1].createdTo,iso(due));
  f.at(start+154000);
  await f.engine.reportResult({status:'complete',triggerId:f.calls[1][0],attempt:1});
  assert.equal((await f.wake()).status,'accepted');
  assert(Date.parse(f.calls[2][1].createdFrom)<=start+138000);
  assert(Date.parse(f.calls[2][1].createdTo)>start+138000);
  await f.engine.reportResult({status:'complete',triggerId:f.calls[2][0],attempt:1});
  assert(!f.state.pending&&!f.state.queuedPending&&!f.state.attentionBlockedWindow);
});
test('only a never-attempted exact burst remainder keeps the fresh marker across restarts',async()=>{
  const f=fixture();
  f.replies.push(Array.from({length:5},(_,i)=>row(i+1,start-5000+i*1000)));
  await f.accept('first');await f.wake();
  const r=f.state.reconciliationHold;
  assert.equal(r.burstRemainder,true);
  const restore=patch=>mod.normalizeState({...structuredClone(f.state),reconciliationHold:{...r,...patch}}).reconciliationHold;
  assert.equal(restore({}).burstRemainder,true);
  for(const change of [{dispatchAttempt:1},{retryCount:1},{queueCheckOnly:true},{emptyTargetedRecoveryPending:false},
    {notificationLookbackMs:1},{notificationWindowStartedAt:r.notificationWindowStartedAt-1},
    {notificationWindowEndedAt:r.notificationWindowEndedAt+1},{burstRemainder:undefined}])
    assert.equal(restore(change).burstRemainder,undefined);
});
test('an overlapping burst leaves an actual failure protected when the queued notification is released',async()=>{
  const f=fixture(),rows=Array.from({length:6},(_,i)=>row(i+1,start-10000+i*1000));
  f.replies.push(rows,rows.slice(3),[row(7,start+35000)]);
  await f.accept('first');await f.wake();
  const held=f.state.reconciliationHold;
  const protectedRange={...held.scope,createdFrom:iso(start-32000),createdTo:iso(start-16000)};
  f.seed({needsAttentionScopes:[protectedRange],needsAttentionScope:protectedRange,candidateAttentionFenceActive:true});
  f.at(start+30000);await f.accept('more');
  f.at(start+51000);await f.engine.reportResult({status:'complete',triggerId:f.calls[0][0],attempt:1});
  assert.equal((await f.wake()).status,'accepted');
  assert.equal(f.calls[1][0],held.triggerId);
  assert.deepEqual(f.calls[1][1],held.scope);
  f.at(start+91000);await f.engine.reportResult({status:'complete',triggerId:f.calls[1][0],attempt:1});
  assert.equal((await f.wake()).status,'accepted');
  assert(f.calls[2][1].createdFrom>=protectedRange.createdTo);
  assert.deepEqual(f.state.needsAttentionScopes,[protectedRange]);
  assert(mod.scopeOverlapsAttention(f.state,f.config,protectedRange));
});
test('waiting ordinary mail cannot get an early dispatch or take the place of an older retry',()=>{
  for(const mode of ['throttle','earlier retry','overlap','unavailable','lifecycle','disabled','cooldown']){
    const f=fixture(mode==='disabled'?{burstLimit:0}:{}),s=f.state;
    Object.assign(s,{queuedPending:true,queuedReason:'new_message',queuedDueAt:start+16000,
      queuedNotificationWindowStartedAt:start,queuedNotificationWindowEndedAt:start+47000,
      queuedNotificationLookbackMs:60000,queuedLastNotificationAt:start,queuedDebounceWindowStartedAt:start});
    if(mode==='throttle')s.sharedRateLimitUntil=start+50000;
    if(mode==='earlier retry')mod.retainRetry(s,hold(1,5000));
    if(mode==='overlap'){
      s.needsAttentionScope={mode:'new-email-tickets',source:'EMAIL',createdFrom:iso(start-30000),createdTo:iso(start+8000)};
      s.needsAttentionScopes=[s.needsAttentionScope];s.candidateAttentionFenceActive=true;
    }
    if(mode==='unavailable')s.queuedUnavailableRetryCount=1;
    if(mode==='lifecycle')s.queuedLifecycleRecoveryRequested=true;
    if(mode==='cooldown')s.cooldownUntil=start+50000;
    const next=f.engine.finishCurrent(s,start);
    if(mode==='cooldown'){
      assert(s.pending&&!s.queuedPending);
      assert.equal(next,start+50000);
    }else{
      assert(!s.pending&&s.queuedPending,mode);
      if(mode==='earlier retry')assert.equal(next,start+5000);
      if(mode==='throttle')assert.equal(next,start+50000);
    }
    assert.equal(f.calls.length,0);
  }
});
for (const settleDelay of [0,190000]) test('80 rolling renewals dispatch once in threes or fewer with settlement delay '+settleDelay,async()=>{
  // A pending handoff can leave earlier items visible for more than one
  // subsequent dispatch. Advance the clock separately for settlement.
  const settling=new Map();
  let filtered=0;
  const f=fixture();
  const rows=Array.from({length:80},(_,i)=>row(i+1,start+6000+
    Math.floor(i/4)*125000+[0,5500,17000,28000][i%4]));
  const arrivals=rows.map((r,i)=>r.created+(i%2?4000:-6000));
  const open=new Set(rows.map(r=>r.id)),sent=new Set();
  const visible=()=>rows.filter(r=>open.has(r.id)&&r.created<=f.now);
  f.config.queueReader={fetch:async req=>new URL(req.url).pathname==='/queue'?
    Response.json({status:'complete',rows:visible().reverse()}):
    Response.json({status:'complete',marker:'absent',noNotes:true})};
  f.engine.deps.agent.getRunDiagnostics=async()=>({status:'in_progress',httpStatus:200});
  let incoming=0,run=null,steps=0;
  for(;steps<600;steps++){
    const next=Math.min(arrivals[incoming]??Infinity,run?.end??Infinity,f.alarms.at(-1)??Infinity,...settling.values());
    if(!Number.isFinite(next))break;
    f.at(Math.max(next,f.now));
    if ([...settling.values()].includes(next)) {
      for (const [id,at] of settling) if (at===next) {assert(open.delete(id));settling.delete(id);}
    }else if(next===arrivals[incoming]){
      await f.accept('arrival-'+(++incoming));
    }else if(run&&next===run.end){
      const members=run.tickets.map(t=>t.number);
      for(const ticket of run.tickets) {
        if (settleDelay) settling.set(ticket.id,f.now+settleDelay);
        else assert(open.delete(ticket.id));
      }
      const ack=await f.engine.reportResult({status:'complete',triggerId:run.id,attempt:1,...(settleDelay?{metadata:{
        failureStage:'operation_continuation',operationId:mod.subsetOperationId(run.id,members),
        ticketsConsidered:members.length,ticketsCompleted:0,ticketsDeferred:members.length,
        operationStatus:{state:'Rescheduled',continuationRequired:true,pendingCount:members.length,
          partialWriteCount:1,ambiguousWriteCount:0,ticketNumbers:members}}}:{})});
      assert.equal(ack.status,'complete');
      run=null;
    }else{
      f.alarms.length=0;
      const before=f.calls.length;
      await f.wake(f.now);
      if(f.calls.length===before)continue;
      assert.equal(run,null,'overlapping Agent starts');
      assert.equal(f.calls.length,before+1);
      const [id,scope,attempt]=f.calls.at(-1);
      const observed=visible().filter(r=>iso(r.created)>=scope.createdFrom&&iso(r.created)<scope.createdTo);
      const frozen=freeze(f,observed);
      filtered+=frozen.excludedTicketNumbers.length;
      const tickets=observed.filter(r=>frozen.ticketNumbers.includes(r.number));
      assert(admit(f,id,frozen.ticketNumbers).allowed);
      assert.equal(attempt,1);
      assert(tickets.length>0&&tickets.length<=3,'unexpected window size '+tickets.length);
      for(const ticket of tickets){
        assert(!sent.has(ticket.id));sent.add(ticket.id);
      }
      run={id,tickets,end:f.now+[121000,117000,138000,122000][before%4]};
    }
  }
  assert(steps<600);
  assert.equal(incoming,80);
  assert.equal(run,null);
  assert.equal(sent.size,80);
  assert.equal(open.size,0);
  if (settleDelay) assert(filtered>0);
  assert.equal(f.state.attentionBlockedWindow,null);
  assert(!f.state.pending&&!f.state.queuedPending&&!mod.heldRetries(f.state).length);
  assert.equal(f.state.needsAttentionCount,0);
});
test('a retained interval that staff cleared stays empty without lookback or a start',async()=>{
  const f=fixture(),rows=Array.from({length:7},(_,i)=>row(i+1,start-40000+i*1000));
  f.replies.push(rows,rows.slice(0,3));
  await f.accept('one');await f.wake();
  const after=f.state.reconciliationHold.scope;
  await f.engine.reportResult({status:'complete',triggerId:f.calls[0][0],attempt:1});
  assert.equal((await f.wake()).status,'complete');
  assert.equal(f.calls.length,1);
  assert.equal(f.state.reconciliationHold,null);
  assert.equal(f.state.dispatchHistory.find(e=>e.event==='queue_check_empty').scopeCreatedFrom,after.createdFrom);
});
test('never split a previously started or ambiguous scope, a protected scope or a replay',()=>{
  const f=fixture(),rows=Array.from({length:6},(_,i)=>row(i+1,start-8000+i));
  const scope={mode:'new-email-tickets',source:'EMAIL',createdFrom:iso(start-10000),createdTo:iso(start)};
  const id='triage-2-00000000-0000-4000-8000-000000000002';
  for(const patch of [{dispatchAttempt:1},{retryCount:1},{acceptedRunLeaseUnknown:true},
    {pendingTicketOutcomes:[{}]},{runWriteLeases:[{triggerId:id}]},{pendingDispatchWaitReason:'unavailable_retry'},
    {pendingTriggerScope:{...scope,targetTicketNumbers:['101']}},{pendingTriggerScope:{...scope,replayOfEventId:3}},
    {needsAttentionScope:scope,needsAttentionScopes:[scope],candidateAttentionFenceActive:true},
    {reconciliationHold:{scope,triggerId:'other'}},
    {reconciliationHold:{scope:{...scope,createdTo:scope.createdFrom,createdFrom:iso(start-20000)}},
      reconciliationBacklog:Array(7).fill({scope})}]){
    const s={...mod.createInitialState(),triggerSequence:2,pending:true,pendingTriggerScope:scope,
      pendingTriggerId:id,pendingNotificationWindowStartedAt:start-5000,...patch};
    const before=structuredClone(s);
    assert.equal(mod.partitionFreshEmail(s,f.config,s.pendingTriggerScope,rows,start),false);
    assert.deepEqual(s,before);
  }
});
test('identical timestamps are never split, even if one millisecond is oversized',async()=>{
  for(const [times,cut] of [[[1,2,3,3,4],3],[[1,1,1,1,2],2],[[1,1,1,1],null]]){
    const f=fixture();
    f.replies.push(times.map((ms,i)=>row(i+1,start+ms)));
    await f.accept('ties');await f.wake();
    assert.equal(f.calls.length,1);
    assert.equal(f.calls[0][1].createdTo,iso(start+(cut??16000)));
    assert.equal(f.state.reconciliationHold?.scope.createdFrom,cut?iso(start+cut):undefined);
  }
});
test('large unchanged missing queue retains both checks and returns to normal without extra agent calls',async()=>{
  const f=fixture(),rows=Array.from({length:71},(_,i)=>row(i+1,start-3600000+i));
  let last;
  for(let i=0;i<48;i++){
    f.replies.push(rows,...Array(i>=46?2:3).fill({status:'complete',marker:'absent',noNotes:true}));
    last=await mod.reviewQueue(f.config,last,start+i*minute);
    assert(last.noteReads<=3);
    if(i<46)assert(last.due<=last.at+minute);
  }
  assert.equal(last.status,'complete');assert.equal(last.missing,71);assert.equal(last.unchecked,0);
  assert.equal(last.due,last.at+5*minute);
  assert.equal(f.calls.length,0);
  assert.equal(f.paths.filter(s=>s.startsWith('/marker/')).length,142);
  f.replies.push(rows);
  const cached=await mod.reviewQueue(f.config,last,last.at+5*minute);
  assert.equal(cached.cachedMissing,71);
  assert.equal(cached.noteReads,0);
});
test('an incomplete or throttled burst review never shortens the original retry delay',async()=>{
  const f=fixture(),rows=Array.from({length:13},(_,i)=>row(i+1,start-900000+i));
  for(const response of [new Error('failed'),new Response(null,{status:429,headers:{'Retry-After':'780'}})]){
    f.replies.push(rows,'absent','absent',response);
    const r=await mod.reviewQueue(f.config,null,start);
    assert.equal(r.budgetOnly,false);
    assert(r.due>=start+(response.status===429?780000:300000));
    assert.equal(mod.scheduleQueueRecovery(f.state,f.config,r,start),false);
  }
});
const untouched = (i=1, age=844000) => ({...row(i,start-age), untouched:true});
const clear = {status:'complete',marker:'absent',noNotes:true};
const protocol = 'triage-query-partition-v1';
const queryId='00000000-0000-4000-8000-000000000111';
function freeze(f,rows) {
  const lease=f.state.runWriteLeases.at(-1);
  Object.assign(lease,{startGuardProtocol:'triage-run-start-v1',mcpWorkStartedAt:f.now});
  return mod.freezeQueryPartition(f.state,lease,{invocationId:queryId,partitionProtocol:protocol,
    ticketNumbers:rows.map(t=>t.number),candidates:rows.map(({number,id,created})=>({number,id,created}))});
}
function admit(f,triggerId,ids) {
  return mod.checkRunWriteLease(f.state,f.config,{triggerId,attempt:1,expectedTicketNumbers:ids,
    operationReference:{operationId:mod.subsetOperationId(triggerId,ids),ownerHash:'1234abcd'}},f.now);
}
test('an operation continues after the callback while all three new tickets get their own first pass',async()=>{
  const f=fixture(), busy=row(1,start-5000), fresh=[row(2,start+18000),row(3,start+29000),row(4,start+72000)];
  f.replies.push([busy],[busy,...fresh]);
  await f.accept('first');await f.wake();
  const first=f.calls[0][0];
  freeze(f,[busy]);
  assert(admit(f,first,[busy.number]).allowed);
  f.at(start+20000);await f.accept('second');
  f.at(start+70000);await f.accept('third');
  f.at(start+125000);
  await f.engine.reportResult({status:'complete',triggerId:first,attempt:1,metadata:{failureStage:'operation_continuation',
    ticketsConsidered:1,ticketsCompleted:0,ticketsDeferred:1,operationId:mod.subsetOperationId(first,[busy.number]),
    operationStatus:{state:'Running',continuationRequired:true,pendingCount:1,failedCount:0,partialWriteCount:1,ambiguousWriteCount:0,
      humanReconciliationRequired:false,ticketNumbers:[busy.number]}}});
  f.seed(mod.normalizeState(JSON.parse(JSON.stringify(f.state))));
  assert.equal((await f.wake()).status,'accepted');
  const second=f.calls[1][0], rows=[...fresh,busy], numbers=fresh.map(t=>t.number);
  assert.equal(f.state.reconciliationHold,null);
  assert(!f.state.dispatchHistory.some(e=>e.event==='queue_check_split'));
  assert.deepEqual(freeze(f,rows),{observed:true,partitionProtocol:protocol,invocationId:queryId,
    ticketNumbers:numbers,excludedTicketNumbers:[busy.number]});
  assert.deepEqual(freeze(f,fresh).ticketNumbers,numbers,'the prior operation may finish between reads');
  assert.equal(freeze(f,[...fresh,row(5,start+71000)]),null,'no late widening');
  assert.equal(freeze(f,[{...fresh[0],id:'5001'},...fresh.slice(1)]),null,'no identity changes');
  assert(!admit(f,second,[busy.number]).allowed);
  assert(admit(f,second,numbers).allowed);
  assert(admit(f,first,[busy.number]).allowed);
  assert.equal(f.calls.length,2);
});
test('a repeat notification for an owned item uses the ingestion check without another Agent',async()=>{
  const f=fixture(), t=row();
  f.seed({runWriteLeases:[{triggerId:'previous',attempt:1,issuedAt:start-3000,expiresAt:start+200000,
    revokedAt:null,authorizedItems:[t.number]}]});
  f.replies.push([t],[t]);await f.accept('repeat');await f.wake();await f.wake();
  assert.equal(f.calls.length,0);
  assert.deepEqual(f.paths,['/queue','/queue']);
});
async function mixedValidation(change=()=>{}) {
  const f=fixture(), rows=[untouched(1,51000),untouched(2,27000),untouched(3,15000)];
  f.replies.push(rows);
  await f.accept('mixed');await f.wake();
  const {ticketNumbers}=freeze(f,rows), lease=f.state.runWriteLeases[0];
  lease.nonReadWorkObserved=true;
  lease.preparationObservation={invocationId:preparationId,state:'unavailable',ticketNumbers,
    partition:{protocol,eligible:rows.slice(0,2).map(({number,id,updated})=>({number,id,updated})),blocked:['103']}};
  const metadata={failureStage:'triage_apply',ticketsConsidered:3,ticketsCompleted:0,ticketsDeferred:3,
    ticketOutcomes:ticketNumbers.map((ticketNumber,i)=>({ticketNumber,outcome:i===2?'deferred':'not_attempted',
      stage:'triage_apply',reasonCode:'validation'})),
    failureDiagnostics:[{stage:'triage_apply',errorType:'validation',errorCode:'plan_validation_failed'}]};
  change(lease,metadata,f);
  f.at(start+90000);
  const result=await f.engine.reportResult({triggerId:lease.triggerId,attempt:1,status:'terminal_failure',metadata});
  f.seed(mod.normalizeState(JSON.parse(JSON.stringify(f.state))));
  f.at(start+12*minute);
  f.replies.push(rows,clear,clear,clear);
  const review=await mod.reviewQueue(f.config,null,f.now);
  return {f,rows,review,result};
}
test('a partial validation with missing timing admits only proven untouched members, once each, after fresh checks',async()=>{
  const {f,rows,review,result}=await mixedValidation();
  assert.equal(result.status,'terminal_failure');
  const failed=f.state.runWriteLeases[0];
  assert.deepEqual(failed.validationRecovery?.eligible,['101','102']);
  assert.equal(failed.revokedAt,start+90000);
  assert.equal(f.state.lastResultReport.metadata.mcpExecution,undefined);
  assert(f.state.dispatchHistory.some(e=>e.event==='batch_failed' && e.failureDiagnostics.some(d=>d.errorCode==='mcp_execution_missing')));
  assert.deepEqual(f.state.dispatchHistory.find(e=>e.event==='batch_failed').failureDiagnostics
    .filter(d=>d.errorCode==='validated_without_apply').map(d=>d.itemKey),['101','102']);
  assert(!admit(f,failed.triggerId,['101']).allowed);
  assert(mod.scopeOverlapsAttention(f.state,f.config,failed.scope));
  assert(mod.scopeOverlapsAttention(f.state,f.config,mod.recoveryScope(rows[2])));
  for (const row of rows.slice(0,2)) {
    const current={...review,at:f.now};
    assert(mod.scheduleQueueRecovery(f.state,f.config,current,f.now));
    assert.deepEqual(f.state.pendingTriggerScope,mod.recoveryScope(row));
    f.seed(mod.normalizeState(JSON.parse(JSON.stringify(f.state))));
    f.replies.push(rows,clear);
    assert.equal((await f.wake(f.now)).status,'accepted');
    assert.deepEqual(f.calls.at(-1)[1],mod.recoveryScope(row));
    const run=f.calls.at(-1)[0];
    freeze(f,[row]);
    await f.engine.reportResult({triggerId:run,attempt:1,status:'complete'});
    f.at(f.now+5*minute);
  }
  assert.equal(f.calls.length,3);
  assert.equal(f.state.emailRecoveryClaims.length,2);
  assert(!mod.scheduleQueueRecovery(f.state,f.config,{...review,at:f.now},f.now));
  assert(mod.scopeOverlapsAttention(f.state,f.config,failed.scope));
});
test('authoritative partial preparation also isolates a validation failure with intact telemetry',async()=>{
  const {f,review}=await mixedValidation((_,m)=>{m.mcpExecution={toolName:'superops_tickets_prepare_triage_plan',invocationId:preparationId}});
  assert.equal(f.state.pending,false);
  assert(mod.scheduleQueueRecovery(f.state,f.config,review,f.now));
});
test('a validation grant cannot pass any other fence, changed revision or prior activity',async()=>{
  const {f,review,rows}=await mixedValidation();
  const [t]=rows, scope=mod.recoveryScope(t);
  const eligible=(s=f.state,row=t)=>mod.recoveryEligible(s,f.config,row,rows,f.now);
  assert(eligible());
  assert(!eligible(f.state,{...t,id:'90091'}));
  assert(!eligible(f.state,{...t,untouched:false}));
  assert(!eligible(f.state,{...t,updated:t.updated+1000}));
  assert(!eligible({...f.state,needsAttentionScopes:[...f.state.needsAttentionScopes,scope]}));
  assert(!eligible({...f.state,runWriteLeases:[...f.state.runWriteLeases,
    {scope,queryCompleted:true,queryTicketNumbers:[t.number],authorizedItems:[]}]}));
  assert(mod.scheduleQueueRecovery(f.state,f.config,review,f.now));
  f.replies.push(rows,'present');
  assert.equal((await f.wake(f.now)).status,'complete');
  assert.equal(f.calls.length,1);
});
for (const [risk,change] of Object.entries({
  intent:l=>l.applyIntentObserved=true, write:l=>l.writeCheckObserved=true, authorized:l=>l.authorizedItems.push('101'),
  unsettled:l=>l.intentUnsettled=true, priorOperation:l=>l.operationReferences=[{operationId:l.triggerId}],
  work:l=>l.assessmentOnly=false, noGuard:l=>delete l.startGuardProtocol, lost:l=>delete l.preparationObservation,
  pending:l=>l.pendingRead={}, revoked:l=>l.revokedAt=start, unsafe:l=>l.rejectedCallbackUnsafe=true,
  incomplete:l=>l.preparationObservation.state='in_progress', untrusted:l=>delete l.preparationObservation.partition,
  duplicate:l=>l.preparationObservation.partition.blocked=['101'],
  wrongId:l=>l.preparationObservation.partition.eligible[0].id='99999',
  mismatch:(_,m)=>m.mcpExecution={toolName:'superops_tickets_prepare_triage_plan',invocationId:queryId},
  writeCount:(_,m)=>m.mcpExecution={toolName:'superops_tickets_prepare_triage_plan',invocationId:preparationId,requestsByType:{write:1}},
  writeTrace:(_,m)=>m.mcpExecution={toolName:'superops_tickets_prepare_triage_plan',invocationId:preparationId,requestTrace:[{operationType:'mutation'}]},
  denial:(_,m)=>m.failureDiagnostics.push({stage:'triage_apply',errorType:'risk_gate',errorCode:'unacceptable_risk'}),
  missingOutcome:(_,m)=>m.ticketOutcomes.pop(), unknown:(_,m)=>m.ticketOutcomes[1].reasonCode='unknown',
  missingCode:(_,m)=>m.failureDiagnostics=[], ambiguous:(_,m)=>m.ticketOutcomes[0].outcome='failed'
})) test('mixed validation stays protected for '+risk,async()=>{
  const {f,review}=await mixedValidation(change);
  assert.equal(f.state.runWriteLeases[0].validationRecovery,undefined);
  assert(!mod.scheduleQueueRecovery(f.state,f.config,review,f.now));
  assert.equal(f.state.pending,false,'no whole-batch retries');
});
async function reviewOne(f,t=untouched(),proof=clear) {
  f.replies.push([t],proof);
  return mod.reviewQueue(f.config,null,start);
}
test('late arrival with a 14m04 ticket offset narrows to the exact unhandled millisecond',async()=>{
  const f=fixture(),t=untouched(),first=row(2,t.created-19000);
  f.seed({runWriteLeases:[{triggerId:'older',attempt:1,issuedAt:start-840000,expiresAt:start-540000,
    revokedAt:null,authorizedItems:[first.number],queryCompleted:true,queryTicketNumbers:[first.number],
    scope:{mode:'new-email-tickets',source:'EMAIL',createdFrom:iso(first.created-60000),createdTo:iso(t.created+1149)}}]});
  f.replies.push([first,t],[first,t],clear);
  await f.accept('late');await f.wake();
  assert.equal(f.calls.length,0);
  assert.equal((await f.wake()).status,'accepted');
  assert.equal(f.calls.length,1);
  const [id,scope,attempt]=f.calls[0];
  assert.equal(attempt,1);
  assert.deepEqual(scope,mod.recoveryScope(t));
  assert.equal(Date.parse(scope.createdTo)-Date.parse(scope.createdFrom),1);
  assert.deepEqual(mod.normalizedTriageRunScope(scope),scope);
  assert.deepEqual(f.paths,['/queue','/queue','/marker/'+t.id]);
  assert(f.state.dispatchHistory.some(e=>e.event==='delayed_email_recovery_scheduled'));
  assert.equal(f.state.emailRecoveryClaims.length,1);
  assert.equal(f.state.runWriteLeases.at(-1).scope.recoveryTicketId,t.id);
  const input=mod.buildAgentInput(id,scope,attempt,true);
  assert.match(input,/SINGLE MISSED EMAIL: only handle #101/);
  assert(!input.includes('MANUAL SINGLE-TICKET REPLAY'));
  assert(!input.includes('#102'));
  assert(!JSON.stringify(mod.safeCoordinatorStatus(f.state,f.now)).includes('recoveryTicketId'));
});
test('expanded search is limited to 30 minutes, requires affirmative untouched and no-notes proof',async()=>{
  for(const [t,proof,count] of [
    [untouched(1,30*minute),clear,1],[untouched(1,30*minute+1),clear,0],
    [row(1,start-844000),clear,0],[{...untouched(),updated:start-1},clear,0],
    [untouched(),'present',0],[untouched(),'absent',0],[untouched(),new Error('unavailable'),0],
    [untouched(),{status:'partial',noNotes:true},0],[untouched(),{...clear,marker:'present'},0]
  ]){
    const f=fixture();f.replies.push([],[t],proof);await f.accept('late');await f.wake();await f.wake();
    assert.equal(f.calls.length,count);
    assert.equal(f.state.emailRecoveryClaims?.length??0,count);
    if(!count)assert.ok(!f.state.pending);
  }
});
test('fresh work keeps the existing fast path even with an older missing email',async()=>{
  const f=fixture();
  f.replies.push([untouched(),row(2)]);await f.accept('fresh');await f.wake();
  assert.equal(f.calls.length,1);
  assert.equal(f.calls[0][1].createdFrom,iso(start-minute));
  assert.equal(f.calls[0][1].targetTicketNumbers,undefined);
  assert.deepEqual(f.paths,['/queue']);
});
test('queue review can claim one untouched older email even when a notification never arrived',async()=>{
  const f=fixture(), t=untouched(1,51*3600000), second=untouched(2,14*minute);
  f.replies.push([second,t],clear,clear);
  const review=await mod.reviewQueue(f.config,null,start);
  assert.equal(review.missing,2);
  assert.equal(mod.scheduleQueueRecovery(f.state,f.config,review,start),true);
  assert.equal(mod.scheduleQueueRecovery(f.state,f.config,review,start),false);
  assert.deepEqual(f.state.pendingTriggerScope,mod.recoveryScope(t));
  f.replies.push([second,t],clear);
  assert.equal((await f.wake(start)).status,'accepted');
  assert.equal(f.calls.length,1);
  assert.deepEqual(f.paths,['/queue','/marker/'+t.id,'/marker/'+second.id,'/queue','/marker/'+t.id]);
  const beforePost=f.checkpoints.find(s=>s.emailRecoveryClaims?.length);
  assert(beforePost.dispatchHistory.some(e=>e.event==='dispatch_started'));
  assert.equal(beforePost.runWriteLeases.length,0);
  const restart=fixture();restart.seed(mod.normalizeState(beforePost));
  await restart.wake(start+10);
  assert.equal(restart.calls.length,0);
  assert.equal(restart.state.needsAttentionCount,1);
  const restored=mod.normalizeState({...mod.createInitialState(),emailRecoveryClaims:f.state.emailRecoveryClaims});
  assert.equal(mod.scheduleQueueRecovery(restored,f.config,review,start),true);
  assert.deepEqual(restored.pendingTriggerScope,mod.recoveryScope(second));
});
test('never launch from an incomplete review, modified record, existing activity or expired scope',async()=>{
  for(const [t,proof] of [[untouched(1,600000-1),clear],[untouched(1,72*3600000+1),clear],
    [untouched(),'present'],[untouched(),'absent'],[untouched(),'unknown'],[untouched(),new Error('offline')],
    [{...untouched(),updated:null},clear],[{...untouched(),updated:start},clear],[{...untouched(),untouched:false},clear]]){
    const f=fixture(), review=await reviewOne(f,t,proof);
    assert.equal(mod.scheduleQueueRecovery(f.state,f.config,review,start),false);
    assert(!f.state.pending);
  }
  const f=fixture(), t=untouched(), review=await reviewOne(f,t);
  const lease={scope:mod.recoveryScope(t),authorizedItems:[]};
  for(const extra of [{pending:true},{queuedPending:true},{sharedRateLimitUntil:start+1},{lifecycleRecoveryRequested:true},
    {needsAttentionScopes:[mod.recoveryScope(t)]},{unavailableRetryWindow:{scope:mod.recoveryScope(t)}},
    {runWriteLeases:[{...lease,scope:{...lease.scope,targetTicketNumbers:undefined}}]},
    {runWriteLeases:[{authorizedItems:[t.number],queryCompleted:true,queryTicketNumbers:[]}]},
    {runWriteLeases:[{authorizedItems:[],queryCompleted:true,queryTicketNumbers:[t.number]}]},
    {emailRecoveryClaims:[{id:t.id,number:t.number,created:t.created}]},
    {emailRecoveryClaims:Array.from({length:256},(_,k)=>({...row(k+2)}))}])
    assert.equal(mod.scheduleQueueRecovery({...f.state,...extra},f.config,review,start),false);
  for(const flag of ['enabled','queueRecoveryEnabled','queueCheckEnabled','queueReviewEnabled','resultCallbackEnabled',
    'startupRecoveryEnabled','runLeaseExpiryEnabled','fastTargetedModeEnabled','reconciliationEligibilitySeparationEnabled'])
    assert.equal(mod.scheduleQueueRecovery(f.state,{...f.config,[flag]:false},review,start),false);
  assert.equal(mod.scheduleQueueRecovery(f.state,f.config,{...review,status:'partial'},start),false);
  assert.equal(mod.scheduleQueueRecovery(f.state,f.config,review,start+30001),false);
  assert.equal(mod.scheduleQueueRecovery(f.state,f.config,{...review,cache:[...review.cache,untouched(2)]},start),false);
});
test('recheck immediately before dispatch protects staff pickup, a note, same-time collision, stale identity and failed reads',async()=>{
  const t=untouched();
  for(const replies of [[[]],[[t,untouched(2)]],[[{...t,number:'898'}]],[[{...t,updated:start}]],
    [[{...t,untouched:false}]],[[{...t,id:'10004'}]],[[t],'present'],[[t],'absent'],[[t],new Error('offline')],
    [{status:'partial',rows:[]}],[new Response('',{status:429,headers:{'Retry-After':'120'}})]]){
    const f=fixture(), review=await reviewOne(f,t);
    assert(mod.scheduleQueueRecovery(f.state,f.config,review,start));
    f.replies.push(...replies);await f.wake(start);
    assert.equal(f.calls.length,0);
    assert.equal(f.state.emailRecoveryClaims,undefined);
    assert(f.state.dispatchHistory.some(e=>e.event==='queue_recovery_stopped'));
    assert(!f.state.pending);
    if(replies[0]?.status===429)assert.equal(f.state.sharedRateLimitUntil,start+120000);
  }
});
test('recovery lease checks the actual query, live identity, untouched revision and server leave-only evidence',async()=>{
  const t=untouched(), f=fixture(), review=await reviewOne(f,t);
  assert(mod.scheduleQueueRecovery(f.state,f.config,review,start));
  f.replies.push([t],clear);
  await f.wake(start);
  const triggerId=f.calls[0][0],lease=f.state.runWriteLeases[0];
  const input={triggerId,attempt:1,expectedTicketNumbers:[t.number],
    operationReference:{operationId:mod.subsetOperationId(triggerId,[t.number]),ownerHash:'1234abcd'}};
  const allowed=body=>mod.checkRunWriteLease(f.state,f.config,body,f.now+10).allowed;
  assert(!allowed(input));
  Object.assign(lease,{queryCompleted:true,queryTicketNumbers:[t.number,'102']});
  assert(!allowed(input));
  lease.queryTicketNumbers=[t.number];
  assert(!allowed({...input,expectedTicketNumbers:['102']}));
  assert(allowed(input));
  const proof={ticketId:t.id,updatedTime:iso(t.created)};
  const write={...input,itemKey:t.number,ticketSource:'EMAIL',ticketCreatedTime:iso(t.created),recoveryProof:proof};
  for(const change of [{itemKey:'102'},{ticketSource:'CHAT'},{ticketCreatedTime:iso(t.created+1)},
    {recoveryProof:undefined},{recoveryProof:{...proof,ticketId:'10002'}},{recoveryProof:{...proof,updatedTime:iso(start)}}])
    assert(!allowed({...write,...change}));
  assert.equal(lease.authorizedItems.length,0);
  assert(allowed(write));
  assert(allowed({...write,recoveryProof:{...proof,updatedTime:iso(start)}}));
  assert(!allowed({...write,recoveryProof:undefined}));
  assert(allowed({...input,itemKey:t.number}));
});
test('single-ticket recovery accepts a canonical exact-minute timestamp and only that revision',async()=>{
  const t=untouched(1,15*minute), f=fixture(), review=await reviewOne(f,t);
  assert(mod.scheduleQueueRecovery(f.state,f.config,review,start));
  f.replies.push([t],clear);await f.wake(start);
  const triggerId=f.calls[0][0],timestamp=iso(t.created).slice(0,16);
  freeze(f,[t]);
  assert(admit(f,triggerId,[t.number]).allowed);
  const check=updatedTime=>mod.checkRunWriteLease(f.state,f.config,{triggerId,attempt:1,itemKey:t.number,
    ticketSource:'EMAIL',ticketCreatedTime:timestamp,recoveryProof:{ticketId:t.id,updatedTime},
    operationReference:{operationId:mod.subsetOperationId(triggerId,[t.number]),ownerHash:'1234abcd'}},start+1).allowed;
  assert(!check(timestamp+':01'));
  assert(check(timestamp));
});
test('persistent missing notes remain visible with bounded reads and expire on revision changes',async()=>{
  const f=fixture(), t=untouched(), rows=[t];
  let review;
  for(let i=0;i<=12;i++){
    f.replies.push(rows);
    if(i<2)f.replies.push(clear);
    review=await mod.reviewQueue(f.config,review,start+i*5*minute);
    assert.equal(review.missing,1);
    assert.equal(review.status,'complete');
    assert.equal(review.noteReads,i<2?1:0);
    assert.equal(review.cachedMissing,i<2?0:1);
  }
  assert.equal(f.paths.filter(s=>s.startsWith('/marker/')).length,2);
  f.replies.push(rows,clear);
  const expired=await mod.reviewQueue(f.config,review,start+65*minute);
  assert.equal(expired.noteReads,1);
  f.replies.push([{...t,updated:start+66*minute,untouched:false}],'present');
  const changed=await mod.reviewQueue(f.config,expired,start+70*minute);
  assert.equal(changed.noteReads,1);
  assert.equal(changed.missing,0);
  assert.equal(changed.reused,0);
});
test('a large list can admit a proven miss within the note budget, but a real read failure defers work',async()=>{
  for(const last of ['present',new Error('failed')]){
    const f=fixture(), entries=Array.from({length:45},(_,i)=>untouched(5+i,11*minute+i*1000));
    f.replies.push(entries,clear,'present',last);
    const review=await mod.reviewQueue(f.config,null,start);
    assert.equal(review.status,'partial');
    assert.equal(review.noteReads,3);
    assert.equal(review.budgetOnly,last==='present');
    assert.equal(mod.scheduleQueueRecovery(f.state,f.config,review,start),last==='present');
    assert.equal(mod.recoverySummary(f.state,f.config,review,start),last==='present'?'in_progress':'unchecked');
  }
});
test('an unrelated busy run, ambiguous operation or prior claim never produces an extra catch-up',async()=>{
  const f=fixture(), t=untouched(), review=await reviewOne(f,t);
  const state=f.state;
  const explain=patch=>mod.recoverySummary({...state,...patch},f.config,review,start);
  assert.equal(explain({}),'awaiting_check');
  assert.equal(explain({pending:true}),'busy');
  assert.equal(explain({emailRecoveryClaims:[t]}),'already_attempted');
  assert.equal(explain({runWriteLeases:[{authorizedItems:[],operationReference:{operationId:'op',ticketNumbers:[t.number]}}]}),'protected');
  assert.equal(explain({needsAttentionScopes:[mod.recoveryScope(t)]}),'protected');
  assert.equal(mod.recoverySummary(state,f.config,{...review,cache:[{...review.cache[0],noNotes:false}]},start),'needs_review');
  assert.equal(mod.recoverySummary(state,f.config,{status:'unavailable'},start),'unavailable');
});
test('an incoming notification while recovery is pending has priority and is not mixed with the recovery',async()=>{
  const f=fixture(),t=untouched(),review=await reviewOne(f,t);
  assert(mod.scheduleQueueRecovery(f.state,f.config,review,start));
  await f.accept('other');
  assert(f.state.queuedPending);
  await f.wake(start);
  assert.equal(f.calls.length,0);
  f.replies.push([t,row(2,start)]);
  await f.wake(start+20000);
  assert.equal(f.calls.length,1);
  assert.equal(f.calls[0][1].recoveryTicketId,undefined);
  assert.equal(f.calls[0][1].createdFrom,iso(start-minute));
});
