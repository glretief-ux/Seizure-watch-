/* views */
const VIEWS=[['guide','How to use'],['brief','Briefing'],['matrix','Risk matrix'],['map','Map'],['three','3D dashboard ✦'],['screen','Check a shipment'],['methods','Methods'],['goods','Dual-use & sanctions'],['events','Events'],['playbook','Playbook']];
let view='brief';
const FS={days:0,cat:'',sp:'',drug:'',transport:'',country:'',band:'',q:''};
const card_=(title,body)=>`<div class="card"><h3>${title}</h3>${body}</div>`;
function applyFilters(){const q=FS.q.toLowerCase();
 F=EV.filter(e=>(!FS.days||e.d>LAST-FS.days)&&(!FS.cat||e.cat===FS.cat)&&(!FS.drug||e.drug===FS.drug)&&(!FS.sp||spIn(e))&&(!FS.transport||e.transport===FS.transport)&&(!FS.country||DIM.country.v(e).includes(FS.country))&&(!FS.band||BAND[e.band]===FS.band)&&(!q||(TX&&TX[e.i][0].toLowerCase().includes(q))))}
const WOODCAT='CITES protected timber';
const woodList=name=>EV.filter(e=>e.cat===WOODCAT&&e.drug===name);
// categories with a fixed list: every type is shown, also those with no report yet
const typeOptions=c=>TYPES[c].map(n=>[n,`${n} (${fmt(EV.filter(e=>e.cat===c&&e.drug===n).length)})`]);
const PCAT='Precursor chemical';
// chemicals grouped by how they are controlled
function precursorSelect(){const g={};for(const n of TYPES[PCAT]){const r=PREC[n]?PREC[n].regime:'Other';(g[r]=g[r]||[]).push(n)}
 const count=n=>EV.filter(e=>e.cat===PCAT&&e.drug===n).length;
 return`<select data-f="drug" class="${FS.drug?'on':''}" aria-label="Precursor chemical"><option value="">All ${Object.keys(PREC).length} precursor chemicals</option>${Object.keys(g).sort((a,b)=>(a==='Other')-(b==='Other')||a.localeCompare(b)).map(r=>`<optgroup label="${esc(r)}">${g[r].sort((a,b)=>a.localeCompare(b)).map(n=>`<option value="${esc(n)}" ${FS.drug===n?'selected':''}>${esc(n)} (${count(n)})</option>`).join('')}</optgroup>`).join('')}</select>`}
function precursorCard(){const r=PREC[FS.drug];if(!r)return'';const row=(k,v)=>v&&v.length?`<p><b>${k}:</b> ${esc([].concat(v).join(', '))}</p>`:'';
 return`<div class="card"><h3>${esc(FS.drug)}</h3>${row('Control',r.regime)}${row('CAS',r.cas)}${row('UN number',r.un)}${row('HS code',r.hs)}${row('Drugs made with it',r.drugs)}${row('Role',r.role)}${row('Legitimate uses',r.legit)}<p><a href="https://glretief-ux.github.io/Precursor-Chemical-ID/" target="_blank" rel="noopener">Open your Precursor Chemical ID tool ↗</a></p></div>`}
// every CITES-listed tree species; reports are usually written by trade name, so they attach to the species' trade group
const spRow=n=>WOODSP.find(r=>r[0]===n), groupOf=r=>TIMBER.find(t=>t.id===r[5]);
const spIn=e=>{const r=spRow(FS.sp);return!!r&&e.cat===WOODCAT&&(e.drug===groupOf(r).n||names(e,r[0]))};
const names=(e,sci)=>!!TX&&TX[e.i][0].toLowerCase().includes(sci.toLowerCase());
function pickSpecies(n){Object.assign(FS,{cat:WOODCAT,drug:'',sp:n});filterBar();render();scrollTo(0,0)}
function speciesSelect(){let g='',h='';for(const r of WOODSP){const x=r[0].split(' ')[0];if(x!==g){h+=(g?'</optgroup>':'')+`<optgroup label="${esc(x)}">`;g=x}h+=`<option value="${esc(r[0])}" ${FS.sp===r[0]?'selected':''}>${esc(r[0])}</option>`}
 return`<select data-f="sp" class="${FS.sp?'on':''}" aria-label="CITES wood species"><option value="">All ${WOODSP.length} CITES wood species</option>${h}</optgroup></select>`}
const spChips=list=>list.map(r=>`<button class="chip" ${act(()=>pickSpecies(r[0]))}>${esc(r[0])}</button>`).join(' ');
function speciesCard(){
 const r=spRow(FS.sp),t=groupOf(r),all=EV.filter(spIn),named=all.filter(e=>names(e,r[0])).length,row=(k,v)=>v?`<p><b>${k}:</b> ${esc(v)}</p>`:'',n=WOODSP.filter(x=>x[5]===r[5]).length;
 return`<div class="card"><h3><i>${esc(r[0])}</i> · Appendix ${r[1]}</h3>${row('Annotation',r[2])}${row('Listing note',r[3])}${row('Native to',r[4])}${row('Trade group',t.n)}<p class="warn">${all.length?`Reports shown: ${fmt(all.length)}. Naming this species: ${fmt(named)}.${all.length>named&&n>1?` The rest are ${esc(t.n)} reports that could be any of ${n} species.`:''}`:'No reports in the data for this species or its trade group yet.'}</p>${row('Heartwood',t.heart)}${row('How to tell it apart',t.key)}${row('Look-alikes',t.look)}<p><a href="https://glretief-ux.github.io/CITES-Timber-ID/docs/#t/${t.id}" target="_blank" rel="noopener">Open end-grain photos and full profile ↗</a></p><button class="chip" ${act(()=>pickSpecies(''))}>‹ All species</button></div>`}
