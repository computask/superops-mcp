import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const wranglerRequire=createRequire(require.resolve('wrangler/package.json'));
const {Miniflare}=wranglerRequire('miniflare');
const code=readFileSync(new URL('./src/index.js',import.meta.url));
assert.equal(createHash('sha256').update(code).digest('hex'),'f4f3fcd7a4c2b1326e81fcef6ac1e22e7b93b6929d4aa7bf6f03d9b9d3641ed8','Reviewed production module must match the provenance record');
const config=JSON.parse(readFileSync(new URL('./wrangler.jsonc',import.meta.url),'utf8'));
assert.equal(config.name,'support-triage-trigger');
assert.equal(config.no_bundle,true);
assert.equal(config.vars.TRIAGE_TRIGGER_SCOPE_MODE,'new-email-tickets');
assert.equal(config.vars.GRAPH_SUPPORT_MAILBOX_UPN,'supportdesk@computask.co.uk');
assert.equal(config.vars.GRAPH_TASKGROUP_MAILBOX_UPN,'supportdesk@taskgroup.co.uk');
assert.deepEqual(config.triggers.crons,['* * * * *']);
assert.equal(config.vars.TRIAGE_RECONCILIATION_ELIGIBILITY_SEPARATION_ENABLED,'true');
assert.equal(config.vars.TRIAGE_ATTENTION_TAIL_ISOLATION_ENABLED,'true');
assert.equal(config.vars.TRIAGE_QUEUE_CHECK_ENABLED,'true');
assert.equal(config.vars.TRIAGE_BURST_SPLIT_ENABLED,'true');
assert.equal(config.vars.TRIAGE_QUEUE_REVIEW_ENABLED,'true');
assert.equal(config.vars.TRIAGE_QUEUE_RECOVERY_ENABLED,'true');
assert.equal(config.vars.TRIAGE_DELAYED_EMAIL_LOOKBACK_SECONDS,'1800');
assert.deepEqual(config.services,[{binding:'TRIAGE_WRITE_GUARD_SERVICE',service:'superops-mcp'},
  {binding:'TRIAGE_QUEUE_READER',service:'superops-mcp',entrypoint:'TriageQueueReader'}]);
assert.deepEqual(config.durable_objects.bindings,[{name:'TRIAGE_COORDINATOR',class_name:'TriageCoordinator'},
  {name:'SUPEROPS_OPERATION_LEDGER',class_name:'SuperOpsOperationLedger',script_name:'superops-mcp'}]);
