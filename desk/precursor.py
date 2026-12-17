# Drug precursor chemicals: names from the Precursor Chemical ID guide, read from the headline.
import json,os,re
L=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'precursors.json'),encoding='utf-8'))
NOT_NAMED='Precursor chemical (not named)'
# short or everyday synonyms that would match unrelated words
SKIP={'ether','petrol','hexane','lime','lye','tri','salmiac','iode','racephedrine (racemic)','motor spirit','battery acid','washing soda','soda ash'}
EXTRA={'Acetic anhydride':['انهيدريد الخل','एसिटिक एनहाइड्राइड','醋酸酐','уксусный ангидрид','anhidrido acetico','anhydride acetique'],
 'Ephedrine':['एफेड्रिन','إيفيدرين','麻黄碱','麻黄素','эфедрин','efedrina'],'Pseudoephedrine':['स्यूडोएफेड्रिन','麻黄碱类'],
 'Potassium permanganate':['permanganato de potasio','高锰酸钾'],'Acetone':['एसीटोन','الأسيتون'],
 'Hydrochloric acid':['acido clorhidrico','盐酸'],'Sulphuric acid':['acido sulfurico','硫酸']}
def pattern(c):
    words=[c['name'],re.sub(r'\s*\(.*?\)','',c['name'])]+[re.sub(r'\s*\(.*?\)','',s) for s in (c['synonyms'] or [])]
    for s in re.findall(r'\(([^)]*)\)',c['name']): words+=s.split('/')
    words={w.strip().lower() for w in words}
    words={w for w in words if (len(w)>=5 or w in ('p2p','bmk','pmk','npp','anpp','apaan','apaa','mapa')) and w not in SKIP and not w.startswith(('mixed','white','yellow','metal','aqueous','methyl ester'))}
    words|=set(EXTRA.get(c['name'],[]))
    return re.compile('|'.join(r'(?<![a-z0-9-])'+re.escape(w)+r'(?![a-z0-9])' if w.isascii() else re.escape(w) for w in sorted(words,key=len,reverse=True)),re.I)
P=[(c['name'],pattern(c)) for c in L]
def kind(head):
    hits=[(m.start(),-len(m.group()),n) for n,p in P if (m:=p.search(head))]
    return min(hits)[2] if hits else NOT_NAMED
def guide():
    return {c['name']:{k:c[k] for k in ('cas','regime','un','hs','drugs','role','legit')} for c in L}
