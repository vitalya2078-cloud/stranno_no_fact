#!/usr/bin/env python3
"""Сборка облачного пакета: python3 tools/pack.py <папка> "<что нового>" [путь к apk]
Делает web-<v>.zip и manifest.json. Номер сборки — в web/version.json (увеличить перед выпуском), номер APK — в android/app/build.gradle.kts."""
import sys,os,json,zipfile,hashlib,re,shutil,subprocess
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out,notes=sys.argv[1],sys.argv[2];os.makedirs(out,exist_ok=True)
subprocess.run(['node',R+'/tools/check_content.mjs'],check=True)
v=json.load(open(R+'/web/version.json'))['v'];g=open(R+'/android/app/build.gradle.kts').read();code=int(re.search(r'versionCode = (\d+)',g)[1]);name=re.search(r'versionName = "([^"]+)"',g)[1]
BASE=os.environ.get('ELTAR_BASE','https://raw.githubusercontent.com/vitalya2078-cloud/stranno_no_fact/claude/intelligent-cori-2egma2/game/dist/')
def info(p): b=open(p,'rb').read();return {'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)}
z=f'{out}/web-{v}.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as f:
    for d,_,n in sorted(os.walk(R+'/web')):
        for x in sorted(n): p=os.path.join(d,x);i=zipfile.ZipInfo(os.path.relpath(p,R+'/web'),(2020,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;f.writestr(i,open(p,'rb').read())
m={'notes':notes,'web':{'v':v,'minApk':json.load(open(R+'/web/version.json')).get('minApk',1),'url':BASE+os.path.basename(z),**info(z)}}
if len(sys.argv)>3: a=f'{out}/eltar-{name}.apk';shutil.copy(sys.argv[3],a);m['apk']={'code':code,'name':name,'url':BASE+os.path.basename(a),**info(a)}
json.dump(m,open(out+'/manifest.json','w'),ensure_ascii=False,indent=1);print(json.dumps(m,ensure_ascii=False))