function woodGuide(){return FS.sp?speciesCard():''}
function filterBar(){
 const sel=(k,label,opts)=>`<select data-f="${k}" class="${FS[k]?'on':''}" aria-label="${label}"><option value="">${label}</option>${opts.map(([v,t])=>`<option value="${esc(v)}" ${String(FS[k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
 const inCat=d=>d==='drug'&&FS.cat?EV.filter(e=>e.cat===FS.cat):EV;
 const names=d=>tally(inCat(d),d).map(r=>[r.k,r.k]),az=d=>names(d).sort((a,b)=>a[0].localeCompare(b[0]));
 $('#filters').innerHTML=sel('days','All dates',[[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days']])+sel('cat','All categories',az('cat'))+(FS.cat===WOODCAT?speciesSelect():FS.cat===PCAT?precursorSelect():TYPES[FS.cat]?sel('drug',`All ${TYPES[FS.cat].length} types`,typeOptions(FS.cat)):sel('drug',FS.cat==='Drugs'?'All drug types':FS.cat?'All in this category':'All commodities',az('drug')))+sel('transport','All transport',az('transport'))+sel('country','All countries',az('country'))+sel('band','All risk bands',BAND.map(b=>[b,b]))+`<input id="q" type="search" placeholder="Search headlines" value="${esc(FS.q)}" aria-label="Search headlines"><button class="chip" id="reset">Reset</button><span class="count" id="count"></span>`;
 $$('#filters select').forEach(s=>s.onchange=()=>{FS[s.dataset.f]=s.dataset.f==='days'?+s.value||0:s.value;s.classList.toggle('on',!!s.value);
  if(s.dataset.f==='cat'){FS.sp='';if(s.value===WOODCAT)FS.drug='';if(FS.drug&&s.value!==WOODCAT&&!EV.some(e=>e.drug===FS.drug&&(!FS.cat||e.cat===FS.cat)))FS.drug='';filterBar()}
  render()});
 let t;$('#q').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{FS.q=e.target.value;render()},250)};
 $('#reset').onclick=()=>{Object.assign(FS,{days:0,cat:'',sp:'',drug:'',transport:'',country:'',band:'',q:''});filterBar();render()}}
function render(){
 applyFilters();$('#count').textContent=fmt(F.length)+' events';
 $$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
 cancelAnimationFrame(MAP.raf);reg.length=0;if(view!=='map')MAP.full=false;
 if($('#drawer').classList.contains('open'))close();
 $('#view').innerHTML=F.length||view==='playbook'||view==='guide'||view==='screen'||view==='three'||view==='goods'?R[view]():(FS.cat===PCAT?precursorCard():'')+'<div class="card">No events match. Press Reset.</div>';
 if(view==='map')startMap();if(view==='goods')startGoods();if(view==='screen')runScreen()}

/* change between two windows, compared as share so wider collection does not fake a rise */
function signals(dim,win=30){
 const base=EV.filter(e=>(!FS.cat||e.cat===FS.cat)&&(!FS.drug||e.drug===FS.drug)&&(!FS.sp||spIn(e))&&(!FS.transport||e.transport===FS.transport)&&(!FS.country||DIM.country.v(e).includes(FS.country)));
 const now=base.filter(e=>e.d>LAST-win),was=base.filter(e=>e.d<=LAST-win&&e.d>LAST-2*win);
 const p=new Map(tally(was,dim).map(r=>[r.k,r.n]));
 return{now,list:tally(now,dim).filter(r=>r.n>=5).map(r=>{const o=p.get(r.k)||0;return{...r,o,x:o?(r.n/now.length)/(o/was.length):Infinity}}).filter(r=>r.x>=1.4).sort((a,b)=>b.x-a.x||b.n-a.n)}}
// a coloured panel with a title bar, used by the two Briefing sections
const panel=(c,icon,title,note,body)=>`<div class="card panel" style="--c:${c}"><header><i>${icon}</i><div><h3>${title}</h3><p>${note}</p></div></header>${body}</div>`;
function signalCard(c,icon,title,dim){const s=signals(dim),L=s.list.slice(0,6),max=Math.max(1,...L.map(r=>Math.max(r.n,r.o)));
 const cmp=r=>`<span class="cmp"><span class="tr"><u style="width:${100*r.n/max}%"></u></span><span class="tr was"><u style="width:${100*r.o/max}%"></u></span></span>`;
 return panel(c,icon,title,'Bright bar: last 30 days · grey: the 30 before',L.map((r,i)=>rankRow(i,r.k,r.x===Infinity?'<b class="up new">NEW</b>':`<b class="up">▲ ×${r.x.toFixed(1)}</b>`,`<strong>${fmt(r.n)}</strong> events now, ${fmt(r.o)} before`,cmp(r),act(()=>drill(r.k,has(dim,r.k),s.now,'Rising: '+DIM[dim].l+', last 30 days')))).join('')||'<p class="note">Nothing rising with 5 or more events.</p>')}

const R={
brief(){
 const h=F.filter(e=>!e.band),m=F.filter(e=>e.band===1),wk=F.filter(e=>e.d>LAST-7),routed=F.filter(e=>e.corr),ins=F.filter(e=>e.flags.includes('Insider indicator')),adv=F.filter(e=>e.flags.includes('Advanced concealment'));
 const k=(l,list,c,sub)=>`<button class="kpi" style="--c:${c}" ${act(()=>show(l,list,'From your current filters'))}><span>${l}</span><b>${fmt(list.length)}</b><small>${sub} ›</small></button>`;
 const pr=(wk.length?wk:F).filter(e=>(e.kg||e.oq||e.arrests)&&!overview(e)).sort((a,b)=>b.score-a.score||b.d-a.d).slice(0,8);
 const watch=store.get('watch',[]);
 return(FS.cat===WOODCAT?woodGuide():FS.cat===PCAT?precursorCard():'')+`<div class="kpis">${k('Events in view',F,'#4f8cff','open breakdown')}${k('High risk',h,'#ff4d6a',pct(h.length,F.length))}${k('Medium risk',m,'#ffb020',pct(m.length,F.length))}${k('Last 7 days',wk,'#38c6a3',date(LAST-6).slice(0,-5)+' onwards')}${k('Advanced concealment',adv,'#b983ff','method alerts')}${k('Insider indicators',ins,'#ff6b9d','integrity alerts')}${k('Full corridor known',routed,'#8fa3c4',pct(routed.length,F.length)+' of events')}</div>
 <h2>Look at these first <small>highest scores, last 7 days of data, with a quantity or arrest reported; overview articles left out · tap to expand</small></h2><div class="card">${pr.map(evHTML).join('')||'<p class="note">No report in the last 7 days of this selection gives a quantity or an arrest.</p>'}</div>
 <h2>What is rising <small>share of events, last 30 days against the 30 before (ignores date and band filters)</small></h2>
 <div class="grid">${signalCard('#38d9c5','⇄','Corridors','corr')}${signalCard('#a98bff','▣','Cover cargo','cover')}${signalCard('#ffb340','◆','Commodities','drug')}</div>
 <h2>Where the risk sits</h2><div class="grid">${panel('#38d9c5','⇄','Top corridors','Origin → destination or seizure country',bars(F,'corr'))}${panel('#ff5d7a','!','Risk indicators','What keeps showing up',bars(F,'flag'))}${panel('#ffb340','◆','Commodities','Most reported goods',bars(F,'drug'))}</div>
 <h2>High-risk reports per week</h2><div class="card">${trend(F)}</div>
 ${watch.length?`<h2>Your watchlist <small>saved on this device only</small></h2><div class="card">${watch.map((w,i)=>`<button class="chip" ${act(()=>{const s=new Set(w.ids);show(w.t,EV.filter(e=>s.has(TXkey(e))),'Saved snapshot')})}>${esc(w.t)}</button><button class="chip" aria-label="Remove ${esc(w.t)}" ${act(()=>{watch.splice(i,1);store.set('watch',watch);render()})}>✕</button> `).join('')}</div>`:''}
 <p class="warn">Open-source, unverified news. It shows where to look, not who is guilty. Never act against a person or nationality on this data.</p>`},

matrix(){
 const unit=MX.unit,items=new Map();
 for(const e of F)for(const a of DIM.drug.v(e))for(const b of DIM[unit].v(e)){if(a==='Unspecified')continue;const k=a+' × '+b;let r=items.get(k);if(!r)items.set(k,r={k,a,b,list:[]});r.list.push(e)}
 const risks=[...items.values()].filter(r=>r.list.length>=5);
 if(!risks.length)return matrixHead()+'<div class="card">Fewer than 5 events in every combination. Widen the filters.</div>';
 const rank=(key,out)=>{const v=risks.map(r=>r[key]).sort((a,b)=>a-b);for(const r of risks){const lo=v.indexOf(r[key]),hi=v.lastIndexOf(r[key]);r[out]=Math.min(5,1+Math.floor(5*(lo+hi)/2/v.length))}};
 for(const r of risks){r.n=r.list.length;r.s=r.list.reduce((a,e)=>a+e.score,0)/r.n}
 rank('n','L');rank('s','C');
 const zone=(l,c)=>l*c>=15?0:l*c>=8?1:2,Z=['#ff4d6a','#ffb020','#38c6a3'];
 let g='';for(let l=5;l>=1;l--){g+=`<span class="axis">${l}</span>`;for(let c=1;c<=5;c++){const inC=risks.filter(r=>r.L===l&&r.C===c);g+=`<button class="cell${MX.cell===l+','+c?' sel':''}" style="--z:${Z[zone(l,c)]}" ${inC.length?'':'disabled'} aria-label="Likelihood ${l}, consequence ${c}: ${inC.length} risks" ${act(()=>{MX.cell=MX.cell===l+','+c?'':l+','+c;render()})}>${inC.length||''}${inC.length?'<small>risks ›</small>':''}</button>`}}
 g+='<span></span>'+[1,2,3,4,5].map(i=>`<span class="axis">${i}</span>`).join('');
 const sel=MX.cell?risks.filter(r=>r.L+','+r.C===MX.cell):risks.slice().sort((a,b)=>b.L*b.C-a.L*a.C||b.n-a.n).slice(0,12);
 const treat=['Target: write a selectivity rule, examine with NII or physical search, brief officers, review in 30 days.','Monitor: sample checks, collect more information, review in 60 days.','Accept: routine controls, review quarterly.'];
 return matrixHead()+`<div class="grid"><div class="card"><h3>↑ Likelihood (how often reported) · Consequence → (mean risk score)</h3><div class="matrix">${g}</div></div>
 <div class="card"><h3>${MX.cell?'Risks in the selected cell':'Highest priority risks'} (tap to open)</h3>${sel.sort((a,b)=>b.L*b.C-a.L*a.C||b.n-a.n).map(r=>{const z=zone(r.L,r.C);return`<details class="info"><summary><span class="tag" style="--c:${Z[z]}">L${r.L} × C${r.C}</span> ${esc(r.k)}</summary><div><p>${r.n} events, mean score ${Math.round(r.s)}.</p><p><b>Suggested treatment.</b> ${treat[z]}</p><button class="btn" ${act(()=>show(r.k,r.list,'Risk matrix item'))}>Open evidence</button><button class="btn alt" ${act(()=>{stack=[];card(r.k,r.list)})}>Profile card</button></div></details>`}).join('')}</div></div>
 <p class="note">Likelihood and consequence are ranked 1–5 against the other combinations in view, so they are relative. “Likelihood” means how often the press reports it, which is not the same as how often it happens. Combinations under 5 events are left out.</p>`},

three(){return`<div class="three"><div><button class="btn" ${act(()=>{view='brief';render()})}>‹ Risk Desk</button><span class="note">Your original Seizure Watch 3D · it has its own filters</span></div><iframe src="three/index.html" title="Seizure Watch 3D"></iframe></div>`},

map(){return`<div class="tools"><button class="chip ${MAP.flat?'':'on'}" id="mg">Globe</button><button class="chip ${MAP.flat?'on':''}" id="mf">Flat map</button><button class="chip ${MAP.spin?'on':''}" id="ms">Spin</button><button class="chip ${MAP.arcs?'on':''}" id="ma">Routes</button><select class="chip" id="mm" aria-label="Colour by"><option value="seiz">Colour: seized in</option><option value="origin">Colour: origin</option><option value="transit">Colour: transit</option><option value="dest">Colour: destination</option></select></div>
 <div id="mapwrap" class="${MAP.full?'full':''}"><canvas id="map" aria-label="World map of seizure events"></canvas><div class="zbtns"><button id="zi" aria-label="Zoom in">＋</button><button id="zo" aria-label="Zoom out">－</button><button id="zr" aria-label="Reset zoom">⟲</button><button id="zf" aria-label="Full screen map">${MAP.full?'✕':'⛶'}</button></div></div><p class="note" id="hov">Pinch or use ＋ and － to zoom, drag to move, tap a country to open its profile. Arcs show the 25 most frequent corridors.</p>
 <div class="grid">${card_('Countries',bars(F,MAP.metric,null,{color:'#ff9f43'}))}${card_('Transit points',bars(F,'transit',null,{color:'#b983ff'}))}${card_('Corridors',bars(F,'corr',null,{color:'#2ec4b6'}))}</div>`},

screen(){
 const opt=(d,k)=>`<label>${k==='dest'?'Destination / seized in':DIM[d].l}<select data-s="${k}"><option value="">Any / unknown</option>${tally(EV,d).map(r=>r.k).sort().map(v=>`<option ${SC[k]===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
 return`<h2>Check a shipment against reported history</h2><div class="card"><div class="form">${opt('origin','origin')}${opt('transit','transit')}${opt('country','dest')}${opt('transport','transport')}${opt('cover','cover')}${opt('drug','drug')}</div><p><button class="btn alt" id="clr">Clear</button></p></div><div id="res"></div>
 <p class="warn">A match means the news has reported something similar. It does not mean this shipment is suspect. No match does not mean it is safe. The top filters also apply.</p>`},

goods(){
 const card=(cat,c)=>{const l=EV.filter(e=>e.cat===cat);return`<button class="kpi" style="--c:${c}" ${act(()=>show(cat,l,'Reported events'))}><span>${cat}: events</span><b>${l.length}</b><small>open ›</small></button>`};
 return`<h2>Dual-use and sanctioned goods</h2><div class="kpis">${card('Sanctioned goods','#ff4d6a')}${card('Dual-use goods','#b983ff')}</div>
 <p class="warn">Sanctions reports come from your Sanctions Seizure Watch data, which stops at 26 October 2026 and is mostly vessel and oil cases. Dual-use reporting is very thin because it has not been searched for directly. Few events does not mean low risk.</p>
 <h2>Screen goods <small>HS code or word, against the sanctions guide of ${window.SWGOODS.asof}</small></h2>
 <div class="card form"><label>HS code or goods description<input id="gq" type="search" placeholder="e.g. 8542, drone, gold" value="${esc(GQ)}"></label></div><div id="gres" style="margin-top:8px"></div>
 <h2>Dual-use red flags</h2><details class="info"><summary>What to look for</summary><div><ul>${RED.map(x=>`<li>${x}</li>`).join('')}</ul><p class="note">An indicator is a reason to check, not proof. Whether an item is controlled is decided by the current control list and the licensing authority.</p></div></details>`},

methods(){
 const block=(dim,keys)=>tally(F,dim).filter(r=>keys||true).map(r=>`<details class="info"><summary>${esc(r.k)} <span class="note">· ${fmt(r.n)} events · ${pct(r.h,r.n)} high</span></summary><div>${info(r.k)||''}<button class="btn" ${act(()=>show(r.k,F.filter(has(dim,r.k)),DIM[dim].l))}>Open evidence</button></div></details>`).join('')||'<p class="note">None in view.</p>';
 const tr=tally(F,'transport').map(r=>r.k),co=tally(F,'conceal').slice(0,8).map(r=>r.k);let max=1;
 const M=co.map(c=>tr.map(t=>{const l=F.filter(e=>e.transport===t&&e.conceal.includes(c));max=Math.max(max,l.length);return l}));
 return`<h2>Concealment × transport <small>tap a cell</small></h2><div class="card" style="overflow-x:auto"><table style="border-collapse:separate;border-spacing:3px;font-size:14.5px"><tr><td></td>${tr.map(t=>`<th style="font-weight:600">${esc(t)}</th>`).join('')}</tr>${co.map((c,i)=>`<tr><th style="text-align:right;font-weight:500;min-width:140px">${esc(c)}</th>${M[i].map((l,j)=>`<td><button ${l.length?act(()=>show(c+' · '+tr[j],l,'Concealment by transport')):'disabled'} style="width:100%;min-width:58px;height:34px;text-align:center;border-radius:6px;background:rgba(255,120,60,${l.length?.12+.85*Math.sqrt(l.length/max):.04})">${l.length||''}</button></td>`).join('')}</tr>`).join('')}</table></div>
 <div class="grid"><div><h2>Risk indicators <small>what to check</small></h2>${block('flag')}</div><div><h2>Concealment methods</h2>${block('conceal')}</div><div><h2>Cover cargo</h2>${tally(F,'cover').slice(0,20).map(r=>`<button class="row" style="--w:${100*r.n/tally(F,'cover')[0].n}%;--c:#b983ff" ${act(()=>show('Cover cargo: '+r.k,F.filter(has('cover',r.k)),'Cover cargo'))}><span>${esc(r.k)}</span><b>${r.n}</b></button>`).join('')||'<p class="note">None reported.</p>'}</div></div>`},

events(){return`<h2>Events <small>${fmt(F.length)} in view</small></h2><div class="tools"><button class="chip ${EVS==='score'?'on':''}" ${act(()=>{EVS='score';render()})}>Highest score</button><button class="chip ${EVS==='date'?'on':''}" ${act(()=>{EVS='date';render()})}>Newest</button></div><div class="card">${eventList(F,EVS)}</div>`},

guide(){
 const d=(t,b,open)=>`<details class="info" ${open?'open':''}><summary>${t}</summary><div>${b}</div></details>`;
 const go=(v,l)=>`<button class="btn alt" ${act(()=>{view=v;render();scrollTo(0,0)})}>${l} ›</button>`;
 return`<div class="guide"><h2>How to use the Risk Desk <small>a guide for law enforcement officers</small></h2>
 <div class="card"><p><b>What this is.</b> The Risk Desk reads open-source news and official press releases about seizures from around the world, and turns them into a picture you can use for risk profiling: which goods, which routes, which concealment methods and which cover cargo keep showing up, and where they are rising.</p>
 <p><b>What it is not.</b> It is not an intelligence database and it does not name suspects. Every report is unverified news. It tells you <b>where to look</b>, not <b>who is guilty</b>. Treat it as one input next to your own data, your manifest and declaration data, and your own intelligence.</p></div>

 <h2>Start here <small>five minutes</small></h2>
 ${d('1. Tap any bar, number or row','<p>Almost everything on the Risk Desk can be tapped. A panel opens with the reports behind the number. Tap a report to read its details: date, country, commodity, quantity, route, concealment, cover cargo, indicators and the original headline. Use the arrow in the panel to go back one step.</p>',1)}
 ${d('2. Set the filters at the top','<p>The bar under the buttons narrows <b>everything</b> on the page: dates (last 7, 30 or 90 days), category, commodity, transport mode, country, risk band, and a headline search. A highlighted filter is switched on. The number on the right shows how many events match. Press <b>Reset</b> to clear all of them.</p><p>Tip: choose a category first (for example Drugs, or CITES protected timber). The commodity list then changes to match it.</p>')}
 ${d('3. Read the Briefing','<p>Start on <b>Briefing</b>. The coloured cards count events by risk. Under them, <b>Look at these first</b> lists the highest-scoring reports of the last 7 days that give a quantity or an arrest. <b>What is rising</b> shows corridors, cover cargo and commodities that have grown against the 30 days before.</p>'+go('brief','Open Briefing'))}
 ${d('4. Check something specific','<p>Have a consignment in front of you? Use <b>Check a shipment</b>. Have a question about a country or a route? Use the <b>Map</b>. Not sure what to do? Tap <b>Need help? Ask Byte</b>, the blue helper at the bottom right, and type or speak your question.</p>'+go('screen','Check a shipment'))}
 ${d('5. Make it your own','<p><b>A−</b> and <b>A+</b> change the text size. <b>Light</b> and <b>Dark</b> switch the colours for bright or dim rooms. Your choices are remembered on your device.</p>')}

 <h2>What each button does</h2>
 ${d('Briefing',`<p>The daily overview. Seven counters (events in view, high risk, medium risk, last 7 days, advanced concealment, insider indicators, full corridor known). Each one opens the list behind it.</p><ul><li><b>Look at these first</b>: your priority list for the last 7 days of data.</li><li><b>What is rising</b>: share of events in the last 30 days against the 30 before. A bright bar is now, a grey bar is before. <b>NEW</b> means it was not seen in the earlier period. Only items with 5 or more events are shown.</li><li><b>Where the risk sits</b>: top corridors, risk indicators and commodities.</li><li><b>High-risk reports per week</b>: a trend line. Tap a week to open its reports.</li><li><b>Your watchlist</b>: shortcuts you saved yourself (see below).</li></ul>${go('brief','Open')}`)}
 ${d('Risk matrix',`<p>A standard risk matrix built from the news. Each cell is a combination of a commodity and a second factor that you choose above the grid: transport, corridor, concealment or country seized. <b>Likelihood</b> (up) is how often it is reported. <b>Consequence</b> (across) is the average risk score of those reports. Both are ranked 1 to 5 against the other combinations in view, so they are relative.</p><p>Red cells (Likelihood × Consequence 15 or more) suggest <b>Target</b>: write a selectivity rule, examine, brief officers, review in 30 days. Amber (8 or more) suggests <b>Monitor</b>: sample checks and review in 60 days. Green suggests <b>Accept</b>: routine controls. Tap a cell, then <b>Open evidence</b> or <b>Profile card</b>. Combinations with fewer than 5 events are left out.</p>${go('matrix','Open')}`)}
 ${d('Map',`<p>A world globe or a flat map. <b>Pinch or use ＋ and －</b> to zoom, drag to move, ⟲ to reset and ⛶ for full screen. Tap a country to open its profile. <b>Routes</b> draws arcs for the 25 most frequent corridors. The colour menu changes what the map shows: where goods were seized, origin, transit or destination. Below the map are ranked lists of countries, transit points and corridors. <b>Spin</b> turns the globe by itself.</p>${go('map','Open')}`)}
 ${d('3D dashboard ✦',`<p>Your original Seizure Watch 3D view, opened inside the Risk Desk. It has its own filters. Use <b>‹ Risk Desk</b> to come back.</p>${go('three','Open')}`)}
 ${d('Check a shipment',`<p>Pick what you know about a consignment: origin, transit, destination, transport mode, cover cargo and commodity. Leave unknowns as Any. The Risk Desk shows how often something similar has been reported and which reports match.</p><p class="warn">A match means the news has reported something similar. It does not make the shipment suspect. No match does not make it safe. Use it to decide whether a closer look is worth the time, never as the only reason.</p>${go('screen','Open')}`)}
 ${d('Methods',`<p>How consignments are being hidden and moved.</p><ul><li><b>Concealment × transport</b>: a heat grid. A darker cell means more reports of that method in that mode. Tap a cell for the reports.</li><li><b>Risk indicators</b>: warning signs to check, such as insider involvement, false declaration, repeat vessel or container, front company. Open one for what to look for and how to respond.</li><li><b>Concealment methods</b> and <b>Cover cargo</b>: what goods are used to hide others.</li></ul>${go('methods','Open')}`)}
 ${d('Dual-use & sanctions',`<p>Two extra categories: sanctioned goods and dual-use goods (items with both civil and military use). You can screen an HS code or a word, for example <i>8542</i> or <i>drone</i>, against the sanctions guide. The page also lists dual-use red flags.</p><p class="warn">Reporting here is thin. Few events does <b>not</b> mean low risk. Whether an item is controlled is decided by the current control list and the licensing authority.</p>${go('goods','Open')}`)}
 ${d('Events',`<p>Every report in your current filter as a list. Sort by <b>Highest score</b> or <b>Newest</b>. Tap a report to expand it. Duplicate articles about the same seizure are grouped as one event.</p>${go('events','Open')}`)}
 ${d('Playbook',`<p>The risk management cycle in six steps, how the score is built, the limits of the data, and a library of indicators.</p>${go('playbook','Open')}`)}

 <h2>Understanding the numbers</h2>
 ${d('The risk score and the bands','<p>Every event gets a score from 0 to 100 built from five capped parts: <b>method</b> (30), <b>network</b> (30), <b>route</b> (20), <b>scale</b> (10) and <b>commodity</b> (10). Size alone can never decide the score: weight is limited to 10 points.</p><p><b>High</b> is 50 or more, <b>Medium</b> is 25 or more, the rest is <b>Low</b>. For High, signs must appear in at least two of method, network and route. Missing information is never counted as risk.</p><p>The full breakdown is in the Playbook.</p>'+go('playbook','Playbook'))}
 ${d('The colours','<p><b>Red</b> is high risk, <b>amber</b> is medium and <b>green</b> is low. Purple marks method alerts such as advanced concealment, and pink marks insider indicators.</p>')}
 ${d('Why counts can mislead','<ul><li>The news reports what is found, not what passes through. A busy corridor in the news may simply be a well-reported one.</li><li>Countries with an active press, and languages that are searched, appear more often.</li><li>Software reads commodity, route and quantity from the text, and can be wrong. Open the original article to check.</li><li>Few reports name both origin and destination, so routes are under-counted.</li><li>The search has widened over time, so compare shares and trends, not raw totals.</li></ul>')}

 <h2>Working with the results</h2>
 ${d('Profile card','<p>Open any number, then press <b>Make a profile card</b>. You get a short text summary of the pattern (commodity, routes, methods, indicators, number of reports) that you can <b>Copy</b> into a briefing, a selectivity rule request or a message to colleagues. Give every profile an owner and a review date.</p>')}
 ${d('Watchlist','<p>In any opened panel, press <b>☆ Watch</b> to save that selection. It then appears on the Briefing under <b>Your watchlist</b>. It is saved on this device and browser only, so it does not follow you to another device.</p>')}
 ${d('Ask Byte','<p>Byte is the blue helper at the bottom right. Ask in plain words, for example <i>how many seizures involved Ghana</i>, or use the microphone. Byte answers and shows the matching events on the map together with the news articles.</p>')}

 <h2>How an officer can use it <small>practical examples</small></h2>
 ${d('Before a container arrives','<p>Filter by the commodity you are worried about and the transport mode. Look at the corridors and cover cargo that appear most, then compare them with your manifest data. If an arriving container matches a rising corridor and a typical cover cargo, that is a reason for closer document review or an examination. Use <b>Check a shipment</b> to see similar history. Note the hit rate afterwards, including empty examinations.</p>')}
 ${d('Preparing a training mission or a visit','<p>Filter by country. The Briefing, Map and Methods then show what is being seized there, by which methods and on which routes. Open the profile of the country from the Map and print or copy a profile card for your briefing notes.</p>')}
 ${d('Writing a risk profile or selectivity rule','<p>Use the Risk matrix to find the red cells. Open the evidence, read at least several of the original articles, and write the profile. Check it against your own data and official statistics before it goes live. Set a review date and record results.</p>')}
 ${d('Weekly intelligence briefing','<p>Set <b>Last 7 days</b> in the date filter. Read <b>Look at these first</b> and <b>What is rising</b>. Copy a profile card for the three most relevant items into your briefing.</p>')}
 ${d('Port, airport and postal screening','<p>Filter by transport mode (container, air, post, vessel). In <b>Methods</b>, see which concealment methods are reported for that mode, and use the indicator list as a checklist for officers on the ground.</p>')}
 ${d('Wildlife, timber, chemicals, sanctions','<p>Choose the category at the top. For <b>CITES protected timber</b> you can pick a species and see its listing and the reports. For <b>Precursor chemical</b> you can pick a chemical and see its control regime and identifiers. For sanctions and dual-use goods use the <b>Dual-use & sanctions</b> button.</p>')}

 <h2>Use it responsibly</h2>
 <div class="card"><ul><li>Every report is <b>unverified</b>. Always read the original source before you rely on it.</li><li>A pattern is a reason to check, not a reason to accuse. <b>Never act against a person, a company or a nationality because of this data alone.</b></li><li>Combine it with your own intelligence, declarations, scanning and examination results.</li><li>Follow your agency rules on handling and sharing information. Do not put classified or personal data into any tool that is not approved for it.</li><li>Record outcomes. A profile that does not produce results should be retired.</li></ul></div>

 <h2>How current is the data?</h2>
 <div class="card"><p>The collector searches news and official sites once a day and the Risk Desk on the GitHub Pages link is rebuilt after each run. The date range and event count under the title show how far the data goes. A copy saved somewhere else, such as a page inside another app, shows the data from the day it was saved.</p></div></div>`},

playbook(){
 const d=(t,b,open)=>`<details class="info" ${open?'open':''}><summary>${t}</summary><div>${b}</div></details>`;
 const go=(v,l)=>`<button class="btn alt" ${act(()=>{view=v;render();scrollTo(0,0)})}>${l} ›</button>`;
 return`<h2>Risk management cycle <small>how to use this desk</small></h2>
 ${d('1. Set the context','<p>Decide your border point, mode and priority commodities, then set the filters at the top.</p>',1)}
 ${d('2. Identify risks',`<p>Read “Look at these first” and “What is rising”.</p>${go('brief','Briefing')}`)}
 ${d('3. Analyse and evaluate',`<p>Place commodity and method combinations by likelihood and consequence.</p>${go('matrix','Risk matrix')}`)}
 ${d('4. Profile and target',`<p>Open any figure, then “Make a profile card”. Verify against official data before a rule goes live. Give every profile an owner and a review date.</p>${go('screen','Check a shipment')}`)}
 ${d('5. Treat','<p>Choose: target (examine), monitor (sample) or accept (routine). Match the control to the risk and your capacity.</p>')}
 ${d('6. Monitor and review','<p>Record the hit rate of each profile, including negative examinations. Retire profiles that do not perform. Feed results back to intelligence.</p>')}
 <h2>How the score works</h2>
 ${d('Five capped dimensions, 0 to 100','<ul><li><b>Method (30):</b> advanced concealment 15, legitimate or cover cargo 10, false declaration 8, container 5</li><li><b>Network (30):</b> insider 15, organised network 10, repeat vessel or container 10, front company 8, several drugs 5, intelligence-led 5</li><li><b>Route (20):</b> three or more countries or a named transit 15; emerging corridor, transhipment, route change 5 each</li><li><b>Scale (10):</b> very large for its commodity</li><li><b>Commodity (10):</b> tier 1 goods 10, others 5, cigarettes 0</li></ul><p><b>High</b> is 50+, <b>Medium</b> 25+, and High needs signs in two of method, network and route (Medium in one), otherwise the event drops a band. Missing information is never scored as risk.</p>')}
 ${d('Limits you must know','<ul><li>Sources are news and official press releases, not verified case files.</li><li>Countries with active media and searched languages appear more often.</li><li>Commodity, route, concealment and quantity are extracted by software and can be wrong. Check the article.</li><li>Few reports name both origin and destination, so route risk is under-counted.</li><li>Collection has widened over time, so compare shares, not raw counts.</li><li>The data is a snapshot. It does not refresh by itself.</li></ul>')}
 <h2>Indicator library</h2>${Object.keys(KNOW).map(k=>d(k,info(k))).join('')}`}
};
const MX={unit:'transport',cell:''};let EVS='score';
function matrixHead(){return`<h2>Risk matrix</h2><div class="tools">Commodity ×${[['transport','Transport'],['corr','Corridor'],['conceal','Concealment'],['seiz','Country seized']].map(([u,l])=>`<button class="chip ${MX.unit===u?'on':''}" ${act(()=>{MX.unit=u;MX.cell='';render()})}>${l}</button>`).join('')}</div>`}

/* shipment check */
const SC={origin:'',transit:'',dest:'',transport:'',cover:'',drug:''};
const SDIM={origin:'origin',transit:'transit',dest:'country',transport:'transport',cover:'cover',drug:'drug'};
function runScreen(){
 $$('[data-s]').forEach(s=>s.onchange=()=>{SC[s.dataset.s]=s.value;render()});
 $('#clr').onclick=()=>{for(const k in SC)SC[k]='';render()};
 const c=Object.entries(SC).filter(x=>x[1]),out=$('#res');
 if(!c.length){out.innerHTML='<p class="note">Choose at least one field. Two or three give the most useful answer.</p>';return}
 const hit=([k,v])=>e=>k==='dest'?(e.destn===v||e.seiz===v):has(SDIM[k],v)(e);
 const label=([k,v])=>`${k==='dest'?'Destination / seized in':DIM[SDIM[k]].l}: ${v}`;
 const all=F.filter(e=>c.every(x=>hit(x)(e)));
 const title=c.map(x=>x[1]).join(' · ');
 const hi=all.filter(e=>!e.band).length;
 let h=`<h2>Result</h2><div class="card"><b style="font-size:28px">${fmt(all.length)}</b> events match all your fields${all.length?` · ${hi} high risk (${pct(hi,all.length)})`:''}<p class="note">${all.length<5?'Too few to draw a conclusion. See each field on its own below.':all.length<20?'Low confidence. Read the articles.':'Enough to sketch a profile. Still verify.'}</p>${all.length?`<button class="btn" ${act(()=>show(title,all,'Shipment check'))}>Open evidence</button><button class="btn alt" ${act(()=>{stack=[];card(title,all)})}>Profile card</button>`:''}
 <h3 style="margin-top:12px">Each field on its own</h3>${c.map(x=>{const l=F.filter(hit(x));return`<button class="row" style="--w:${100*l.length/F.length}%" ${act(()=>show(label(x),l,'Shipment check field'))}><span>${esc(label(x))}</span><b>${fmt(l.length)}</b></button>`}).join('')}</div>`;
 if(all.length){const fl=tally(all,'flag').slice(0,4);
  h+=`<div class="grid" style="margin-top:12px">${card_('Commodities found',bars(all,'drug',all,{color:'#ff9f43'}))}${card_('Concealment seen',bars(all,'conceal',all,{color:'#b983ff'}))}<div>${fl.map(r=>`<details class="info"><summary>${esc(r.k)} <span class="note">${r.n}</span></summary><div>${info(r.k)}</div></details>`).join('')}</div></div>`}
 out.innerHTML=h}

/* goods screening */
let GQ='';
function startGoods(){
 const run=()=>{const q=GQ.trim().toLowerCase(),num=/^[\d .]+$/.test(q),code=q.replace(/\D/g,'');
  const hits=window.SWGOODS.items.map(i=>{if(!q)return{i,why:''};
   if(num){const m=code.length>=2&&i.hs.filter(h=>code.startsWith(h)||h.startsWith(code));return m&&m.length?{i,why:'HS '+m.slice(0,6).join(', ')}:null}
   return (i.n+' '+i.kw+' '+i.reg+' '+i.note).toLowerCase().includes(q)?{i,why:''}:null}).filter(Boolean);
  $('#gres').innerHTML=`<p class="note">${q?hits.length+' entries match':hits.length+' entries'}. A match is a prompt to check the legal text, not a finding. ${q&&!hits.length?'No match does not mean the goods are unrestricted. Check the legal annexes.':''}</p>`+hits.map(({i,why})=>`<details class="info"><summary><span class="tag ${i.lvl==='H'?'High':'Medium'}">${i.lvl==='H'?'Ban':'Licence / diligence'}</span> ${esc(i.n)} <span class="note">· ${esc(i.reg)}${why?' · '+esc(why):''}</span></summary><div><p>${esc(i.note)}</p><dl><dt>Legal basis</dt><dd>${esc(i.ins)}</dd><dt>Direction</dt><dd>${esc(i.dir)}</dd><dt>HS prefixes</dt><dd>${esc(i.hs.join(', ')||'No HS list here; see the legal text')}</dd>${i.partial?'<dt>Note</dt><dd>The annex lists specific codes only.</dd>':''}</dl>${/^https:\/\//.test(i.src)?`<a class="btn alt" href="${esc(i.src)}" target="_blank" rel="noopener noreferrer">Official source ↗</a>`:''}</div></details>`).join('')};
 $('#gq').oninput=e=>{GQ=e.target.value;run()};run()}

/* globe / flat map, drawn on canvas */
const MAP={lon:20,lat:15,zoom:1,full:false,flat:false,spin:true,arcs:true,metric:'seiz',raf:0,cent:{}};
function centroid(c){let best=c.p[0][0],a=0;for(const poly of c.p){const r=poly[0];const xs=r.map(p=>p[0]),ys=r.map(p=>p[1]),s=(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys));if(s>a){a=s;best=r}}
 return[best.reduce((s,p)=>s+p[0],0)/best.length,best.reduce((s,p)=>s+p[1],0)/best.length]}
const rad=Math.PI/180;
function startMap(){
 const cv=$('#map'),g=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);let w,h,drag=null,dirty=true;
 const size=()=>{w=cv.clientWidth;h=cv.clientHeight;cv.width=w*dpr;cv.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);dirty=true};size();
 new ResizeObserver(size).observe(cv);
 const R0=()=>Math.min(w,h)*.46*MAP.zoom,S=()=>Math.min(w/360,h/170)*MAP.zoom;
 const wrap=v=>((v+540)%360+360)%360-180;
 const proj=(lon,lat,lift=1)=>{if(MAP.flat)return[w/2+wrap(lon-MAP.lon)*S(),h/2-(lat-MAP.lat)*S(),1];
  const l=(lon-MAP.lon)*rad,p=lat*rad,p0=MAP.lat*rad,x=Math.cos(p)*Math.sin(l),y=Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(l),z=Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(l);
  let X=x,Y=y;if(z<0&&lift===1){const m=Math.hypot(x,y)||1;X=x/m;Y=y/m}
  return[w/2+X*R0()*lift,h/2-Y*R0()*lift,z]};
 const flatRing=(ring)=>{let prev=ring[0][0],x=wrap(prev-MAP.lon);return ring.map(([lo,la])=>{x+=wrap(lo-prev);prev=lo;return[w/2+x*S(),h/2-(la-MAP.lat)*S(),1]})};
 const inv=(px,py)=>{if(MAP.flat)return[wrap((px-w/2)/S()+MAP.lon),(h/2-py)/S()+MAP.lat];
  const x=(px-w/2)/R0(),y=(h/2-py)/R0(),r=Math.hypot(x,y);if(r>1)return null;const c=Math.asin(r),p0=MAP.lat*rad;if(!r)return[MAP.lon,MAP.lat];
  const lat=Math.asin(Math.cos(c)*Math.sin(p0)+y*Math.sin(c)*Math.cos(p0)/r),lon=MAP.lon*rad+Math.atan2(x*Math.sin(c),r*Math.cos(c)*Math.cos(p0)-y*Math.sin(c)*Math.sin(p0));
  return[((lon/rad+540)%360)-180,lat/rad]};
 const inside=(pt,ring)=>{let i=false;for(let a=0,b=ring.length-1;a<ring.length;b=a++){const[x1,y1]=ring[a],[x2,y2]=ring[b];if((y1>pt[1])!==(y2>pt[1])&&pt[0]<(x2-x1)*(pt[1]-y1)/(y2-y1)+x1)i=!i}return i};
 const at=(x,y)=>{const p=inv(x,y);if(!p)return null;return W.find(c=>c.p.some(poly=>inside(p,poly[0])))?.n};
 let counts,max;const recount=()=>{counts=new Map(tally(F,MAP.metric).map(r=>[r.k,r]));max=Math.max(1,...[...counts.values()].map(r=>r.n))};recount();
 const arcs=tally(F,'corr').slice(0,25).map(r=>{const[a,b]=r.k.split(' → ').map(n=>MAP.cent[n]);if(!a||!b)return null;
  const v=([lo,la])=>[Math.cos(la*rad)*Math.cos(lo*rad),Math.cos(la*rad)*Math.sin(lo*rad),Math.sin(la*rad)],A=v(a),B=v(b),om=Math.acos(Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])))||.001;
  const pts=[];for(let i=0;i<=48;i++){const t=i/48,s1=Math.sin((1-t)*om)/Math.sin(om),s2=Math.sin(t*om)/Math.sin(om),p=[0,1,2].map(j=>A[j]*s1+B[j]*s2);pts.push([Math.atan2(p[1],p[0])/rad,Math.asin(p[2])/rad,1+.18*om*Math.sin(Math.PI*t)/1.5])}
  return{pts,n:r.n,h:r.h}}).filter(Boolean);
 function draw(t){
  g.clearRect(0,0,w,h);
  if(!MAP.flat){const gr=g.createRadialGradient(w/2-R0()*.3,h/2-R0()*.3,R0()*.1,w/2,h/2,R0());gr.addColorStop(0,'#17306a');gr.addColorStop(1,'#081333');g.fillStyle=gr;g.beginPath();g.arc(w/2,h/2,R0(),0,7);g.fill();g.strokeStyle='#4f8cff88';g.stroke()}
  for(const c of W){const r=counts.get(c.n),v=r?Math.log(1+r.n)/Math.log(1+max):0;
   g.fillStyle=r?`hsl(${48-48*v} 92% ${34+20*v}%)`:'#1d2d52';g.strokeStyle='#5d79b055';g.lineWidth=.6;
   for(const poly of c.p){const ring=poly[0];const P=MAP.flat?flatRing(ring):ring.map(p=>proj(p[0],p[1]));if(!MAP.flat&&P.every(p=>p[2]<0))continue;
    const shifts=[0];if(MAP.flat){const xs=P.map(p=>p[0]);if(Math.min(...xs)<0)shifts.push(360*S());if(Math.max(...xs)>w)shifts.push(-360*S())}
    for(const o of shifts){g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0]+o,p[1]):g.moveTo(p[0]+o,p[1]));g.closePath();g.fill();g.stroke()}}}
  if(MAP.arcs)for(const a of arcs){g.strokeStyle=a.h/a.n>.15?'#ff4d6acc':'#5ff0d0bb';g.lineWidth=1+Math.min(4,Math.sqrt(a.n)/2);g.beginPath();let pen=false,prev;
   const P=a.pts.map(p=>proj(p[0],p[1],MAP.flat?1:p[2]));
   for(const p of P){const vis=(MAP.flat||p[2]>0)&&!(prev&&Math.abs(p[0]-prev[0])>180*S());if(vis&&pen)g.lineTo(p[0],p[1]);else if(vis||MAP.flat)g.moveTo(p[0],p[1]);pen=MAP.flat||p[2]>0;prev=p}
   g.stroke();const d=P[Math.floor((t/60+a.n*7)%49)];if(MAP.flat||d[2]>0){g.fillStyle='#fff';g.beginPath();g.arc(d[0],d[1],2.4,0,7);g.fill()}}
 }
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const loop=t=>{if(!cv.isConnected)return;if(MAP.spin&&!drag&&!still&&!MAP.flat){MAP.lon=(MAP.lon+.08+540)%360-180;dirty=true}if(dirty||(MAP.arcs&&!still)){draw(t);dirty=false}MAP.raf=requestAnimationFrame(loop)};MAP.raf=requestAnimationFrame(loop);
 const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 const clampLat=v=>Math.max(-75,Math.min(80,v));
 /* zoom about a screen point so the place under the fingers stays put */
 const zoom=(f,px=w/2,py=h/2)=>{const before=MAP.flat?inv(px,py):null;MAP.zoom=Math.max(.8,Math.min(24,MAP.zoom*f));
  if(before){MAP.lon=wrap(before[0]-(px-w/2)/S());MAP.lat=clampLat(before[1]-(h/2-py)/S())}
  if(MAP.zoom>1.3&&MAP.spin){MAP.spin=false;$('#ms').classList.remove('on')}dirty=true};
 const pan=(dx,dy)=>{const k=MAP.flat?1/S():1/(R0()*rad);MAP.lon=wrap(MAP.lon-dx*k);MAP.lat=clampLat(MAP.lat+dy*k);dirty=true};
 const P=new Map();let span=0,mid=null;
 const two=()=>{const[a,b]=[...P.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}};
 cv.onpointerdown=e=>{P.set(e.pointerId,xy(e));cv.setPointerCapture(e.pointerId);
  if(P.size===1)drag={moved:0};else if(P.size===2){const t=two();span=t.d;mid=t.m;if(drag)drag.moved=99}};
 cv.onpointermove=e=>{const now=xy(e),old=P.get(e.pointerId);
  if(old){P.set(e.pointerId,now);
   if(P.size===2){const t=two();pan(t.m[0]-mid[0],t.m[1]-mid[1]);zoom(t.d/span,...t.m);span=t.d;mid=t.m}
   else if(P.size===1&&drag){const dx=now[0]-old[0],dy=now[1]-old[1];drag.moved+=Math.abs(dx)+Math.abs(dy);pan(dx,dy)}}
  else{const n=at(...now),r=n&&counts.get(n);$('#hov').textContent=n?`${n}: ${r?r.n+' events, '+r.h+' high. Tap to open.':'no events in this view'}`:'Pinch to zoom, drag to move, tap a country to open its profile.';cv.style.cursor=r?'pointer':'grab'}};
 const up=e=>{if(!P.delete(e.pointerId))return;if(P.size)return;const tap=e.type==='pointerup'&&drag&&drag.moved<8;drag=null;if(!tap)return;const n=at(...xy(e));if(!n)return;const l=F.filter(has('country',n));l.length?show(n,l,'Country profile: every role'):toast('No events for '+n+' in this view')};
 cv.onpointerup=up;cv.onpointercancel=up;
 cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.15:.87,...xy(e))};
 cv.ondblclick=e=>{if(!$('#drawer').classList.contains('open'))zoom(1.8,...xy(e))};
 $('#zi').onclick=()=>zoom(1.6);$('#zo').onclick=()=>zoom(1/1.6);
 $('#zr').onclick=()=>{Object.assign(MAP,{zoom:1,lon:20,lat:15});dirty=true};
 $('#zf').onclick=()=>{MAP.full=!MAP.full;$('#mapwrap').classList.toggle('full',MAP.full);$('#zf').textContent=MAP.full?'✕':'⛶'};
 const tog=(id,fn)=>$(id).onclick=()=>{fn();$('#mg').classList.toggle('on',!MAP.flat);$('#mf').classList.toggle('on',MAP.flat);$('#ms').classList.toggle('on',MAP.spin);$('#ma').classList.toggle('on',MAP.arcs);dirty=true};
 tog('#mg',()=>MAP.flat=false);tog('#mf',()=>MAP.flat=true);tog('#ms',()=>MAP.spin=!MAP.spin);tog('#ma',()=>MAP.arcs=!MAP.arcs);
 $('#mm').value=MAP.metric;$('#mm').onchange=e=>{MAP.metric=e.target.value;render()}}

