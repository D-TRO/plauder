#!/bin/sh
# Aufruf: ./ausrollen.sh "Neuigkeit 1" "Neuigkeit 2"   (Texte erscheinen einmal in der App, dürfen fehlen)
set -e; cd "$(dirname "$0")"
python3 - "$@" <<'P'
import json,re,sys,datetime
o=json.load(open('version.json')); t=datetime.date.today().strftime('%Y.%m.%d'); a,_,n=o['v'].partition('-')
v=f"{t}-{int(n)+1 if a==t else 1}"; json.dump({'v':v,'neu':sys.argv[1:]},open('version.json','w'),ensure_ascii=False)
s=open('app.js').read(); s,k=re.subn(r"const VERSION = '[^']*'",f"const VERSION = '{v}'",s); assert k==1; open('app.js','w').write(s); print(v)
P
for f in *.js; do node --check "$f"; done
