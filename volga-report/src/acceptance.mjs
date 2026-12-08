import {fixtures} from './acceptance-fixtures.mjs';
export const release='2.2.0-alpha.2';
export const checkIds=['health','history','write_read','import','qa_gate','png','qa_json','bad_mpp','recovery'];
// Executed only on /aceite, after the ordinary editor has loaded.
function acceptanceRunner(fixtures,release,checkIds){
 const $=id=>document.getElementById(id);
 const section=document.createElement('section');
 section.style.cssText='background:#fff;border:2px solid #376625;padding:20px;margin:16px;border-radius:6px;color:#17363a';
 section.innerHTML='<h2 style="margin:0 0 10px">VR02 | Aceite remoto</h2><p>Teste automatizado do editor publicado, com arquivos fictícios. Nenhum arquivo real será utilizado. O teste grava uma revisão de demonstração e o resultado técnico na homologação.</p><label style="display:flex;gap:8px;align-items:center"><input id="vr02-corporate" type="checkbox" style="width:auto">Declaro que estou usando o navegador na rede corporativa autorizada.</label><p><button id="vr02-accept-run" type="button" class="primary">Executar testes e registrar evidência</button> <a href="/">Voltar ao editor</a></p><pre id="vr02-accept-log" role="status" aria-live="polite" style="white-space:pre-wrap"></pre>';
 document.body.insertBefore(section,document.querySelector('main'));
 const log=$('vr02-accept-log'),btn=$('vr02-accept-run');
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const wait=async(fn,description)=>{for(let i=0;i<300;i++){const v=fn();if(v)return v;await delay(50)}throw Error('Tempo excedido: '+description)};
 const request=async(path,opts={})=>{const r=await fetch(path,{...opts,credentials:'same-origin',cache:'no-store'});assert(r.ok,'HTTP '+r.status+' em '+path);return r.json()};
 const headers={'Content-Type':'application/json','X-Volga-Write':'1'};
 async function file(k,name){let bytes=Uint8Array.from(atob(fixtures[k]),x=>x.charCodeAt(0));let data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return new File([data],name)}
 function put(id,f){const dt=new DataTransfer();dt.items.add(f);$(id).files=dt.files;$(id).dispatchEvent(new Event('change',{bubbles:true}))}
 function check(id,value){$(id).checked=value;$(id).dispatchEvent(new Event('change',{bubbles:true}))}
 async function importRun(ok){$('vr02-run').click();await wait(()=>($('vr02-status').textContent||'').includes(ok?'Importação concluída':'Importação não concluída')&&!$('vr02-run').disabled,'importação');}
 async function capture(id){let captured=null;const original=window.download;assert(typeof original==='function','Exportador não encontrado');window.download=(blob,name)=>{captured={blob,name}};try{$(id).click();return await wait(()=>captured,'exportação '+id)}finally{window.download=original}}
 btn.addEventListener('click',async()=>{
   if(!$('vr02-corporate').checked){log.textContent='Confirme primeiro o ambiente corporativo autorizado.';return;}
   btn.disabled=true;$('vr02-corporate').disabled=true;log.textContent='Executando testes…\n';
   const checks=Object.fromEntries(checkIds.map(x=>[x,false]));
   let failure=null,phase='health';
   const pass=id=>{checks[id]=true;log.textContent+='OK — '+id+'\n'};
   try{
    const h=await request('/api/health');assert(h.ok&&h.version===release,'Versão incompatível');pass('health');
    phase='history';const list=await request('/api/reports');const seed=list.items.find(r=>r.id==='demo-inicial');assert(seed,'Demonstração não encontrada');const before=await request('/api/reports/'+seed.id);assert(before.report.project.startsWith('DEMO-'),'Registro não sintético');await wait(()=>Array.from($('onlineHistory').options).some(o=>o.value===seed.id),'histórico no editor');$('onlineHistory').value=seed.id;$('onlineLoad').click();await wait(()=>($('vr02-status').textContent||'').includes('Revisão fictícia carregada'),'abertura do histórico');pass('history');
    phase='write_read';const payload={...before.report,project:'DEMO-VR02-ACEITE',scope:'Teste sintético de aceite remoto',revision:'ACEITE-'+Date.now(),planner:'',role:'Homologação'};const saved=await request('/api/reports',{method:'POST',headers,body:JSON.stringify(payload)});const read=await request('/api/reports/'+encodeURIComponent(saved.id));assert(read.report.project===payload.project&&read.report.revision===payload.revision,'Gravação divergente');pass('write_read');
    phase='import';await wait(()=>$('vr02-run'),'painel de importação');put('vr02-prev',await file('prev','DEMO-001_CRO_001.mpp'));put('vr02-current',await file('warn','DEMO-001_CRO_002.mpp'));put('vr02-curve',await file('curve','DEMO-001_CUR.xlsx'));check('vr02-field-check',true);await importRun(true);assert($('preview').textContent.includes('DEMO-001'),'Prévia não atualizada');pass('import');
    phase='qa_gate';assert($('pngSave').disabled&&$('onlineSave').disabled&&$('vr02-qa').textContent.includes('Marco ID 3'),'Portão QA ou bloqueio de gravação não confirmado');check('vr02-review',true);assert(!$('pngSave').disabled,'Conferência não liberou minuta');pass('qa_gate');
    phase='png';const png=await capture('pngSave');const raw=new Uint8Array(await png.blob.arrayBuffer());assert(raw.length>24&&[137,80,78,71,13,10,26,10].every((v,i)=>raw[i]===v)&&new DataView(raw.buffer).getUint32(16)===1200&&png.name.includes('CONFERENCIA')&&$('preview').textContent.includes('MINUTA DE CONFERÊNCIA'),'PNG, largura ou identificação inválidos');pass('png');
    phase='qa_json';const q=await capture('vr02-qa-download');const result=JSON.parse(await q.blob.text());assert(result.report.currentWeighted===15&&result.report.curve[1].actual===15&&result.qa.alerts.length>0,'Indicadores ou QA divergentes');pass('qa_json');
    phase='bad_mpp';put('vr02-current',new File(['invalid'],'DEMO-001_CRO_002.mpp'));await importRun(false);assert($('pngSave').disabled&&$('jsonSave').disabled,'Exportação obsoleta liberada');pass('bad_mpp');
    phase='recovery';put('vr02-current',await file('clean','DEMO-001_CRO_002.mpp'));await importRun(true);assert(!$('pngSave').disabled&&$('onlineSave').disabled,'Recuperação ou proteção online falhou');const clean=await capture('pngSave');assert(!clean.name.includes('CONFERENCIA')&&clean.blob.type==='image/png','PNG limpo inválido');pass('recovery');
   }catch(e){failure=phase;log.textContent+='FALHA — '+phase+': '+String(e.message||e)+'\n';}
   try{
     const saved=await request('/api/acceptance',{method:'POST',headers,body:JSON.stringify({release,declaredCorporate:true,checks})});
     log.textContent+='\nRegistro: '+saved.id+'\n'+(saved.passed?'ACEITE TÉCNICO REMOTO APROVADO.':'ACEITE PENDENTE — um ou mais testes falharam.');
     if(saved.passed)log.textContent+='\nO ambiente corporativo foi declarado pelo operador; nenhuma informação real foi gravada.';
   }catch(e){log.textContent+='\nNão foi possível registrar a evidência: '+String(e.message||e);}
   btn.disabled=false;$('vr02-corporate').disabled=false;
 });
}
export function withAcceptance(html){
 const script='<script type="module">('+acceptanceRunner.toString()+')('+JSON.stringify(fixtures)+','+JSON.stringify(release)+','+JSON.stringify(checkIds)+');</script>';
 if(!html.includes('</body>'))throw Error('Editor incompatível');
 return html.replace('</body>',()=>script+'</body>');
}