window.MAPOFF=()=>{if(MAP.full)$('#zf')?.click()};

/* load */
(async()=>{try{
 const j=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
 [D,W]=await Promise.all([j('data.json'),j('world.json')]);
 d0=Date.parse(D.d0+'T00:00:00Z');
 EV=D.ev.map((r,i)=>{const origin=N('country',r[3]),destn=N('country',r[5]),seiz=N('country',r[6]),to=destn||seiz;
  return{i,d:r[0],cat:N('cat',r[1]),drug:N('drug',r[2])||'Unspecified',origin,transit:r[4].map(x=>N('country',x)),destn,seiz,place:N('place',r[7]),transport:N('transport',r[8]),conceal:r[9].map(x=>N('conceal',x)),cover:r[10].map(x=>N('cover',x)),flags:r[11].map(x=>N('flag',x)),dims:r[12],score:r[13],band:r[14],kg:r[15],oq:r[16],unit:N('unit',r[17]),arrests:r[18],reports:r[19],infra:r[20],regime:r[21]||[],corr:origin&&to&&origin!==to?origin+' → '+to:''}});
 LAST=Math.max(...EV.map(e=>e.d));
 for(const c of W)MAP.cent[c.n]=centroid(c);
 $('#span').textContent=`Open-source seizure reporting · ${date(0)} to ${date(LAST)} · ${fmt(EV.length)} events · unverified`;
 $('#nav').innerHTML=VIEWS.map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('');
 $$('#nav button').forEach(b=>b.onclick=()=>{view=b.dataset.v;render();scrollTo(0,0)});
 filterBar();render();
 j('text.json').then(t=>{TX=t;const open=$('#drawer').classList.contains('open');if(!open&&view!=='screen')render()}).catch(()=>toast('Headlines could not be loaded'));
}catch(e){$('#view').innerHTML='<div class="card">Could not load the data: '+esc(e.message)+'</div>'}})();
