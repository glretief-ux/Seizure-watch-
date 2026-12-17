# 3D view data, made from the desk's own data.json so both pages always show the same events.
# usage: python3 three.py <desk folder>
import json,datetime as dt,sys,collections
site=sys.argv[1]
D=json.load(open(site+'/data.json'));T=json.load(open(site+'/text.json'))
old=json.load(open(site+'/three/events.json'))
K=D['dict']
CAT={'Arms and ammunition':6,'Tobacco':7,'Counterfeit goods and medicines':7,'CITES protected fauna':8,'CITES elephant ivory':8,
 'CITES protected timber':8,'Wildlife and fisheries':8,'Cultural heritage':9,'Hazardous chemical':10,'Precursor chemical':10,
 'Waste trafficking':10,'Ozone-depleting and F-gases':10,'Sanctioned goods':11,'Dual-use goods':11}
def group(cat,drug):
    if cat!='Drugs': return CAT.get(cat,12)
    if drug.startswith('Cannabis'): return 0
    if drug=='Cocaine': return 1
    if drug=='Methamphetamine': return 4
    if drug.startswith(('Heroin','Opium','Morphine')): return 3
    if drug.startswith(('Unspecified','Khat','Kratom','Codeine','Psilocybin','Nitrous','Methaqualone','GHB')): return 5
    return 2   # new synthetic and pharmaceutical drugs
names=sorted(set(old['names'])|set(K['country']))
I=lambda i:names.index(K['country'][i]) if i>=0 and K['country'][i] else -1
world={c['n']:c for c in json.load(open(site+'/three/world.json'))}
pos=dict(old['pos']);pos['Equatorial Guinea']=[10.3,1.6]
for m in names:
    if m not in pos and m in world:
        ring=max((p[0] for p in world[m]['p']),key=len);pos[m]=[round(sum(p[0] for p in ring)/len(ring),3),round(sum(p[1] for p in ring)/len(ring),3)]
ev=[]
for e,t in zip(D['ev'],T):
    b=e[14];h=b==0;link=t[1]
    ev.append([e[0],group(K['cat'][e[1]],K['drug'][e[2]]),b,e[13],I(e[6]),I(e[3]),I(e[5]),0 if K['cat'][e[1]] in ('Sanctioned goods','Dual-use goods') else e[15],e[18],
      t[0][:100].replace('<','‹').replace('>','›') if h else '',link if h and '"' not in link else ''])
ev.sort(key=lambda r:(r[0],r[3]),reverse=True)
json.dump({'d0':D['d0'],'names':names,'pos':pos,'ev':ev},open(site+'/three/events.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(ev),dict(sorted(collections.Counter(r[1] for r in ev).items())))
