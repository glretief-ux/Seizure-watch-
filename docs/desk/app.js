/* core: data, filters, drill-down drawer */
let D,TX,W,EV=[],F=[],LAST=0,d0;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('en');
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const BAND=['High','Medium','Low'];
const RED=['End user or end use is vague, or the buyer resists questions','Goods do not match the business of the consignee','Routing through a third country with no commercial reason, or a late change of destination','Freight forwarder or mailbox address listed as final consignee','Vague description or a general HS code for high-technology goods','Unusual payment: cash, third-party payer or overpayment','Markings, serial numbers or manufacturer labels removed or altered'];
const COL=['#4f8cff','#ff9f43','#2ec4b6','#b983ff','#f5c542','#ff6b9d'];
const date=d=>{const x=new Date(d0+d*864e5);return x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})};
const N=(k,i)=>i<0?'':D.dict[k][i];
const uniq=a=>[...new Set(a)];
const store={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',2200)}

/* dimensions: name -> values of an event */
const dest=e=>e.dest||e.seiz;
const DIM={
 drug:{l:'Commodity',v:e=>[e.drug]},
 cat:{l:'Category',v:e=>[e.cat]},
 transport:{l:'Transport',v:e=>e.transport&&e.transport!=='Unknown'?[e.transport]:[]},
 conceal:{l:'Concealment',v:e=>e.conceal},
 cover:{l:'Cover cargo',v:e=>e.cover},
 flag:{l:'Risk indicator',v:e=>e.flags},
 seiz:{l:'Seized in',v:e=>e.seiz?[e.seiz]:[]},
 origin:{l:'Origin',v:e=>e.origin?[e.origin]:[]},
 transit:{l:'Transit',v:e=>e.transit},
 dest:{l:'Destination',v:e=>e.destn?[e.destn]:[]},
 corr:{l:'Corridor',v:e=>e.corr?[e.corr]:[]},
 place:{l:'Place / port',v:e=>e.place?[e.place]:[]},
 regime:{l:'Sanctions regime',v:e=>e.regime},
 band:{l:'Risk band',v:e=>[BAND[e.band]]},
 country:{l:'Country (any role)',v:e=>uniq([e.origin,e.destn,e.seiz,...e.transit].filter(Boolean))},
 week:{l:'Week',v:e=>['Week of '+date(Math.floor(e.d/7)*7)]}
};
function tally(list,dim){const m=new Map();for(const e of list)for(const v of DIM[dim].v(e)){let r=m.get(v);if(!r)m.set(v,r={k:v,n:0,h:0,s:0});r.n++;r.s+=e.score;if(!e.band)r.h++}return[...m.values()].sort((a,b)=>b.n-a.n||b.h-a.h)}
const has=(dim,v)=>e=>DIM[dim].v(e).includes(v);

/* indicator knowledge */
const KNOW={
'Advanced concealment':['Reports describe false compartments, impregnation or hull attachments. Points to preparation and repeat use.',['Compare weight, volume and structure against the declaration and the unit’s specification','Use NII (X-ray) and have a trained search team examine anomalies','Check the conveyance’s history and recent repairs or modifications'],'Repairs and modified equipment are often lawful.'],
'Hidden in legitimate cargo':['Goods hidden among a lawful load or a cover cargo.',['Test whether the declared goods make commercial sense for this route and trader','Look at first-time importers, changed consignees and value or weight outliers','Compare the scan image with the declared commodity'],'This fires often. On its own it is weak; combine it with route and trader indicators.'],
'False declaration or no permit':['Misdescription, false documents or a missing licence or CITES permit.',['Verify permits with the issuing authority','Cross-check invoice, packing list, bill of lading and declaration','Check the HS code against the physical goods'],'Honest classification errors are common.'],
'Container cargo':['The event involved a shipping container.',['Review manifest data before arrival','Check seal numbers, container movement history and transhipment points','Watch for rip-on / rip-off signs: replaced or duplicate seals'],'Most containers are legitimate; use only with other indicators.'],
'Insider indicator':['Staff of a port, airport, carrier or customs are mentioned.',['Review access logs and unusual roster or gate activity','Limit who knows about targeting decisions','Refer integrity concerns to the proper internal unit'],'Never act on a name from a news report alone.'],
'Organised network':['Reports link the event to a gang, cartel or syndicate.',['Check for linked consignments, shared addresses and phone numbers in your own systems','Share through official intelligence channels','Consider a controlled delivery where the law allows'],'News often uses “gang” loosely.'],
'Repeat vessel or container':['The same vessel name or container number appears in more than one event.',['Confirm the identifier (IMO or container check digit) before using it','Pull the movement history','Set a watch for the next arrival'],'Names are extracted from text and can be wrong.'],
'Front or new company':['A new, shell or front company is mentioned.',['Check registration date, directors and address','Compare declared activity with goods imported','Look for a change of consignee close to arrival'],'New businesses are normally legitimate.'],
'Multiple drugs':['More than one drug type in the same event.',['Search the rest of the load and linked parcels after a first find','Sample each distinct package type','Update the profile for both commodities'],'Common in domestic police raids, which say little about borders.'],
'Intelligence-led':['The find followed a tip, surveillance or analysis.',['Feed results back to whoever supplied the information','Turn confirmed features into selectivity rules'],'Shows how it was found, not how likely the next one is.'],
'Multi-country route':['Three or more countries, or a named transit country.',['Check for transhipment that adds cost or time without a commercial reason','Request advance information from the transit administration','Look for origin laundering: documents re-issued at a transit point'],'Many lawful supply chains use hubs.'],
'Emerging corridor':['A route first seen in the data within the last 60 days.',['Treat as a hypothesis: sample, then confirm or drop the profile','Brief frontline officers on the new pairing'],'The collection is young, so “new” may mean newly reported.'],
'Transshipment or free zone':['A transhipment port or free zone is mentioned.',['Check for relabelling, repacking or container changes in the zone','Verify the true origin'],'Free zones carry large volumes of lawful trade.'],
'Route change or diversion':['A shipment was rerouted or diverted.',['Ask the carrier why and when the change was made','Flag late amendments to destination or consignee'],'Weather and port congestion cause most diversions.'],
'Large quantity':['Large for its commodity, using per-commodity thresholds.',['Expect organised supply: look for earlier trial shipments','Plan officer safety and exhibit handling for bulk seizures'],'Reported weights may include packaging or cover goods.']
};
Object.assign(KNOW,{
'Sanctioned party or vessel named':['The report names a listed or sanctioned person, company or vessel.',['Screen the name against the current official lists (UN, EU, OFAC, UK)','Confirm identity with a second identifier before acting','Escalate to the sanctions or legal unit'],'Name matches are often false positives.'],
'False or changed flag':['The vessel is reported with a false, fraudulent or recently changed flag.',['Check the IMO number against registry records','Review flag and name history','Ask the flag state to confirm registration'],'Re-flagging is often lawful.'],
'Ship-to-ship transfer':['Cargo moved between vessels at sea.',['Review AIS tracks for meetings and drifting','Compare draught changes with declared cargo','Ask for the transfer documents'],'Lawful lightering is common.'],
'Tracking switched off or spoofed':['AIS gaps or false positions.',['Compare AIS with port calls and satellite data where available','Question unexplained gaps'],'Coverage gaps and safety reasons also occur.'],
'Vessel renamed or ownership changed':['Recent change of name or owner.',['Trace the IMO number and the beneficial owner'],'Ships are sold and renamed routinely.'],
'No valid insurance':['Insurance missing or doubtful.',['Verify the certificate with the named insurer'],'Confirm before drawing conclusions.'],
'Price-cap breach':['Reported breach of an oil price cap.',['Request attestations and price documents','Refer to the competent authority'],'Legal test differs by jurisdiction.']});
const CONCEAL={
'Container structure / false compartment':['Check walls, floor, roof, refrigeration unit and doors','Compare internal and external dimensions; review NII density'],
'Legitimate cargo (industrial/goods)':['Look for inconsistent weights between identical cartons or pallets','Question goods that are cheap, bulky or uneconomic to ship'],
'Legitimate cargo (food/produce)':['Coordinate to protect the cold chain during examination','Check pallet bases, box liners and unusual handling requests'],
'Postal / parcel':['Screen with X-ray and detection dogs','Watch for vague descriptions, false senders and repeat addresses'],
'Luggage / passenger goods':['Use advance passenger information and travel pattern analysis','Check baggage weight and structure after X-ray'],
'Impregnation / liquid / disguised':['Use presumptive field tests and send samples to a laboratory','Handle unknown liquids with protective equipment'],
'Vessel hull / underwater':['Arrange a trained dive or underwater drone inspection','Check sea chests and rudder areas on high-risk arrivals'],
'Vehicle compartment':['Inspect for fresh welding, paint or odd fuel-tank volume','Use mirrors, density meters and X-ray where available'],
'Hidden compartment (unspecified)':['Follow standard systematic search procedure','Record the exact location to refine the profile'],
'Body concealment':['Follow lawful search and medical procedures only','Treat suspected internal carriers as a medical emergency risk']
};
const info=name=>{const k=KNOW[name];if(k)return`<p>${k[0]}</p><b>Checks to consider</b><ul>${k[1].map(x=>`<li>${x}</li>`).join('')}</ul><p class="note">Caution: ${k[2]}</p>`;
 const c=CONCEAL[name];return c?`<b>Checks to consider</b><ul>${c.map(x=>`<li>${x}</li>`).join('')}</ul>`:''};

/* clickable bar rows. drillFn attaches a predicate */
const reg=[];
const act=fn=>{reg.push(fn);return`data-a="${reg.length-1}"`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)reg[+b.dataset.a]?.()});
const hiPill=(h,n)=>{const p=n?Math.round(100*h/n):0;return`<em class="hp ${p>=30?'r':p>=15?'a':''}">${p}% high</em>`};
const rankRow=(i,name,value,sub,bar,go)=>`<button class="rk" ${go}><i class="no">${i+1}</i><span class="nm">${esc(name)}</span>${value}<small>${sub}</small>${bar}</button>`;
function bars(list,dim,base,{top=8,color='#4f8cff',more=true}={}){
 const t=tally(list,dim);if(!t.length)return'<p class="note">Not reported in these events.</p>';
 const max=t[0].n,row=(r,i)=>rankRow(i,r.k,`<b>${fmt(r.n)}</b>`,`${hiPill(r.h,r.n)} mean score ${Math.round(r.s/r.n)}`,`<span class="tr"><u style="width:${Math.max(2,100*r.n/max)}%"></u></span>`,act(()=>drill(r.k,has(dim,r.k),base,DIM[dim].l)));
 let h=t.slice(0,top).map(row).join('');
 if(more&&t.length>top)h+=`<details><summary class="chip">Show ${Math.min(t.length-top,40)} more</summary>${t.slice(top,top+40).map((r,i)=>row(r,i+top)).join('')}</details>`;
 return h}
