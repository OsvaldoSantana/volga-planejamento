import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const src=join(root,'src'),dist=join(root,'dist');
const blank='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL1sAAAAASUVORK5CYII=';
export function assembleEditor(editor,importer,ui,logo=blank){
  if(!editor.includes('__VR02_LOGO__')||!editor.includes('<!-- VR02_MODULE -->'))throw Error('Editor markers missing');
  if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logo))throw Error('Logo must be a PNG data URI');
  const body=ui.replace(/^import \{importFiles\} from '\.\/importer\.mjs';\r?\n/,'');
  if(body===ui||/<\/script/i.test(importer+body))throw Error('Unsafe module assembly');
  return editor.replace('__VR02_LOGO__',logo).replace('<!-- VR02_MODULE -->',()=>'<script type="module">'+importer+'\n'+body+'</script>');
}
let logo=blank;
if(process.env.VR02_LOGO_PATH){
  const bytes=await readFile(resolve(process.env.VR02_LOGO_PATH));
  if(bytes.length>512000||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid PNG logo');
  logo='data:image/png;base64,'+bytes.toString('base64');
}
const [editor,importer,ui]=await Promise.all(['editor.html','importer.mjs','ui-import.mjs'].map(f=>readFile(join(src,f),'utf8')));
const html=assembleEditor(editor,importer,ui,logo);
await mkdir(dist,{recursive:true});
await writeFile(join(dist,'index.html'),html);
await writeFile(join(dist,'assets.mjs'),'export const HTML='+JSON.stringify(html)+';\n');
for(const file of ['worker.mjs','acceptance.mjs','acceptance-fixtures.mjs'])await copyFile(join(src,file),join(dist,file));
console.log('Built editor and Worker bundle into dist/');
