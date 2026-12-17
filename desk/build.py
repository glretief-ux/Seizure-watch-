import csv,json,sys,collections,datetime as dt
src,out=sys.argv[1],sys.argv[2]
R=list(csv.DictReader(open(src,encoding='utf-8-sig')))
# dual-use and sanctioned goods
SRC=sys.argv[3]
S=list(csv.DictReader(open(SRC,encoding='utf-8-sig')))
W={c['n'] for c in json.load(open(out+'/world.json'))}
DUAL={'3D printers used to manufacture drone':'Drone components','Night-Vision Devices':'Night-vision devices','Radioactive materials, grenades':'Radioactive material','explosive and radioactive materials':'Radioactive material','drone components, e-cigarettes':'Drone components'}
found=collections.Counter()
for x in R:
    t=x['Headline (English)'] or x['Headline']
    for k,v in DUAL.items():
        if k.lower() in t.lower(): x['Category']='Dual-use goods';x['Drug type']=v;found[k]+=1
for x in R:
    if x['Category']=='Drug': x['Category']='Drugs'
# name the actual drug instead of the collector's broad groups
import os,re,sqlite3
repo=os.path.dirname(os.path.dirname(os.path.abspath(src)))
sys.path.insert(0,repo)
from swatch import lexicon as LX
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import heritage, chem, precursor
kinds={}
for eid,t,n in sqlite3.connect(os.path.join(repo,'data','seizure_watch.db')).execute("select event_id,drug_type,count(*) c from articles where drug_type is not null and relevant=1 group by 1,2 order by c"):
    kinds[str(eid)]=t
EXTRA=[('Khat',r'\bkhat\b|\bqat\b|\bmiraa\b'),('Methaqualone (Mandrax)',r'mandrax|methaqualone'),('Kratom',r'\bkratom\b'),('GHB/GBL',r'\bghb\b|\bgbl\b'),
  ('Psilocybin mushrooms',r'psilocybin|magic mushroom'),('Nitrous oxide',r'nitrous oxide|laughing gas'),('Etomidate',r'etomidate'),('Codeine syrup',r'codeine')]
def drugname(x):
    g=x['Drug type']; h=(x['Headline (English)']+' '+x['Headline']).lower()
    if g=='NSA':
        return kinds.get(x['Event ID']) or next((n for n,p in LX.NSA_TYPES if p.search(h)),None) or next((n for n,p in EXTRA if re.search(p,h)),'Synthetic drugs (type not named)')
    if g=='Heroin/Opium':
        if re.search(r'heroin',h): return 'Heroin'
        if re.search(r'morphine',h): return 'Morphine'
        if re.search(r'opium|poppy|amapola|pavot',h): return 'Opium and poppy'
        return 'Heroin or opium (not stated)'
    if g=='Cannabis':
        return 'Cannabis resin (hashish)' if re.search(r'hashish|\bhash\b|hachis|haschis|cannabis resin',h) else 'Cannabis (herbal and other)'
    if g=='Unspecified': return next((n for n,p in EXTRA if re.search(p,h)),'Unspecified')
    return g
for x in R:
    if x['Category']=='Drugs': x['Drug type']=drugname(x)
    if x['Category']=='Cultural heritage': x['Drug type']=heritage.kind(LX.norm(x['Headline (English)']+' | '+x['Headline']),x['Drug type'])
    if x['Category']=='Hazardous chemical': x['Drug type']=chem.kind(LX.norm(x['Headline (English)']+' | '+x['Headline'])+' | '+x['Headline (English)']+' | '+x['Headline'],x['Drug type'])
    if x['Category']=='Precursor chemical': x['Drug type']=precursor.kind(x['Headline (English)']+' | '+x['Headline'])
    if x['Category']=='CITES protected timber':
        h=LX.norm(x['Headline (English)']+' '+x['Headline'])
        x['Drug type']=next((n for n,p in LX.TIMBER_PATTERNS.items() if p.search(h)),'Species not named' if x['Drug type'].startswith('Other') else x['Drug type'])