const OVERVIEW=/\?|\b(what is|emerg(es|ing)|role of|how |why |understanding|investigation says|linked to|key entry|explainer|analysis|trends?|annual report|in \d{4} report)/i;
const overview=e=>!!TX&&OVERVIEW.test(TX[e.i][0]);
function trend(list){
 const all=[];for(const e of EV){const i=Math.floor(e.d/7);all[i]=(all[i]||0)+1}
 const peak=Math.max(0,...all.filter(Boolean)),first=Math.max(0,all.findIndex(n=>n>=peak*.3)),end=Math.floor((LAST+1)/7);
 const W=[];for(let i=first;i<end;i++)W.push({i,l:[]});
 for(const e of list){const w=W[Math.floor(e.d/7)-first];if(w&&!e.band)w.l.push(e)}
 const m=Math.max(0,...W.map(w=>w.l.length));
 if(!m)return'<p class="note">No high-risk reports in complete weeks of this selection.</p>';
 let say='';
 if(W.length>=8){const sum=x=>x.reduce((t,w)=>t+w.l.length,0),now=sum(W.slice(-4)),was=sum(W.slice(-8,-4)),c=was?Math.round((now-was)/was*100):0;
  say=`<p class="verdict"><b>${!was?'New':c>=10?'▲ Up '+c+'%':c<=-10?'▼ Down '+-c+'%':'► About level'}</b> ${fmt(now)} high-risk reports in the last 4 full weeks, ${fmt(was)} in the 4 before.</p>`}
 return say+`<div class="weeks">${W.map(w=>{const n=w.l.length,t=date(w.i*7).split(' ');return`<button type="button" aria-label="Week of ${date(w.i*7)}: ${n} high-risk reports" ${act(()=>{if(n)$('#drawer').classList.contains('open')?push({title:'High risk, week of '+date(w.i*7),kind:'Weekly slice',list:w.l}):show('High risk, week of '+date(w.i*7),w.l,'Weekly slice')})}><span><b>${n}</b><i style="height:${Math.round(110*n/m)}px"></i></span><small>${t[0]}<br>${t[1]}</small></button>`}).join('')}</div><p class="note">Week starting date. Tap a week to open its reports. This counts news coverage, not actual smuggling.</p>`
}
function evHTML(e){return`<details class="ev" data-i="${e.i}"><summary><span class="score ${BAND[e.band]}">${e.score}</span><span><span class="title">${esc(TX?TX[e.i][0]:e.drug+' seizure'+(e.seiz?' in '+e.seiz:''))}</span><span class="meta">${date(e.d)} · ${esc(e.seiz||'location not stated')} · ${esc(e.drug)}${e.kg?' · '+fmt(e.kg)+' kg':''}</span></span></summary><div class="body"></div></details>`}
const DIMS=[['Method',30],['Network',30],['Route',20],['Scale',10],['Commodity',10]];
document.addEventListener('toggle',ev=>{const el=ev.target;if(!el.classList?.contains('ev')||!el.open)return;const b=el.querySelector('.body');if(b.innerHTML)return;const e=EV[+el.dataset.i],t=TX?.[e.i];
 const rows=[['Commodity',e.drug],['Seized at',[e.place,e.seiz].filter(Boolean).join(', ')],['Route',e.origin||e.destn||e.transit.length?[e.origin||'origin not reported',...e.transit,e.destn||'destination not reported'].join(' → '):''],['Transport',e.transport],['Concealment',e.conceal.join('; ')],['Cover cargo',e.cover.join(', ')],['Sanctions regime',e.regime.join('; ')],['Quantity',[e.kg?fmt(e.kg)+' kg':'',e.oq?fmt(e.oq)+' '+e.unit:''].filter(Boolean).join(' + ')],['Arrests',e.arrests||''],['Sources',t?`${e.reports} report(s): ${t[2]}`:'']];
 b.innerHTML=`<span class="tag ${BAND[e.band]}">${BAND[e.band]} risk</span><span class="tag">unverified news</span>${overview(e)?'<span class="tag" style="--c:#b983ff">may be an overview article, not one seizure</span>':''}<dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1]||'Not reported')}</dd>`).join('')}</dl>
 <b>Why this score</b>${DIMS.map((d,i)=>`<div class="dim"><span>${d[0]}</span><span class="meter"><i style="width:${100*e.dims[i]/d[1]}%"></i></span><span>${e.dims[i]}/${d[1]}</span></div>`).join('')}
 <p style="margin:8px 0 2px">${e.flags.map(f=>`<button class="chip" ${act(()=>drill(f,has('flag',f),null,'Risk indicator'))}>${esc(f)} ›</button>`).join('')||'<span class="note">No indicators found.</span>'}</p>
 ${t&&t[1]?`<a class="btn alt" href="${esc(t[1])}" target="_blank" rel="noopener noreferrer">Open the source article ↗</a>`:''}
 <button class="btn alt" ${act(()=>similar(e))}>Find similar events</button>`},true);
function similar(e){const p=[['drug',e.drug],['transport',DIM.transport.v(e)[0]],['seiz',e.seiz]].filter(x=>x[1]);
 stack=[];push({title:'Similar: '+p.map(x=>x[1]).join(' · '),kind:'Same commodity, transport and place',list:EV.filter(x=>p.every(([d,v])=>has(d,v)(x)))})}
function eventList(list,by='score'){
 const s=[...list].sort(by==='score'?(a,b)=>b.score-a.score||b.d-a.d:(a,b)=>b.d-a.d||b.score-a.score);let n=0;
 const id='l'+reg.length,chunk=()=>{const h=s.slice(n,n+25).map(evHTML).join('');n+=25;return h};
 const first=chunk();
 return`<div id="${id}">${first}</div>${s.length>25?`<button class="btn alt" ${act(()=>{$('#'+id).insertAdjacentHTML('beforeend',chunk());if(n>=s.length)toast('All events shown')})}>Show 25 more (of ${fmt(s.length)})</button>`:''}`}

/* drill-down drawer with a back stack */
let stack=[];
function drill(title,pred,base,kind){const from=$('#drawer').classList.contains('open')&&stack.length?stack.at(-1).list:(base||F);
 if(!$('#drawer').classList.contains('open'))stack=[];
 push({title,kind,list:from.filter(pred),within:stack.length?stack.at(-1).title:''})}
function show(title,list,kind){stack=[];push({title,list,kind})}
function push(s){stack.push(s);paint()}
function paint(){const s=stack.at(-1),L=s.list,el=$('#drawer'),h=L.filter(e=>!e.band).length;
 const top=tally(L,'flag').slice(0,5);
 const watched=store.get('watch',[]);
 el.innerHTML=`<div class="dh"><button class="chip" ${act(()=>{stack.pop();stack.length?paint():close()})}>‹ ${stack.length>1?'Back':'Close'}</button><button class="chip" ${act(close)}>✕ Close all</button><h2>${esc(s.title)}</h2><div class="note">${esc(s.kind||'')}${s.within?' · within '+esc(s.within):''}</div></div>
 <div class="dc"><div class="kpis"><div class="kpi" style="--c:#4f8cff"><span>Events</span><b>${fmt(L.length)}</b></div><div class="kpi" style="--c:var(--hi)"><span>High risk</span><b>${fmt(h)}</b><small>${pct(h,L.length)}</small></div><div class="kpi" style="--c:var(--acc)"><span>Mean score</span><b>${L.length?Math.round(L.reduce((a,e)=>a+e.score,0)/L.length):'–'}</b></div></div>
 ${info(s.title)?`<div class="card" style="margin-top:10px">${info(s.title)}</div>`:''}
 ${L.length<5?'<div class="warn">Very few events. Do not build a profile on this alone.</div>':''}
 <p><button class="btn" ${act(()=>card(s.title,L))}>Make a profile card</button><button class="btn alt" ${act(()=>{const w=store.get('watch',[]);if(!w.some(x=>x.t===s.title)){w.push({t:s.title,ids:L.slice(0,400).map(e=>TXkey(e))});store.set('watch',w)}toast('Added to your watchlist')})}>☆ Watch</button></p>
 ${trend(L)}
 ${[['corr','Corridors'],['origin','Origin'],['seiz','Seized in'],['transport','Transport'],['drug','Commodity'],['conceal','Concealment'],['cover','Cover cargo'],['flag','Risk indicators'],['place','Places and ports'],['regime','Sanctions regime']].map(([d,l],i)=>`<details class="info" ${i<2?'open':''}><summary>${l}</summary><div>${bars(L,d,L,{top:6,color:COL[i%6]})}</div></details>`).join('')}
 <h2>Events <small>highest score first</small></h2>${eventList(L)}</div>`;
 el.classList.add('open');document.body.classList.add('lock');el.scrollTop=0}
function close(){stack=[];$('#drawer').classList.remove('open');document.body.classList.remove('lock')}
$('#shade').onclick=close;document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(stack.length)close();else if(window.MAPOFF)MAPOFF()});
const TXkey=e=>[e.seiz,e.drug,e.d,e.score,e.kg,e.arrests,e.reports,e.place,e.origin,e.transport].join('|');

/* profile card: plain text an officer can copy */
function card(title,L){
 const h=L.filter(e=>!e.band).length,line=(d,n=3)=>tally(L,d).slice(0,n).map(r=>`${r.k} (${r.n})`).join(', ')||'not reported';
 const flags=tally(L,'flag').slice(0,3).map(r=>r.k),con=tally(L,'conceal').slice(0,2).map(r=>r.k);
 const checks=uniq([...flags.flatMap(f=>KNOW[f]?.[1].slice(0,2)||[]),...con.flatMap(c=>CONCEAL[c]?.slice(0,1)||[])]).slice(0,6);
 const txt=`RISK PROFILE (DRAFT) – open-source, unverified
