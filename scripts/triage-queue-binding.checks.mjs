// Exercise the named service boundary in workerd with a synthetic Dispatcher.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const local=createRequire(require.resolve('wrangler/package.json'));
const {Miniflare,Response}=local('miniflare');
const {build}=local('esbuild');
const result=await build({entryPoints:[fileURLToPath(new URL('../src/worker.ts',import.meta.url))],
  write:false,bundle:true,platform:'node',format:'esm',target:'es2022',external:['cloudflare:*','node:*']});
const calls=[];
const row={ticketId:'1234',displayId:'4567',createdTime:'2026-01-01T12:00:00',status:'New Calls',source:'EMAIL'};
const queue={getTicketList:{tickets:[row],listInfo:{page:1,pageSize:100,hasMore:false,totalCount:1}}};
const notes={getTicketNoteList:[{privacyType:'PRIVATE',content:'TRIAGE SUMMARY<br>Example'}]};
const base={modules:true,compatibilityDate:'2026-07-01'};
const mf=new Miniflare({workers:[
  {...base,name:'reader-test',script:'export default {fetch(r,e){return e.READER.fetch(new Request("https://triage.internal"+new URL(r.url).pathname))}}',
   serviceBindings:{READER:{name:'mcp',entrypoint:'TriageQueueReader'}},outboundService:()=>{throw Error('unexpected external request')}},
  {...base,name:'mcp',compatibilityFlags:['nodejs_compat','global_fetch_strictly_public'],script:result.outputFiles[0].text,
   bindings:{AUTH_MODE:'env',SUPEROPS_SUBDOMAIN:'synthetic',DISPATCHER_TOKEN:'synthetic',MCP_ENABLED:'true'},
   outboundService:async request=>{
     assert.equal(request.url,'https://superops-api-dispatcher.taskgroup.co.uk/graphql');
     const body=await request.json();
     assert.match(body.query,/^query getTicket(List|NoteList)\(/);
     calls.push(body.query);
     return Response.json({data:body.query.startsWith('query getTicketList(')?queue:notes});
   }}
]});
try{
  const list=await mf.dispatchFetch('http://local/queue');
  assert.equal(list.status,200);
  assert.deepEqual(await list.json(),{status:'complete',rows:[{id:'1234',number:'4567',created:Date.parse(row.createdTime+'Z'),updated:null}]});
  assert.deepEqual(await (await mf.dispatchFetch('http://local/marker/1234')).json(),{status:'complete',marker:'present'});
  assert.equal((await mf.dispatchFetch('http://local/anything')).status,404);
  assert.equal(calls.length,2);
  console.log('PASS: private named binding, two synthetic reads, no external calls.');
}finally{await mf.dispose()}
