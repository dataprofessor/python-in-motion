"""Render both standalone reports from a common template and dated edition data."""
import json, re, base64
from pathlib import Path
from html import escape
src = Path(__file__).resolve().parent
root = src.parent
def read(name):
    return (src/name).read_text()
def js(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<',r'\u003c')
def render(slug):
    config=json.loads(read(slug+'.json'))
    data=config.pop('libraries')
    descriptions=json.loads(read('descriptions.json'))
    for row in data:
        row['summary']=descriptions[row['k']]
    snapshot=config.pop('snapshot')
    labels=config.pop('short')
    assert len(data)==len(snapshot)==len(labels)*10
    assert {r['k'] for r in data}==set(snapshot)
    assert all(len(r['days'])==60 for r in data)
    assert all(sorted(r['r'] for r in data if r['c']==c)==list(range(1,11)) for c in {r['c'] for r in data})
    assert config['default'] in (3,5,10)
    config.setdefault('maintenance_note','')
    config.setdefault('gh_day','18')
    fields={k:escape(str(v)) for k,v in config.items()}
    fields.update(libraries=js(data),snapshot=js(snapshot),short=js(labels),
                  count=str(len(data)),categories=str(len(labels)),
                  matched=str(sum(x['momentum'] is not None for x in snapshot.values())),
                  logo=base64.b64encode((src/'logo.png').read_bytes()).decode(),
                  css=read('report.css'),script=read('report.js'),methodology=read('methodology.html'))
    template=read('report.html')
    for key in ('css','script','methodology'):
        template=template.replace('{{'+key+'}}',fields[key])
    output=re.sub(r'\{\{(\w+)\}\}',lambda m:fields[m[1]],template)
    (root/slug/'index.html').write_text(output)
if __name__=='__main__':
    for slug in ('ai','data-and-ml'):
        render(slug)