assert.deepEqual(config.migrations,[{tag:'v1',new_sqlite_classes:['TriageCoordinator']}]);
assert.equal(config.compatibility_date,'2026-08-14');
assert(!/https:\/\/(?:eu)?api\.superops\.ai/.test(code.toString()));
for(const name of ['GRAPH_CLIENT_ID','GRAPH_CLIENT_SECRET','GRAPH_TENANT_ID','GRAPH_WEBHOOK_CLIENT_STATE','WORKSPACE_AGENT_ACCESS_TOKEN','TRIAGE_HISTORY_RESET_TOKEN','TRIAGE_REPLAY_ADMIN_TOKEN','TRIAGE_CAPTURE_READ_TOKEN']) assert(!(name in config.vars),'Secret must not be committed: '+name);
let outbound=0;
const mf=new Miniflare({modules:true,scriptPath:fileURLToPath(new URL('./src/index.js',import.meta.url)),
  // Pinned Wrangler's local workerd is older than production's preserved date.
  compatibilityDate:'2026-07-01', bindings:{...config.vars,AUTOMATED_TRIAGE_TRIGGER_ENABLED:'false',TRIAGE_REPLAY_ADMIN_TOKEN:'synthetic-replay-admin-token',TRIAGE_CAPTURE_READ_TOKEN:'synthetic-capture-read-token'},
  durableObjects:{TRIAGE_COORDINATOR:{className:'TriageCoordinator',useSQLite:true}},
  outboundService:()=>{outbound++;throw Error('Local test must not make external requests');},
});
try {
  const health=await (await mf.dispatchFetch('http://local/health')).json();
  assert.equal(health.ok,true);assert.equal(health.automatedTriageTriggerEnabled,false);
  assert.equal(health.triageQueueRecoveryEnabled,false);
  assert.equal(health.triageAgentCaptureEnabled,true);
  assert.equal(health.coordinator.mailboxes.primary.lastSweepAt,null);
  assert.equal(health.coordinator.mailboxes.secondary.lastSweepAt,null);
  assert(!JSON.stringify(health).includes('supportdesk@'));
  assert.equal(health.triageAttentionTailIsolationEnabled,true);
  assert.equal(health.triagePendingReadStatusProtocol,'dispatcher-read-status-v1');
  assert.equal(health.triageCompletedQueryCallbackGuardProtocol,'completed-query-callback-v1');
  assert.equal(health.triageTerminalReadRenewalProtocol,'bounded-terminal-read-v1');
  assert.equal(health.triageSubsetOperationProtocol,'triage-subset-operations-v1');
  assert.equal(health.callsSuperOpsDirectly,false);assert.equal(health.consumesEmailBodies,false);
  assert.equal((await mf.dispatchFetch('http://local/admin/history/reset',{method:'POST'})).status,401);
  assert.equal((await mf.dispatchFetch('http://local/admin/replay',{method:'POST'})).status,401);
  assert.equal((await mf.dispatchFetch('http://local/admin/run/recover',{method:'POST'})).status,401);
  assert.equal((await mf.dispatchFetch('http://local/internal/run-lease/check',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/internal/run-query/observe',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/internal/run-work/start',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/internal/run-read-failure/observe',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/internal/admin/failed-read-recovery',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/internal/run-preparation/observe',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/internal/admin/startup-recovery',{method:'POST',body:'{}'})).status,404);
  assert.equal((await mf.dispatchFetch('http://local/admin/run/recover',{method:'POST',headers:{Authorization:'Bearer synthetic-replay-admin-token','Content-Type':'application/json'},body:'{}'})).status,409);
  assert.equal((await mf.dispatchFetch('http://local/admin/replay',{method:'POST',headers:{Authorization:'Bearer wrong-token'},body:'{}'})).status,401);
  assert.equal((await mf.dispatchFetch('http://local/admin/replay',{method:'POST',headers:{Authorization:'Bearer synthetic-replay-admin-token','Content-Type':'application/json'},body:'{}'})).status,400);
  const captureUrl='http://local/admin/agent-capture?triggerId=triage-1-00000000-0000-4000-8000-000000000001&attempt=1';
  assert.equal((await mf.dispatchFetch(captureUrl)).status,401);
  assert.equal((await mf.dispatchFetch(captureUrl,{headers:{Authorization:'Bearer wrong-token'}})).status,401);
  const capture=await mf.dispatchFetch(captureUrl,{headers:{Authorization:'Bearer synthetic-capture-read-token'}});
  assert.equal(capture.status,200);assert.equal(capture.headers.get('Cache-Control'),'no-store, private');
  assert.deepEqual(await capture.json(),{triggerId:'triage-1-00000000-0000-4000-8000-000000000001',attempt:1,retentionDays:7,records:[],captureFailures:[],captureFailureCount:0,presentKinds:[],missingKinds:['agent_input'],optionalKinds:['apply_intent'],complete:false,truncated:true,truncationReason:'requiredCaptureMissing'});
  const sequenceCaptureUrl='http://local/admin/agent-capture?batchSequence=1&attempt=1';
  assert.equal((await mf.dispatchFetch(sequenceCaptureUrl)).status,401);
  assert.equal((await mf.dispatchFetch(sequenceCaptureUrl,{headers:{Authorization:'Bearer wrong-token'}})).status,401);
  const sequenceCapture=await mf.dispatchFetch(sequenceCaptureUrl,{headers:{Authorization:'Bearer synthetic-capture-read-token'}});
  assert.equal(sequenceCapture.status,404);assert.deepEqual(await sequenceCapture.json(),{error:'capture_not_found'});
  assert.equal((await mf.dispatchFetch('http://local/admin/agent-capture?triggerId=triage-1-00000000-0000-4000-8000-000000000001&batchSequence=1&attempt=1',{headers:{Authorization:'Bearer synthetic-capture-read-token'}})).status,400);
  const toolList=await mf.dispatchFetch('http://local/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})});
  assert.deepEqual((await toolList.json()).result.tools.map(tool=>tool.name),['triage_result_report','triage_apply_intent_report']);
  const staleIntent=await mf.dispatchFetch('http://local/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'triage_apply_intent_report',arguments:{triggerId:'triage-1-00000000-0000-4000-8000-000000000001',attempt:1,applyArguments:{expectedCandidateTicketNumbers:['62992'],actions:[]}}}})});
  assert.equal(staleIntent.status,200);assert.equal((await staleIntent.json()).result.isError,true);
  assert.equal((await mf.dispatchFetch('http://local/history?beforeEventId=1')).status,400);
  const history=await mf.dispatchFetch('http://local/history?limit=5');
  assert.equal(history.status,200);assert.deepEqual((await history.json()).events,[]);
  const validation=await mf.dispatchFetch('http://local/graph/notifications?validationToken=synthetic-validation',{method:'POST'});
  assert.equal(validation.status,200);assert.equal(await validation.text(),'synthetic-validation');
  assert.equal(outbound,0);
  console.log('PASS: exact production module, deployment identity, config/secret boundaries, workerd health, history guard, admin auth and Graph validation; zero external calls.');
} finally {await mf.dispose();}

// Run the actual maintenance and webhook handlers with SQLite storage.
// Intercept every outbound request, including the synthetic Graph token request.
const requests = [];
const checks = [];
const inboxRuntime = new Miniflare({
  modules:true, scriptPath:fileURLToPath(new URL('./src/index.js',import.meta.url)),
  compatibilityDate:'2026-07-01',
  bindings:{...config.vars, GRAPH_CLIENT_ID:'synthetic', GRAPH_CLIENT_SECRET:'synthetic',
    GRAPH_TENANT_ID:'synthetic', GRAPH_WEBHOOK_CLIENT_STATE:'synthetic-client-state',
    GRAPH_SUPPORT_MAILBOX_UPN:'desk@example.invalid', GRAPH_TASKGROUP_MAILBOX_UPN:'other@example.invalid',
    GRAPH_API_BASE_URL:'https://graph.example.invalid/v1.0'},
  serviceBindings:{TRIAGE_QUEUE_READER:async request=>{
    assert.equal(request.method,'GET');
    const url=new URL(request.url);
    checks.push(url.pathname);
    assert.equal(url.hostname,'triage.internal');
    if(url.pathname==='/queue')return Response.json({status:'complete',
      rows:[{id:'777111',number:'888222',created:Date.now()-700000,updated:Date.now()-700000}]});
    assert.equal(url.pathname,'/marker/777111');
    return Response.json({status:'complete',marker:'absent'});
  }},
  durableObjects:{TRIAGE_COORDINATOR:{className:'TriageCoordinator',useSQLite:true}},
  outboundService:async request=>{
    const url=new URL(request.url);
    requests.push(request.method+' '+url.hostname);
    if (url.hostname==='login.microsoftonline.com') return Response.json({access_token:'local-only'});
    if (url.hostname!=='graph.example.invalid') return new Response(null,{status:500});
    if (url.pathname.endsWith('/subscriptions')) {
      const data=await request.json();
      return Response.json({id:data.resource.includes('other%40')?'second-local':'first-local',
        resource:data.resource,expirationDateTime:data.expirationDateTime});
    }
    return Response.json({value:[]});
  }
});
try {
  const ns=await inboxRuntime.getDurableObjectNamespace('TRIAGE_COORDINATOR');
  const stub=ns.get(ns.idFromName('supportdesk-global'));
  const maintenance=await (await stub.fetch('https://coordinator.internal/internal/maintenance',{method:'POST'})).json();
  assert.equal(maintenance.subscription.status,'updated');
  assert.equal(maintenance.sweep.status,'updated');
  assert.equal(maintenance.processed.status,'idle');
  const overview=await (await inboxRuntime.dispatchFetch('https://local/health')).json();
  assert.equal(overview.triageQueueReviewEnabled,true);
  assert.equal(overview.coordinator.queueReview?.status,'complete');
  assert.deepEqual(checks,['/queue','/marker/777111']);
  assert.deepEqual(requests,['POST login.microsoftonline.com','POST graph.example.invalid',
    'POST graph.example.invalid','GET graph.example.invalid','GET graph.example.invalid']);
  const webhook=()=>inboxRuntime.dispatchFetch('https://local/graph/notifications',{method:'POST',
    headers:{'content-type':'application/json'},body:JSON.stringify({value:[{
      subscriptionId:'second-local',clientState:'synthetic-client-state',
      changeType:'created',resourceData:{id:'local-message-only'}}]})});
  assert.equal((await (await webhook()).json()).accepted,1);
  assert.equal((await (await webhook()).json()).duplicates,1);
  const {coordinator}=await (await inboxRuntime.dispatchFetch('https://local/health')).json();
  assert.equal(coordinator.queueReview.status,'complete');
  assert.equal(coordinator.queueReview.missing,1);
  assert.equal(coordinator.queueReview.unchecked,0);
  assert(!/777111|888222/.test(JSON.stringify(coordinator.queueReview)));
  const events=await (await inboxRuntime.dispatchFetch('https://local/history?limit=40')).json();
  assert(events.events.some(row=>row.event==='queue_review'&&row.discoveredCount===1));
  assert(!/777111|888222/.test(JSON.stringify(events)));
  assert(coordinator.mailboxes.primary.lastSweepAt && coordinator.mailboxes.secondary.lastSweepAt);
  assert(coordinator.mailboxes.secondary.lastCreatedWebhookAt);
  assert.equal(coordinator.mailboxes.primary.lastCreatedWebhookAt,null);
  assert(!/example\.invalid|second-local|first-local|local-message-only|synthetic-client-state/.test(JSON.stringify(coordinator)));
  assert.equal(requests.length,5);
  await stub.fetch('https://coordinator.internal/internal/maintenance',{method:'POST'});
  assert.deepEqual(checks,['/queue','/marker/777111'],'a second tick must not repeat the five-minute check');
  console.log('PASS: two Inbox subscriptions and sweeps, secondary webhook, redelivery and safe status in workerd.');
} finally {await inboxRuntime.dispose();}

// Prove that an ordinary maintenance request persists the restricted scope,
// the real alarm path rechecks it and only the existing Agent sees the number.
const synthetic={id:'76543211',number:'777888',created:Date.now()-844000,untouched:true};
synthetic.updated=synthetic.created;
const posts=[],reads=[];
const recoveryRuntime=new Miniflare({
  modules:true,scriptPath:fileURLToPath(new URL('./src/index.js',import.meta.url)),
  compatibilityDate:'2026-07-01',
  bindings:{...config.vars,GRAPH_CLIENT_ID:'fixture',GRAPH_CLIENT_SECRET:'fixture',GRAPH_TENANT_ID:'fixture',
    GRAPH_WEBHOOK_CLIENT_STATE:'fixture',GRAPH_SUPPORT_MAILBOX_UPN:'one@example.invalid',
    GRAPH_TASKGROUP_MAILBOX_UPN:'two@example.invalid',GRAPH_API_BASE_URL:'https://graph.example.invalid/v1.0',
    WORKSPACE_AGENT_TRIGGER_URL:'https://agent.example.invalid/trigger',WORKSPACE_AGENT_ACCESS_TOKEN:'fixture'},
  durableObjects:{TRIAGE_COORDINATOR:{className:'TriageCoordinator',useSQLite:true}},
  serviceBindings:{TRIAGE_QUEUE_READER:async req=>{
    const path=new URL(req.url).pathname;
    reads.push(path);
    if(path==='/queue')return Response.json({status:'complete',rows:[synthetic]});
    assert.equal(path,'/marker/'+synthetic.id);
    return Response.json({status:'complete',marker:'absent',noNotes:true});
  }},
  outboundService:async req=>{
    const u=new URL(req.url);
    if(u.hostname==='login.microsoftonline.com')return Response.json({access_token:'local'});
    if(u.hostname==='agent.example.invalid'&&u.pathname==='/trigger'&&req.method==='POST'){
      posts.push((await req.json()).input);
      return Response.json({agent_trigger_run_id:'apirun_mock'},{status:202});
    }
    assert.equal(u.hostname,'graph.example.invalid');
    if(u.pathname.endsWith('/subscriptions')){
      const data=await req.json();
      return Response.json({id:data.resource,resource:data.resource,expirationDateTime:data.expirationDateTime});
    }
    return Response.json({value:[]});
  }
});
try {
  const ns=await recoveryRuntime.getDurableObjectNamespace('TRIAGE_COORDINATOR');
  const stub=ns.get(ns.idFromName('supportdesk-global'));
  const tick=()=>stub.fetch('https://coordinator.internal/internal/maintenance',{method:'POST'});
  assert.equal((await tick()).status,200);
  // Either the alarm or the next maintenance pass can acquire the lock first.
  assert.equal((await tick()).status,200);
  const health=await (await recoveryRuntime.dispatchFetch('https://local/health')).json();
  assert(health.triageQueueRecoveryEnabled);
  assert.equal(health.triageDelayedEmailLookbackMs,1800000);
  assert.equal(posts.length,1);
  assert.match(posts[0],/SINGLE MISSED EMAIL: only handle #777888/);
  assert(posts[0].includes(new Date(synthetic.created+1).toISOString()));
  assert.deepEqual(reads,['/queue','/marker/'+synthetic.id,'/queue','/marker/'+synthetic.id]);
  const history=await (await recoveryRuntime.dispatchFetch('https://local/history?limit=60')).json();
  for (const event of ['queue_recovery_scheduled','dispatch_started','agent_accepted'])
    assert.equal(history.events.filter(x=>x.event===event).length,1,event);
  assert(!JSON.stringify([health.coordinator,history]).includes(synthetic.id));
  assert(!JSON.stringify(health.coordinator.queueReview).includes(synthetic.number));
  console.log('PASS: a synthetic missed email reaches one narrowly scoped, guarded Agent request through real SQLite maintenance.');
} finally {await recoveryRuntime.dispose();}
