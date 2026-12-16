import {importFiles} from './importer.mjs';

// This module runs inside the report editor. Original files remain in the browser.
const byId = id => document.getElementById(id);
const hml = Boolean(byId('onlineSave'));
const panel = document.createElement('details');
panel.open = true;
panel.id = 'vr02-import';
panel.innerHTML = `<summary>00 · Importação automática | MPP + Curva S</summary><div class="section">
<p class="muted tiny">Processamento local. Nenhum arquivo é enviado ao servidor. Selecione dois cronogramas MPP14 da mesma obra e a Curva S XLSX com a aba Calc calculada. O campo ponderado deve ser conferido.</p>
<div class="formgrid"><label class="full">Cronograma anterior <input type="file" id="vr02-prev" accept=".mpp"></label><label class="full">Cronograma atualizado <input type="file" id="vr02-current" accept=".mpp"></label><label class="full">Curva S <input type="file" id="vr02-curve" accept=".xlsx"></label><label>Campo ponderado (Número)<select id="vr02-weight">${Array.from({length:20},(_,i)=>`<option value="${i+1}"${i===6?' selected':''}>Número${i+1}</option>`).join('')}</select></label></div>
<label style="display:flex;align-items:flex-start;gap:8px;margin:10px 0"><input id="vr02-field-check" type="checkbox" style="width:auto;margin-top:4px">Confirmo a seleção do campo ponderado e que o XLSX foi recalculado e salvo.</label>
<button type="button" class="primary" id="vr02-run">Importar e comparar</button> <button type="button" id="vr02-qa-download" hidden>Exportar QA JSON</button>
<div id="vr02-status" role="status" aria-live="polite" style="white-space:pre-wrap;margin:10px 0"></div>
<div id="vr02-qa" hidden style="border:1px solid var(--line);padding:12px;border-radius:5px"><strong>Conferência da atualização</strong><p id="vr02-summary" style="white-space:pre-wrap"></p><ul id="vr02-alerts"></ul><label style="display:flex;gap:8px;align-items:flex-start"><input id="vr02-review" type="checkbox" style="width:auto;margin-top:4px">Conferi os alertas. Autorizo somente a exportação de uma minuta para conferência, sem validar o cronograma original.</label><p class="muted tiny">Os alertas referem-se aos arquivos importados; editar o reporte não corrige o MPP. O PNG com alertas é uma minuta, não uma aprovação.</p></div>
</div>`;
const intro=document.querySelector('.editor .intro');
if(!intro)throw Error('Editor incompatível com o módulo VR02.');
intro.after(panel);
let result=null,busy=false,failed=false,localOnly=false,reviewed=false;
const msg=(s,error=false)=>{byId('vr02-status').textContent=s;byId('vr02-status').style.color=error?'#a45c10':'#17363a';};
const alerts=()=>result?.qa?.alerts||[];
const pending=()=>busy||failed||(alerts().length>0&&!reviewed);
function gate(){
 window.vr02LocalOnly=localOnly;
 window.vr02Draft=Boolean(alerts().length);
 window.vr02Warnings=alerts().join(" ");
 const png=byId('pngSave');
 byId('jsonSave').disabled=busy||failed||Boolean(renderError);
 png.textContent=window.vr02Draft?'Exportar PNG de conferência':'Exportar PNG';
 png.disabled=Boolean(renderError)||pending();
 if(hml){const save=byId('onlineSave');save.disabled=localOnly||busy;save.title=localOnly?'Importação local: salvamento online desabilitado.':'Somente dados fictícios de homologação.';}
 byId('vr02-run').disabled=busy; for(const id of ['vr02-prev','vr02-current','vr02-curve','vr02-weight','vr02-field-check','jsonLoad','onlineLoad']){const el=byId(id);if(el)el.disabled=busy;} 
}
function clearQA(){result=null;reviewed=false;failed=false;byId('vr02-qa').hidden=true;byId('vr02-qa-download').hidden=true;byId('vr02-review').checked=false;gate();}
function showQA(out){const q=out.qa;byId('vr02-summary').textContent=`EAP: ${q.oldCount} → ${q.newCount} linhas | +${q.added} inclusões | ${q.removed} exclusões | ${q.altered} alterações de datas\nCorte: ${q.cut} | Término global: ${q.projectFinish||'não informado'}`;
 const list=byId('vr02-alerts');list.replaceChildren();for(const a of q.alerts){const li=document.createElement('li');li.textContent=a;list.append(li);}if(!q.alerts.length){const li=document.createElement('li');li.textContent='Nenhuma divergência detectada pelas regras implementadas. Confira o conteúdo antes da emissão.';list.append(li);}
 byId('vr02-review').closest('label').hidden=!q.alerts.length;byId('vr02-qa').hidden=false;byId('vr02-qa-download').hidden=false;
}
function weightedKey(n){return n<=5?86+n:296+n;}
byId('vr02-run').addEventListener('click',async()=>{
 if(busy)return;const p=byId('vr02-prev').files[0],n=byId('vr02-current').files[0],c=byId('vr02-curve').files[0];
 if(!p||!n||!c||!byId('vr02-field-check').checked){msg('Selecione os três arquivos e confirme o campo ponderado e o recálculo do XLSX.',true);return;}
 if(!/\.mpp$/i.test(p.name)||!/\.mpp$/i.test(n.name)||!/\.xlsx$/i.test(c.name)||[p,n,c].some(f=>f.size>32*1024*1024||f.size===0)){msg('Tipos inválidos, arquivos vazios ou acima de 32 MiB.',true);return;}
 busy=true;localOnly=true;window.vr02Epoch=(window.vr02Epoch||0)+1;clearQA();gate();msg('Lendo arquivos e comparando revisões…');
 try{const out=await importFiles(p,n,c,{weightedKey:weightedKey(Number(byId('vr02-weight').value)),planner:'',role:'Planejamento de Instalações'});
  // Keep machine-detected warnings outside the management artwork; the QA JSON retains them.
  const candidate={...out.report,verificationNote:''};const check=validate(candidate);
  if(check.errors.length)throw Error(check.errors.join('\n'));
  result=out;window.vr02Draft=Boolean(out.qa.alerts.length);state=check.d;setup();showQA(out);msg('Importação concluída. Confira os indicadores, as frentes e os marcos. Salvamento online desabilitado para estes dados locais.');
 }catch(e){failed=true;msg('Importação não concluída: '+String(e.message||e).slice(0,1200)+'\nA prévia anterior foi mantida; reimporte ou abra uma revisão válida antes de exportar.',true);}
 finally{busy=false;gate();}
});
byId('vr02-review').addEventListener('change',e=>{reviewed=e.target.checked;gate();});
byId('vr02-qa-download').addEventListener('click',()=>{if(!result)return;download(new Blob([JSON.stringify({schema:1,report:result.report,editor:structuredClone(state),qa:result.qa,reviewed,kind:alerts().length?'draft':'review'},null,2)],{type:'application/json'}),filename('qa.json'));});
// Invalidate stale inputs; failed attempts never export the previous preview unnoticed.
for(const id of ['vr02-prev','vr02-current','vr02-curve','vr02-weight','vr02-field-check'])byId(id).addEventListener('change',()=>{if(busy)return;localOnly=true;window.vr02Epoch=(window.vr02Epoch||0)+1;failed=true;reviewed=false;byId('vr02-review').checked=false;msg('Seleção alterada. Execute a importação antes de exportar.');gate();});
// Any user-loaded JSON is local-only too. Opening an online demo explicitly resets local QA.
byId('file')?.addEventListener('change',()=>{if(byId('file').files.length){localOnly=true;window.vr02Epoch=(window.vr02Epoch||0)+1;gate();}},true);
window.addEventListener('vr02:json-loaded',()=>{localOnly=true;clearQA();if(state.verificationNote?.trim()){result={report:structuredClone(state),qa:{alerts:[state.verificationNote],oldCount:'—',newCount:'—',added:'—',removed:'—',altered:'—',cut:state.status,projectFinish:'—'}};state.verificationNote='';window.vr02Draft=true;setup();showQA(result);gate();}});
window.addEventListener('vr02:demo-loaded',()=>{localOnly=false;clearQA();render();msg('Revisão fictícia carregada do histórico online.');});
// Capture gates protect against existing toolbar handlers, including stale preview after invalid import.
byId('pngSave').addEventListener('click',e=>{if(pending()){e.preventDefault();e.stopImmediatePropagation();msg('Conclua a importação e a conferência antes de exportar.',true);}},true);
byId('onlineSave')?.addEventListener('click',e=>{if(localOnly||busy){e.preventDefault();e.stopImmediatePropagation();msg('Dados locais não podem ser gravados no banco de homologação.',true);}},true);
document.addEventListener('input',e=>{if(e.target.dataset.meta||e.target.dataset.table||e.target.id==='sourceText')window.vr02Epoch=(window.vr02Epoch||0)+1;if(result&&(e.target.dataset.meta||e.target.dataset.table||e.target.id==='sourceText')){reviewed=false;byId('vr02-review').checked=false;}queueMicrotask(gate);});document.addEventListener('click',e=>{if(result&&(e.target.closest('button')?.dataset.add||e.target.closest('button')?.dataset.remove||e.target.closest('button')?.dataset.paste)){reviewed=false;byId('vr02-review').checked=false;}queueMicrotask(gate);});
gate();