Subject: ${title}
Data: ${L.length} events, ${date(Math.min(...L.map(e=>e.d)))} to ${date(Math.max(...L.map(e=>e.d)))}; ${h} high risk (${pct(h,L.length)})

Commodity: ${line('drug')}
Corridors: ${line('corr')}
Origin: ${line('origin')}
Transport: ${line('transport')}
Concealment: ${line('conceal',2)}
Cover cargo: ${line('cover')}
Indicators: ${line('flag',4)}

Suggested checks:
${checks.map(c=>'- '+c).join('\n')||'- Standard procedure'}

Confidence: ${L.length<5?'very low':L.length<20?'low':'indicative'} (news reporting only)
Before use: verify against official seizure data (e.g. CEN/nCEN), set an owner and a review date.
Owner:
Review date:`;
 push({title:'Profile card',kind:title,list:L});
 $('#drawer .dc').innerHTML=`<textarea id="pc" aria-label="Profile card">${esc(txt)}</textarea><button class="btn" id="cp">Copy</button><p class="note">Edit the text before copying. It is a draft for an analyst to check, not an instruction to act.</p>`;
 $('#cp').onclick=()=>{const t=$('#pc');navigator.clipboard?.writeText(t.value).then(()=>toast('Copied')).catch(()=>{t.select();toast('Selected – copy it now')})}}
