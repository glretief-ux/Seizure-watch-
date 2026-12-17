import csv,json,datetime as dt,collections
import sys
src,site=sys.argv[1],sys.argv[2]
old=json.load(open(site+'/three/events.json'))
R=list(csv.DictReader(open(src,encoding='utf-8-sig')))
d0=dt.date.fromisoformat(old['d0'])
G=['Cannabis','Cocaine','NSA','Heroin/Opium','Methamphetamine']
gi=lambda x:6 if x['Category']!='Drug' else G.index(x['Drug type']) if x['Drug type'] in G else 5
names=sorted(set(old['names'])|{x[k] for x in R for k in('Seizure country','Origin','Destination') if x[k]})
I=lambda v:names.index(v) if v else -1
world={c['n']:c for c in json.load(open(site+'/world.json'))}
pos=dict(old['pos']);pos['Equatorial Guinea']=[10.3,1.6]
for m in names:
    if m not in pos and m in world:
        ring=max((p[0] for p in world[m]['p']),key=len);pos[m]=[round(sum(p[0] for p in ring)/len(ring),3),round(sum(p[1] for p in ring)/len(ring),3)]
ev=[]
for x in sorted(R,key=lambda x:(x['Date'],int(x['Risk score'])),reverse=True):
    b={'High':0,'Medium':1,'Low':2}[x['Risk band']];h=b==0
    ev.append([(dt.date.fromisoformat(x['Date'])-d0).days,gi(x),b,int(x['Risk score']),I(x['Seizure country']),I(x['Origin']),I(x['Destination']),
      float(x['Total quantity (kg)'] or 0),int(float(x['Arrests'] or 0)),(x['Headline (English)'] or x['Headline'])[:100].replace('<','‹').replace('>','›') if h else '',
      x['Link'] if h and x['Link'].startswith('http') and '"' not in x['Link'] else ''])
json.dump({'d0':old['d0'],'names':names,'pos':pos,'ev':ev},open(site+'/three/events.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(ev),sum(e[2]==0 for e in ev),[m for m in names if m not in pos])
