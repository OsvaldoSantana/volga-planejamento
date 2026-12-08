import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/worker.mjs';

// Local test-only credentials and in-memory D1 contract. No external calls.
const origin='https://report.test';
const password='synthetic-test-password-not-a-secret-123';
const auth='Basic '+btoa('homologacao:'+password);
const records=new Map();
const env={HML_PASSWORD:password,DB:{prepare(sql){let params=[];return {bind(...p){params=p;return this;},async first(){if(sql.includes('SELECT 1'))return {ok:1};return records.get(params[0])||null;},async all(){return {results:[...records.values()].map(({payload,...x})=>x)}},async run(){assert.match(sql,/INSERT INTO reports/);let [id,project,revision,status_date,payload]=params;records.set(id,{id,project,revision,status_date,payload,source:'portal',created_at:'2026-12-08T12:00:00Z'});return {success:true};}}}}};
const send=(path,{authenticated=true,method='GET',headers={},body,envOverride=env}={})=>worker.fetch(new Request(origin+path,{method,headers:{...(authenticated?{Authorization:auth}:{}),...headers},...(body===undefined?{}:{body})}),envOverride);
const report={schema:1,project:'DEMO-API',scope:'Fictício',revision:'CRO.001',status:'2026-12-07',previousStatus:'2026-11-30',curve:[{date:'2026-11-30',planned:10,actual:9,forecast:null},{date:'2026-12-07',planned:15,actual:14,forecast:14}],fronts:[],milestones:[],changes:[],sources:[]};
const writeHeaders={Origin:origin,'Content-Type':'application/json','X-Volga-Write':'1'};

test('Anonymous and invalid credentials cannot read editor or records',async()=>{for(const p of ['/','/api/health','/api/reports','/api/reports/demo']){const r=await send(p,{authenticated:false});assert.equal(r.status,401);assert.match(r.headers.get('WWW-Authenticate'),/^Basic/);assert.equal(r.headers.get('Cache-Control'),'no-store, private');}assert.equal((await send('/',{headers:{Authorization:'Basic '+btoa('homologacao:wrong')}})).status,401);assert.equal((await send('/',{envOverride:{...env,HML_PASSWORD:undefined}})).status,401);});
test('Authenticated editor contains the compiled importer and protected CSP',async()=>{const r=await send('/');assert.equal(r.status,200);assert.match(r.headers.get('Content-Security-Policy'),/connect-src 'self'/);assert.match(await r.text(),/vr02-run/);assert.equal((await (await send('/api/health')).json()).version,'2.2.0-alpha.2');});
test('API rejects writes with missing origin, wrong origin, format or invalid data',async()=>{const start=records.size;for(const h of [{},{...writeHeaders,Origin:'https://other.test'},{...writeHeaders,'X-Volga-Write':'0'},{...writeHeaders,'Content-Type':'text/plain'}])assert.equal((await send('/api/reports',{method:'POST',headers:h,body:JSON.stringify(report)})).status,403);for(const body of [JSON.stringify({...report,project:'REAL-001'}),JSON.stringify({...report,status:'invalid'}),JSON.stringify({...report,curve:[]}),'{bad'])assert.equal((await send('/api/reports',{method:'POST',headers:writeHeaders,body})).status,400);assert.equal(records.size,start);});
test('Valid synthetic revision persists and can be read via API',async()=>{const r=await send('/api/reports',{method:'POST',headers:writeHeaders,body:JSON.stringify(report)});assert.equal(r.status,201);const {id}=await r.json();const x=await (await send('/api/reports/'+id)).json();assert.equal(x.report.project,report.project);assert.equal(x.report.curve[1].actual,14);assert.equal((await (await send('/api/reports')).json()).items[0].id,id);assert.equal((await send('/api/reports/unknown')).status,404);});