MAP={'False, fraudulent or changed flag':'False or changed flag','False declaration or forged documents':'False declaration or no permit','Re-export / transshipment via a third country':'Transshipment or free zone','Shell or front company':'Front or new company','Intelligence-led find':'Intelligence-led','Concealment or smuggling':'Hidden in legitimate cargo','Sanctioned person, company or vessel named':'Sanctioned party or vessel named','Ship-to-ship transfer at sea':'Ship-to-ship transfer','AIS / tracking switched off or spoofed':'Tracking switched off or spoofed','Vessel renamed or ownership changed':'Vessel renamed or ownership changed','No valid insurance':'No valid insurance','Price-cap breach':'Price-cap breach'}
have={x['Link'] for x in R}
for y in S:
    if y['Link'] in have: continue
    flags=[MAP[i.strip()] for i in y['Indicators'].split(';') if i.strip() in MAP]
    transit=[t.strip() for t in y['Transit'].split(';') if t.strip() in W]
    m=min(30,(10 if 'Hidden in legitimate cargo' in flags else 0)+(8 if 'False declaration or no permit' in flags else 0))
    n=min(30,(8 if 'Front or new company' in flags else 0)+(5 if 'Intelligence-led' in flags else 0))
    r=min(20,(15 if transit else 0)+(5 if 'Transshipment or free zone' in flags else 0))
    score=m+n+r+5; signs=sum(v>0 for v in (m,n,r))
    band='High' if score>=50 else 'Medium' if score>=25 else 'Low'
    if band=='High' and signs<2: band='Medium'
    if band=='Medium' and signs<1: band='Low'
    if transit: flags.append('Multi-country route')
    c=lambda k:y[k].split(';')[0].strip() if y[k].split(';')[0].strip() in W else ''
    dual=y['Category'] in ('Dual-use & military technology','Chemicals & WMD-related items')
    z={k:'' for k in R[0]}
    z.update({'Date':y['Date'],'Category':'Dual-use goods' if dual else 'Sanctioned goods','Drug type':y['What was seized'].split(';')[0],
      'Origin':c('Origin'),'Transit':'; '.join(transit),'Destination':c('Destination'),'Seizure country':c('Seized in (country)'),'Seizure place':y['Seized at (place)'],
      'Transport type':'Sea - vessel/small craft' if y['Vessel'] else 'Unknown','Risk flags':', '.join(flags),'Risk score':str(score),'Risk band':band,
      'Risk: concealment & method (max 30)':str(m),'Risk: insiders & organised crime (max 30)':str(n),'Risk: route (max 20)':str(r),'Risk: scale (max 10)':'0','Risk: commodity (max 10)':'5',
      'Total quantity (kg)':y['Quantity (kg)'],'Arrests':y['Arrests'],'Reports (n)':y['Reports'] if y['Reports'].isdigit() else '1','Outlets':y['Outlets'],
      'Headline':y['Headline'],'Headline (English)':y['Headline'],'Link':y['Link'],'Language':'en','regime':y['Sanctions regime(s)']})
    R.append(z)
d0=min(dt.date.fromisoformat(x['Date']) for x in R)
dicts={k:[] for k in 'country cat drug transport conceal cover flag place infra unit'.split()}
idx={k:{} for k in dicts}
def I(k,v):
    v=v.strip()
    if not v: return -1
    if v not in idx[k]: idx[k][v]=len(dicts[k]); dicts[k].append(v)
    return idx[k][v]
def L(k,v,sep=';'): return sorted({I(k,p) for p in v.split(sep) if p.strip()})
num=lambda v: round(float(v),2) if v else 0
# reviewed by eye on 17 Dec 2026: filed as "Stolen vehicle" but the headline is about something else
MISFILED=['Stolen Nvidia chips','drug-resistant epilepsy','Drugs seized in Stony Mountain','four kilos of alleged drug seized','stolen cattle found','recover stolen goods in Ballymena','suspected stolen goods from car boot sale']
hit=collections.Counter()
for x in R:
    if x['Category']=='Stolen vehicle':
        m=[k for k in MISFILED if k.lower() in (x['Headline (English)'] or x['Headline']).lower()]
        if m: x['Category']=x['Drug type']='Misfiled (not a vehicle)';hit[m[0]]+=1
print(sum(hit.values()),dict(hit))
E,T=[],[]
for x in sorted(R,key=lambda x:x['Date'],reverse=True):
    dims=[int(x[k]) for k in x if k.startswith('Risk: ')]
    E.append([(dt.date.fromisoformat(x['Date'])-d0).days, I('cat',x['Category']), I('drug',x['Drug type']),
      I('country',x['Origin']), L('country',x['Transit']), I('country',x['Destination']), I('country',x['Seizure country']),
      I('place',x['Seizure place']), I('transport',x['Transport type'] or 'Unknown'), L('conceal',x['Concealment']), L('cover',x['Cover cargo']),
      L('flag',x['Risk flags'],','), dims, int(x['Risk score']), {'High':0,'Medium':1,'Low':2}[x['Risk band']],
      num(x['Total quantity (kg)']), num(x['Other quantity']), I('unit',x['Other unit']), int(num(x['Arrests'])), int(x['Reports (n)'] or 1), L('infra',x['Infrastructure']),[v.strip() for v in x.get('regime','').split(';') if v.strip()]])
    link=x['Link'] if x['Link'].startswith(('https://','http://')) else ''
    T.append([(x['Headline (English)'] or x['Headline'])[:220], link, ', '.join(x['Outlets'].split(', ')[:3])[:90], x['Language']])
json.dump({'d0':d0.isoformat(),'dict':dicts,'ev':E},open(out+'/data.json','w'),separators=(',',':'),ensure_ascii=False)
open(out+'/goodsh.js','w').write('window.TYPES='+json.dumps({'Cultural heritage':heritage.TYPES,'Hazardous chemical':chem.TYPES,'Precursor chemical':[c['name'] for c in precursor.L]+[precursor.NOT_NAMED]})+';\nwindow.PREC='+json.dumps(precursor.guide(),ensure_ascii=False)+';\n')
json.dump(T,open(out+'/text.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(E),d0,{k:len(v) for k,v in dicts.items()})
