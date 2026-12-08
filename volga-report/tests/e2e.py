"""Browser regression suite: synthetic fixtures only, no outbound requests."""
import json, os, struct, tempfile, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from fixtures import mpp, curve

ROOT=Path(__file__).resolve().parents[1]

def run():
    subprocess.run(["node",str(ROOT/"scripts/build.mjs")],check=True)
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        tmp=Path(tmp); prev=tmp/'DEMO-001_CRO_001.mpp'; curr=tmp/'DEMO-001_CRO_002.mpp'; xlsx=tmp/'DEMO-001_CUR.xlsx'; bad=tmp/'no_cache.xlsx'
        prev.write_bytes(mpp('2026-11-30',12));curr.write_bytes(mpp('2026-12-07',15,broken=True));curve(xlsx);curve(bad,cached=False)
        opts={'headless':True}; exe=os.environ.get('CHROMIUM_PATH')
        if exe:opts['executable_path']=exe
        browser=p.chromium.launch(**opts); page=browser.new_page(accept_downloads=True)
        errors=[]; outbound=[]; page.on('pageerror',lambda e:errors.append(str(e)))
        def route(r):
            # The portal's known history endpoint is stubbed. No HTTP reaches a real server.
            if r.request.url.endswith('/api/reports') and r.request.method=='GET':r.fulfill(json={'items':[]})
            else:outbound.append(r.request.url);r.abort()
        page.route('http://**/*',route);page.route('https://**/*',route)
        html=(ROOT/'dist/index.html').read_text(encoding='utf-8')
        # Stub only the explicitly used history API; any other fetch fails the test.
        mock="""<script>window.testRequests=[];window.fetch=async (url,opts={})=>{window.testRequests.push([url,opts.method||'GET']);if(url==='/api/reports'&&(!opts.method||opts.method==='GET'))return Response.json({items:[]});throw Error('Unexpected fetch '+url);};</script>"""
        html=html.replace('<body>','<body>'+mock,1)
        page.set_content(html);page.locator('#vr02-run').wait_for(timeout=6000)
        def put(path,id):page.locator('#vr02-'+id).set_input_files(str(path))
        def click_wait(ok=True):
            page.locator('#vr02-run').click(); needle='Importação concluída' if ok else 'Importação não concluída';page.wait_for_function(f"document.getElementById('vr02-status').textContent.includes({json.dumps(needle)})",timeout=15000)
        for path,id in [(prev,'prev'),(curr,'current'),(xlsx,'curve')]:put(path,id)
        page.locator('#vr02-run').click();assert 'confirme' in page.locator('#vr02-status').inner_text()
        page.locator('#vr02-field-check').check();click_wait();assert page.locator('#pngSave').is_disabled();assert page.locator('#onlineSave').is_disabled();assert 'Marco ID 3' in page.locator('#vr02-qa').inner_text();page.locator('#vr02-review').check();assert page.locator('#pngSave').is_enabled()
        with page.expect_download() as dl:page.locator('#pngSave').click()
        raw=dl.value.path().read_bytes(); assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',raw[16:24])[0]==1200;assert 'CONFERENCIA' in dl.value.suggested_filename
        assert 'MINUTA DE CONFERÊNCIA' in page.locator('#preview').inner_text()
        with page.expect_download() as dl:page.locator('#vr02-qa-download').click()
        result=json.loads(dl.value.path().read_text());assert result['qa']['oldCount']==3 and result['report']['currentWeighted']==15;assert result['report']['curve'][1]['actual']==15
        page.locator('[data-meta="scope"]').fill('Objeto editado'); assert page.locator('#pngSave').is_disabled();page.locator('#vr02-review').check();assert page.locator('#pngSave').is_enabled()
        # Report JSON preserves warnings, reloading it requires fresh review.
        with page.expect_download() as dl:page.locator('#jsonSave').click()
        saved=tmp/'report.json';dl.value.save_as(saved);assert json.loads(saved.read_text())['verificationNote']
        page.locator('#file').set_input_files(str(saved));page.wait_for_function("document.getElementById('messages').textContent.includes('Dados carregados')");assert page.locator('#pngSave').is_disabled();assert page.locator('#onlineSave').is_disabled()
        put(bad,'curve');click_wait(False);assert page.locator('#pngSave').is_disabled();assert page.locator('#jsonSave').is_disabled()
        put(xlsx,'curve');curr.write_bytes(b'invalid');put(curr,'current');click_wait(False);assert page.locator('#pngSave').is_disabled()
        curr.write_bytes(mpp('2026-12-07',15,different=True));put(curr,'current');click_wait(False);assert page.locator('#pngSave').is_disabled()
        curr.write_bytes(mpp('2026-12-07',15));put(curr,'current');click_wait();assert page.locator('#pngSave').is_enabled();assert page.locator('#onlineSave').is_disabled();assert not errors,errors;assert not outbound,outbound;assert page.evaluate('window.testRequests')==[['/api/reports','GET']]
        with page.expect_download() as dl:page.locator('#pngSave').click()
        assert 'CONFERENCIA' not in dl.value.suggested_filename
        print('PASS: confirmation, MPP14 and XLSX, QA gates, draft PNG, QA JSON, editing, persisted QA, cache missing, corrupt MPP, mismatched project, valid PNG, zero outbound requests')
        browser.close()

if __name__=='__main__':run()
