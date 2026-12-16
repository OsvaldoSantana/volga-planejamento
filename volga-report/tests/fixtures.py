"""Synthetic fixtures for the supported CFB/MPP14 subset and Calc XLSX.
Not authored by MS Project. Never add actual project files to the repository.
"""
from datetime import date
import struct
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape

END, FREE, FAT = 0xfffffffe, 0xffffffff, 0xfffffffd

def put(b, o, fmt, *v):
    struct.pack_into('<'+fmt, b, o, *v)

def stamp(d):
    return struct.pack('<HH', 4800, (date.fromisoformat(d)-date(1983,12,31)).days)

def cfb(streams):
    # Mini streams: one FAT sector suffices for these deliberately small fixtures.
    names=['Root Entry','   114','TBkndTask']+list(streams)
    entries=[bytearray(128) for _ in names]; mini=bytearray(); mf=[]
    def entry(i, typ, start=END, size=0, right=FREE, child=FREE):
        e=entries[i]; name=(names[i]+'\0').encode('utf-16le'); e[:len(name)]=name
        put(e,64,'HBBIII',len(name),typ,1,FREE,right,child)
        put(e,116,'IQ',start,size)
    for i,(name,data) in enumerate(streams.items(),3):
        assert len(data)<4096
        start=len(mf); n=(len(data)+63)//64
        mf.extend([start+j+1 if j<n-1 else END for j in range(n)])
        mini.extend(data.ljust(n*64,b'\0'))
        entry(i,2,start,len(data),i+1 if i+1<len(names) else FREE)
    # Props is a sibling of TBkndTask; remaining streams are children of TBkndTask.
    entry(1,1,child=2); entry(2,1,right=3,child=4); put(entries[3],72,'I',FREE)
    directory_sectors=(len(entries)*128+511)//512
    mini_start=directory_sectors+1; mini_count=(len(mini)+511)//512
    mf_start=directory_sectors; fat_start=mini_start+mini_count
    entry(0,5,mini_start,len(mini),child=1)
    header=bytearray(512);header[:8]=bytes.fromhex('d0cf11e0a1b11ae1');put(header,24,'HHHHH',0x3e,3,0xfffe,9,6)
    put(header,40,'IIIIIIIII',0,1,0,0,4096,mf_start,1,END,0)
    put(header,76,'109I',fat_start,*([FREE]*108))
    def chain(start,n):return [start+i+1 if i<n-1 else END for i in range(n)]
    table=chain(0,directory_sectors)+[END]+chain(mini_start,mini_count)+[FAT]
    assert len(mf)<=128 and len(table)<=128
    return bytes(header)+b''.join(entries).ljust(directory_sectors*512,b'\0')+struct.pack('<128I',*(mf+[FREE]*(128-len(mf))))+bytes(mini).ljust(mini_count*512,b'\0')+struct.pack('<128I',*(table+[FREE]*(128-len(table))))

def mpp(status, actual, *, broken=False, different=False):
    fields=bytearray()
    for k,o,cat in [(86,0,3),(23,4,3),(249,40,2),(29,42,3),(35,64,19),(36,68,19),(32,90,2)]:
        r=bytearray(28);put(r,4,'H',o);put(r,12,'I',k);put(r,20,'H',cat);fields+=r
    props=bytearray(16); values=[(131092,fields),(37748805,stamp(status)),(37748739,stamp('2027-01-20' if broken else '2027-01-10')),(37753749,stamp('2026-11-01'))]
    put(props,12,'H',len(values))
    for k,v in values:props+=struct.pack('<III',len(v),k,0)+v+(b'\0' if len(v)%2 else b'')
    rows=[(0,0,0,actual,'DEMO-002 | Modelo B | Subestacao ficticia' if different else 'DEMO-001 | Modelo A | Subestacao ficticia','2026-11-01','2027-01-20' if broken else '2027-01-10',90),
          (1,1,1,actual,'Engenharia','2026-11-01','2027-01-05',60),
          (2,2,2,actual,'Projeto','2026-11-01','2027-01-05',60),
          (3,3,1,0,'Encerramento do projeto','2027-01-10','2027-01-20' if broken else '2027-01-10',0)]
    n=len(rows)+3; meta=bytearray(16+47*n); meta2=bytearray(16+96*n); fixed=bytearray(128*n); fixed2=bytearray(64*n)
    vm=bytearray(24);vd=bytearray(); count=0
    for i in range(n):put(meta,16+i*47+4,'I',128*i);put(meta2,16+i*96+4,'I',64*i)
    for i,(uid,tid,level,pct,name,start,end,duration) in enumerate(rows,3):
        o=i*128;put(fixed,o,'II',uid,tid);put(fixed,o+40,'HI',level,duration);fixed[o+64:o+68]=stamp(start);fixed[o+68:o+72]=stamp(end);put(fixed,o+90,'H',pct)
        if not duration:meta[16+i*47+10]|=2
        for k,v in [(14,(name+'\0').encode('utf-16le')),(303,struct.pack('<d',pct/100))]:
            vm+=struct.pack('<IIHH',uid,len(vd),k,0);vd+=struct.pack('<I',len(v))+v;count+=1
    put(vm,8,'I',count)
    return cfb({'Props':props,'FixedMeta':meta,'Fixed2Meta':meta2,'FixedData':fixed,'Fixed2Data':fixed2,'VarMeta':vm,'Var2Data':vd})

def curve(path, *, cached=True):
    def txt(ref,value):return f'<c r="{ref}" t="inlineStr"><is><t>{escape(value)}</t></is></c>'
    def num(ref,value):return f'<c r="{ref}"><v>{value}</v></c>'
    headers={'M':'Linha de base acumulada','N':'Tendencia acumulada','O':'Realizado acumulado','R':'Cabecalho bruto'}
    rows=['<row r="5">'+''.join(txt(c+'5',v) for c,v in headers.items())+'</row>']
    for i,(d,p,a,f) in enumerate([('2026-11-30',.14,.12,.12),('2026-12-07',.17,.15,.15),('2026-12-14',.20,None,.19),('2026-12-21',.24,None,.23)],6):
        vals={'R':(date.fromisoformat(d)-date(1899,12,30)).days,'M':p,'N':f,'F':1 if a is not None else 0}
        if a is not None and cached:vals['O']=a
        rows.append(f'<row r="{i}">'+''.join(num(c+str(i),v) for c,v in vals.items())+'</row>')
    ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'; rn='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
    with ZipFile(path,'w',ZIP_DEFLATED) as z:
        z.writestr('xl/workbook.xml',f'<workbook xmlns="{ns}" xmlns:r="{rn}"><sheets><sheet name="Calc" sheetId="1" r:id="rId1"/></sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml" Type="'+rn+'/worksheet"/></Relationships>')
        z.writestr('xl/worksheets/sheet1.xml',f'<worksheet xmlns="{ns}"><sheetData>'+''.join(rows)+'</sheetData></worksheet>')
