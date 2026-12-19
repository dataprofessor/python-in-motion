const libraries={{libraries}}, short={{short}}
const $=s=>document.getElementById(s),fmt=x=>x.toLocaleString('en-US'),pct=x=>(x>0?'+':'')+x.toFixed(1)+'%',tone=x=>x<0?'down':'up'
function compact(x){
 for(let [f,s] of [[1e9,'B'],[1e6,'M'],[1e3,'K']])if(x>=f)return Number((x/f).toFixed(x/f>=100?1:2))+s
 return fmt(x)
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const cats=Array.from(new Set(libraries.map(l=>l.c)))
const groups=cats.map((c,i)=>{
 let items=libraries.filter(l=>l.c===c)
 for(const l of items){l.i=i;l.d=sum(l.days.slice(30));l.b=sum(l.days.slice(0,30));l.g=100*(l.d/l.b-1)}
 let d=sum(items.map(l=>l.d)),b=sum(items.map(l=>l.b))
 return {c,i,k:'group'+i,n:short[i],items,d,b,g:100*(d/b-1)}
})
const byKey=Object.fromEntries([...groups,...libraries].map(l=>[l.k,l]))
const colors=['#56ebce','#b597ff','#ffb34d','#69cdff','#ff80a3','#acf076','#ee95eb','#f9d563','#92b8ff','#ff9379']
const color=i=>colors[i%10]
const path=(i,r)=>[
 'M0 '+(-r)+'a'+r+' '+r+' 0 1 0 .001 0Z',
 'M0 '+(-1.25*r)+' L'+1.2*r+' 0 0 '+1.25*r+' '+(-1.2*r)+' 0Z',
 'M0 '+(-r*1.3)+' L'+r*1.2+' '+r+' '+(-r*1.2)+' '+r+'Z',
 'M'+(-r)+' '+(-r)+'h'+(r*2)+'v'+(r*2)+'h'+(-r*2)+'Z',
 'M0 '+(1.3*r)+' L'+1.2*r+' '+(-r)+' '+(-1.2*r)+' '+(-r)+'Z',
 'M'+(-1.2*r)+' 0 L'+(-.6*r)+' '+(-r)+' '+(.6*r)+' '+(-r)+' '+(1.2*r)+' 0 '+(.6*r)+' '+r+' '+(-.6*r)+' '+r+'Z'
][2*Math.floor(i/10)+i%2]
function icon(i){return '<svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true"><path fill="'+color(i)+'" d="'+path(i,5)+'"/></svg>'}
const phone=matchMedia('(max-width:960px)')
let mode='overview',focus=groups[0].items[0]
for(let g of groups)$('category').add(new Option(g.c,g.c))
const defaultDensity={{default}}
let rankLimit=10,overviewN=defaultDensity
$('densitySelect').value=String(overviewN)
$('densitySelect').onchange=()=>{
 overviewN=Number($('densitySelect').value)
 if(focus.r>overviewN)focus=groups[focus.i].items[0]
 refresh()
 showResults()
}
const snapshot={{snapshot}}
const names={d:'PyPI downloads',g:'Download growth',stars:'GitHub stars',momentum:'change in new stars',people:'GitHub contributors'}
const axisNames={...names,d:'30-day downloads',g:'30-day download growth',momentum:'Change in new stars · Nov − Oct'}
let rank='d',vertical='g'
const custom=()=>rank!=='d'||vertical!=='g'
const fieldName=k=>({d:'Downloads',stars:'Stars',people:'Contributors',momentum:'Δ new ★',g:'Growth'})[k]
const value=(k,v,full=false)=>v==null?'—':k==='momentum'?(v>0?'+':'')+fmt(v):k==='g'?pct(v):full?fmt(v):compact(v)
const describe=l=>vertical==='momentum'?value('stars',l.matchedStars??l.stars,true)+' stars · Oct '+value('oct',l.oct,true)+' → Nov '+value('nov',l.nov,true)+' new stars'+(l.items?' · '+l.matched+'/10 matched':''):[rank,vertical].map(k=>value(k,l[k],true)+' '+names[k]).join(' · ')
function notes(){
 if(vertical==='momentum')return libraries.filter(l=>l.momentum!=null).length+' of '+libraries.length+' packages have both months. Δ new ★ compares November with October. A dash means missing data. A decline means fewer new stars.'
 const keys=[rank,vertical]
 return (keys.includes('people')?'Contributors can appear in multiple repositories. ':'')+(keys.includes('g')?'Growth compares consecutive 30-day download totals. ':'')+(keys.includes('stars')?'Stars as of Dec {{gh_day}}, 2026.':'')
}
for(const button of document.querySelectorAll('[data-pair]')){
 button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return
  for(const b of document.querySelectorAll('[data-pair]'))b.setAttribute('aria-pressed',b===button)
  setAxes(...button.dataset.pair.split(','))
 }
}
const questions={
 stars:['Under the radar','Visibility gap','Downloads can include automated installs and dependencies. Stars reflect repository visibility. A large gap is a reason to investigate, not proof that a library is undervalued.'],
 g:['Download growth','Growth','Growth compares Nov 17–Dec 16 with Oct 18–Nov 16, 2026. Check the prior total because a small starting point can amplify the growth rate.'],
 people:['Contributor participation','Contributors','GitHub counts linked contributor accounts over the repository’s history. These totals can undercount contributors on large projects and include people who are no longer active.'],
 momentum:['Star momentum','Δ new stars','November additions minus October additions, as reported by OpenDigger. The months have 30 and 31 days respectively. Unstars are unavailable, so this measures changes in additions only.']
}
const subject=l=>l.items?l.c:l.n
const gapText=n=>(n>0?'+':'')+n.toFixed(1)
function chartRows(){
 return mode==='trends'?groups:mode==='category'?groups[focus.i].items:libraries.filter(l=>l.r<=overviewN)
}
function evaluateRows(input){
 const rows=input.filter(l=>l[vertical]!=null)
 const mx=median(rows.map(l=>l.d)),my=median(rows.map(l=>l.stars))
 function percentile(l,key){
  const lower=rows.filter(t=>t[key]<l[key]).length
  const ties=rows.filter(t=>t[key]===l[key]).length
  return rows.length<2?50:100*(lower+(ties-1)/2)/(rows.length-1)
 }
 const sorted=rows.map(l=>{
  if(vertical!=='stars')return {l,score:l[vertical]}
  const dp=percentile(l,'d'),sp=percentile(l,'stars')
  return {l,dp,sp,score:Number((dp-sp).toFixed(10)),match:l.d>mx&&l.stars<my}
 }).sort((a,b)=>b.score-a.score||b.l.d-a.l.d||a.l.k.localeCompare(b.l.k))
 const hits=sorted.filter(r=>r.match)
 const lit=vertical==='stars'?hits:sorted.slice(0,3)
 return {sorted,hits,lit:new Set(lit.map(r=>r.l.k)),mx,my}
}
const lead=document.querySelector('header .lead')
const growthLeader=groups.slice().sort((a,b)=>b.g-a.g)[0]
const fastest=libraries.filter(l=>l.r<=defaultDensity).sort((a,b)=>b.g-a.g)[0]
const explainable=groups.find(g=>g.c==='Explainable ML')?.items[0]
const originalLead=growthLeader.c+' led category growth at '+pct(growthLeader.g)+'. '+(explainable?explainable.n+' led <a href="#explainable-ml">Explainable ML</a> with '+compact(explainable.d)+' downloads.':fastest.n+' downloads grew '+fastest.g.toFixed(1)+'%.')
function insight(rows){
 const {sorted,hits,mx,my}=evaluateRows(rows)
 const l=sorted[0].l,n=rows.length,unit=l.items?'categories':'libraries'
 if(vertical==='stars'){
  const first=hits[0]
  const tied=hits.filter(h=>h.score===first.score)
  const winners=tied.length>2?tied.length+' '+unit:tied.map(h=>subject(h.l)).join(' and ')
  return hits.length+' of '+n+' '+unit+' have above-median downloads and below-median GitHub stars. '+(first?'Look in the lower right. '+winners+(tied.length===1?' has':' share')+' the largest visibility gap ('+gapText(first.score)+' percentile points).':'No points meet both conditions in this view.')
 }
 if(vertical==='g')return subject(l)+(l.g>0?' grew fastest':' had the highest growth rate')+' ('+pct(l.g)+'), from '+compact(l.b)+' to '+compact(l.d)+' downloads. '+rows.filter(r=>r.g>0).length+' of '+n+' '+unit+' grew.'
 if(vertical==='people')return subject(l)+' led with '+fmt(l.people)+' contributor accounts '+(l.items?'summed across repositories':'over the repository’s history')+'. The median was '+fmt(median(rows.map(r=>r.people)))+'.'
 return rows.filter(r=>r.momentum>0).length+' of '+n+' '+unit+' gained more stars in November than in October. '+subject(l)+' led with '+fmt(l.oct)+' → '+fmt(l.nov)+' new stars ('+value('momentum',l.momentum)+').'
}
function renderAnswers(){
 const all=mode==='rankings', trends=mode==='trends', overview=mode==='overview',radar=vertical==='stars'
 const [title,metric,note]=questions[vertical]
 const unit=trends?'categories':'libraries'
 const scope=trends?'Category totals':overview?'Overview':all?'Within each category':groups[focus.i].c
 const cards=$('cards')
 cards.className=all?'rankings answers':'answers'
 $('cats').classList.toggle('allRanks',all)
 $('limit').hidden=!all
 $('chartBody').hidden=all
 $('eyebrow').textContent=scope
 const rules=radar?'A match requires more downloads and fewer stars than the respective medians. The visibility gap is the download percentile minus the star percentile, in points. ':''

 if(vertical==='g'){
  if(lead.innerHTML!==originalLead)lead.innerHTML=originalLead
 }else lead.textContent={
  stars:'Which libraries get frequent downloads but relatively few GitHub stars?',
  people:'Which repositories have attracted the most contributors over their lifetime?',
  momentum:'Which repositories gained more stars in November than in October?'
 }[vertical]
 const extras=vertical==='g'?(trends?' Each row names the largest contributor to the gain or loss.':' Daily bars show the prior 30 days in gray and the latest 30 in mint, scaled to each library’s peak.'):trends?(vertical==='people'?' People contributing to multiple repositories can be counted more than once.':vertical==='momentum'?' Counts use matched repositories only.':''):''
 if(all){
  $('sectionTitle').textContent=title+' by category'
  $('story').textContent='Each category ranks its own ten libraries by '+metric.toLowerCase()+'. '+rules+(radar?'Mint dots mark matches. ':'')+note
  cards.innerHTML=groups.map(g=>{
   const {sorted,hits}=evaluateRows(g.items)
   const peak=Math.max(1,...sorted.map(r=>Math.abs(r.score)))
   return `<section class="card" style="--accent:${color(g.i)}"><button class="cat" data-go="${g.i}">${icon(g.i)}<span>${g.c}</span>↗</button>
   <small>${radar?hits.length+' matches · ':''}${Math.min(rankLimit,sorted.length)} of ${sorted.length} ranked by ${metric.toLowerCase()}${vertical==='momentum'?' · '+(10-sorted.length)+' missing':''}</small>
   ${sorted.slice(0,rankLimit).map(({l,score,match},i)=>`<button class="item mini" data-key="${l.k}" title="${describe(l)}"><span>${i+1}</span><span>${match?'<em aria-label="Under the radar">●</em> ':''}${l.n}<i style="--portion:${100*Math.abs(score)/peak}%;--accent:${score<0?'#ff9378':color(g.i)}"></i></span><span class="${score<0?'down':''}">${radar?gapText(score):value(vertical,score,true)}</span></button>`).join('')}</section>`
  }).join('')
  return
 }
 const pool=chartRows(),{sorted,hits,lit}=evaluateRows(pool)
 const source=radar?hits:sorted
 const list=overview?source.slice(0,10):source
 const n=list.length
 $('sectionTitle').textContent=radar?(n===0?'No matches in this view':(n<source.length?'Top ':'')+n+' '+(n===1?(trends?'category':'library'):unit)+' under the radar'):title+' · '+(n<source.length?'Top ':'')+n+' '+unit
 $('story').textContent='Compared across the '+sorted.length+' '+unit+' plotted above. '+rules+(radar?'Ties are ordered by downloads. ':'Ranked by '+metric.toLowerCase()+'. ')+note+extras
 const heads={stars:['Downloads','GitHub stars','Gap (pts)'],people:['GitHub stars','Contributors'],g:['Prior 30 days','Last 30 days','Growth'],momentum:['New ★ · Oct','New ★ · Nov','Δ new stars']}[vertical]
 const peak=Math.max(1,...list.map(r=>Math.abs(r.score)))
 const header=['#',trends?'Category':'Library',...heads]
 cards.innerHTML=n?`<div class="panel results ${vertical}"><div class="result head">${header.map(h=>'<span>'+h+'</span>').join('')}</div>`+list.map(({l,score,dp,sp},i)=>{
  let detail=trends?(vertical==='momentum'?l.matched+'/10 repositories':'10 libraries'):l.c
  if(trends&&vertical==='g'){
   const driver=l.items.slice().sort((a,b)=>(l.g<0?-1:1)*((b.d-b.b)-(a.d-a.b)))[0]
   detail=l.items.filter(r=>r.g>0).length+'/10 grew · '+driver.n+' '+(driver.d>=driver.b?'+':'−')+compact(Math.abs(driver.d-driver.b))
  }
  const cells=radar?[compact(l.d),compact(l.stars),gapText(score)]:vertical==='g'?[compact(l.b),compact(l.d),pct(l.g)]:vertical==='people'?[compact(l.stars),fmt(l.people)]:[fmt(l.oct),fmt(l.nov),value('momentum',score)]
  return `<button class="result" ${trends?'data-go="'+l.i+'"':'data-key="'+l.k+'"'} title="${describe(l)}" style="--accent:${color(l.i)}"><span>${i+1}</span><span>${subject(l)}<small>${detail}</small>${!trends&&vertical==='g'?historyBars(l):''}<i class="meter" style="--value:${100*Math.abs(score)/peak}%;--accent:${score<0?'#ff9378':color(l.i)}"></i></span>${cells.map((v,j)=>`<span class="${j===cells.length-1?tone(score):''}"><small class="mobileKey">${heads[j]}</small>${v}${radar&&j<2?'<small>Percentile '+(j?sp:dp).toFixed(1)+'</small>':''}</span>`).join('')}</button>`
 }).join('')+'</div>':'<p>Try another category or switch to Overview to compare a broader selection.</p>'
}

function focusDetails(l){
 if(vertical!=='stars')return describe(l)
 const row=evaluateRows(chartRows()).sorted.find(r=>r.l===l)
 return row?compact(l.d)+' downloads · '+compact(l.stars)+' stars · '+gapText(row.score)+' pts · '+(row.match?'Under the radar':'Outside target'):describe(l)
}

for(const l of libraries)Object.assign(l,snapshot[l.k])
for(const t of groups){
 const unique=[...new Map(t.items.map(l=>[l.url,l])).values()]
 const paired=unique.filter(l=>l.momentum!=null)
 t.matched=paired.length
 t.matchedStars=sum(paired.map(l=>l.stars))
 for(const k of ['oct','nov','momentum'])t[k]=paired.length?sum(paired.map(l=>l[k])):null
 for(const k of ['stars','people'])t[k]=sum(unique.map(l=>l[k]))
}
function setAxes(x,y){
 rank=x;vertical=y

 for(const g of groups){
  g.items.sort((a,b)=>b[rank]-a[rank]||b.d-a.d)
  g.items.forEach((l,i)=>l.r=i+1)
 }
 if(mode==='overview'&&focus.r>overviewN)focus=groups[focus.i].items[0]
 $('query').value=''
 if(!phone.matches)showResults()
 refresh()
}
function historyBars(l){
 const peak=Math.max(...l.days)
 return '<span class="history" role="img" aria-label="60 days of downloads">'+l.days.map((d,i)=>'<i style="height:'+100*d/peak+'%" title="'+new Date(Date.UTC(2026,9,18+i)).toISOString().slice(0,10)+' · '+fmt(d)+'"></i>').join('')+'</span>'
}
function deepDive(){renderAnswers()}
function expanded(open){
 $('explorer').classList.toggle('expanded',open)
 $('mobile').setAttribute('aria-expanded',open)
}
$('mobile').onclick=()=>expanded(!$('explorer').classList.contains('expanded'))
function layout(){
 if(phone.matches)$('slot').append($('explorer'))
 else document.querySelector('main').append($('explorer'))
 draw()
}
function showResults(){
 if(phone.matches)expanded(false)
 if($('plot').getBoundingClientRect().top<0)$('plot').scrollIntoView({block:'start'})
}
function clearSearch(){
 $('query').value=''
 $('matches').replaceChildren()
}
$('showLabels').onchange=()=>{
 $('graph').classList.toggle('hideLabels',!$('showLabels').checked)
 $('tip').hidden=true
}
function refresh(){
 $('density').hidden=mode!=='overview'
 $('labelOption').hidden=mode==='rankings'
 if(mode==='rankings'&&location.hash!=='#rankings')history.replaceState(null,'','#rankings')
 if(mode!=='rankings'&&location.hash==='#rankings')history.replaceState(null,'','#plot')
 $('category').value=mode==='category'?focus.c:''
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===mode)
 const question=document.querySelector('[data-pair][aria-pressed=true]').firstChild.textContent
 const view=document.querySelector('[data-view][aria-pressed=true]').textContent
 $('summary').textContent=question+' · '+view+(mode==='overview'?' · Top '+overviewN:'')
 $('highlightTitle').textContent=mode==='trends'?'Explore a category':'Library highlight'
 $('highlight').style.removeProperty('--point')
 $('selection').classList.remove('selected')
 $('selection').textContent=mode==='trends'?'Select a category to explore its ten libraries.':'Select a point on the chart below to see library details and links.'
 clearSearch()
 deepDive()
 draw()
}
function markSelection(){
 for(const row of document.querySelectorAll('#cards .result[data-key]'))row.setAttribute('aria-pressed',row.dataset.key===focus.k&&$('selection').classList.contains('selected'))

 if(mode==='trends')return
 for(const node of $('graph').querySelectorAll('[data-id]')){
  const active=$('selection').classList.contains('selected')&&node.dataset.id===focus.k
  node.setAttribute('aria-pressed',active)
 }
}
function choose(l,origin){
 focus=l
 if(origin!=='point'&&!(origin==='card'&&mode!=='rankings')){
  mode='category'
  refresh()
 }
 $('highlight').style.setProperty('--point',color(l.i))
 $('selection').classList.add('selected')
 markSelection()
 $('selection').innerHTML=`<strong>${l.n}</strong><span>${focusDetails(l)}</span><nav><a href="https://pypi.org/project/${l.k}/" target="_blank" rel="noopener">PyPI ↗</a><a href="${l.url}" target="_blank" rel="noopener">GitHub ↗</a><a href="https://pypistats.org/packages/${l.k}" target="_blank" rel="noopener">PyPI Stats ↗</a></nav>`
 if(origin!=='point')showResults()
}
function category(i,jump=false){
 focus=groups[i].items[0];mode='category'
 refresh()
 if(jump)showResults()
}
$('cards').onclick=ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 if(b.dataset.key)choose(byKey[b.dataset.key],'card')
 else category(+b.dataset.go,true)
}
$('category').onchange=()=>{
 if($('category').value)category(cats.indexOf($('category').value),true)
 else {mode='overview';focus=groups[0].items[0];refresh();showResults()}
}
$('clear').onclick=()=>{
 mode='overview';overviewN=defaultDensity;$('densitySelect').value=String(overviewN);rankLimit=10;$('rankLimit').value='10'
 const first=document.querySelector('[data-pair]')
 if(first.getAttribute('aria-pressed')!=='true')first.click()
 focus=groups[0].items[0];refresh();showResults()
}
$('tabs').onclick=ev=>{
 const b=ev.target.closest('[data-view]')
 if(!b)return
 mode=b.dataset.view
 if(mode==='overview'&&focus.r>overviewN)focus=groups[focus.i].items[0]
 refresh()
 if(mode!=='category'&&mode!=='rankings')showResults()
 else if(!phone.matches)showResults()
}
$('rankLimit').onchange=()=>{rankLimit=Number($('rankLimit').value);deepDive();showResults()}
$('query').oninput=()=>{
 const q=$('query').value.trim().toLowerCase()
 const found=q?libraries.filter(l=>[l.n,l.k].some(t=>t.toLowerCase().includes(q))).sort((a,b)=>Number(b.k===q)-Number(a.k===q)||a.n.localeCompare(b.n)):[]
 $('matches').innerHTML=q&&!found.length?'<small>No matching libraries</small>':found.map(l=>`<button data-lib="${l.k}">${l.n}<small>${l.c}</small></button>`).join('')
}
$('query').onkeydown=e=>{
 if(e.key==='Escape')clearSearch()
 if(e.key==='Enter')$('matches').querySelector('button')?.click()
}
$('matches').onclick=e=>{
 const b=e.target.closest('[data-lib]')
 if(b)choose(byKey[b.dataset.lib],'search')
}
const context=document.createElement('canvas').getContext('2d')
function median(a){let s=a.slice().sort((a,b)=>a-b);let m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2}
function draw(){
 if(mode==='rankings')return
 const graph=$('graph'),W=Math.round($('canvas').clientWidth)
 if(!W)return
 const small=W<520,baseHeight=small?Math.round(Math.max(530,W*1.38)):Math.round(Math.min(930,Math.max(660,W*.96)))
 const H=Math.max(baseHeight,mode==='overview'?Math.round(180+cats.length*overviewN*(small?Math.max(14,4900/W):10)):0)
 const L=small?42:76,R=W-(small?14:28),T=small?24:37,B=H-(small?55:67)
 const overview=mode==='overview',trends=mode==='trends',group=groups[focus.i]
 const raw=chartRows()
 const xKey=rank,yKey=vertical,xLabel=axisNames[rank],yLabel=axisNames[vertical]
 const momentum=vertical==='momentum'
 const selected=momentum?raw.filter(l=>l.momentum!=null):raw
 const points=selected.map(l=>({...l,d:momentum&&l.items?l.matchedStars:l[xKey],g:l[yKey]}))
 const poster=document.documentElement.hasAttribute('data-poster')
 const labelSize=poster?14:small?10:Math.min(12,Math.max(11,W/80))
 const tick=small?10:13
 $('tip').hidden=true
 $('chartTitle').textContent=overview?raw.length+' libraries · Top '+overviewN+' per category':trends?groups.length+' categories · Top 10 totals':group.c
 if(momentum){
  const n=trends?sum(groups.map(g=>g.matched)):selected.length
  $('chartTitle').textContent=(trends?'Category totals':overview?'Star momentum':group.c)+' · '+n+' of '+(trends?libraries.length:raw.length)+' packages matched'
  if(!points.length){graph.innerHTML='';$('foot').textContent='';$('hint').textContent='No paired monthly records in this selection.';return}
 }
 let xs=points.map(l=>l.d),ys=points.map(l=>l.g)
 let medX=median(xs),medY=median(ys)
 $('hint').textContent=insight(selected,medX,medY)
 const compress=overview
 const scale=k=>k==='momentum'?v=>Math.asinh(v/5):k==='g'?(compress?v=>Math.asinh(v/7):v=>v):Math.log1p
 const xfn=scale(xKey),yfn=scale(yKey)
 let low=xfn(Math.min(...xs)),high=xfn(Math.max(...xs))
 let minY=yfn(Math.min(...ys)),maxY=yfn(Math.max(...ys))
 if(low===high){low-=.5;high+=.5}
 if(minY===maxY){minY-=.5;maxY+=.5}
 const qSize=small?10:12
 const qPad=small?6:10
 const qWidth=Math.min((R-L)/2-2*qPad-2,small?135:184)
 context.font='bold '+qSize+'px Arial'
 const captions=[]
 let widest=0,rows=0
 for(const right of [false,true])for(const up of [true,false]){
  const horizontal=(right?'More ':'Fewer ')+(xKey==='d'?'downloads':'GitHub stars')
  const verticalText={
   g:up?'Higher download growth':'Lower download growth',
   stars:up?'More GitHub stars':'Fewer GitHub stars',
   people:up?'More contributors':'Fewer contributors',
   momentum:up?'Higher star momentum':'Lower star momentum'
  }[yKey]
  const lines=vertical==='stars'&&right&&!up?['Under the radar']:[]
  for(const phrase of [horizontal,verticalText]){
   let line=''
   for(const word of phrase.split(' ')){
    const next=line?line+' '+word:word
    if(line&&context.measureText(next).width>qWidth){lines.push(line);line=word}
    else line=next
   }
   lines.push(line)
  }
  const count=points.filter(p=>(vertical==='stars'?p.d>medX:p.d>=medX)===right&&(p.g>=medY)===up).length
  const unit=trends?(count===1?'category':'categories'):(count===1?'library':'libraries')
  if(!small)lines.push(count+' '+unit)
  rows=Math.max(rows,lines.length)
  for(const str of lines)widest=Math.max(widest,context.measureText(str).width)
  captions.push({right,up,lines,count,unit})
 }
 // Extend a narrow axis range just enough to keep each caption in its own quadrant.
 const margin=Math.min((R-L)/2,Math.ceil(widest)+2*qPad)
 const fraction=(margin-18)/(R-L-36)
 const mid=xfn(medX)
 if(mid-low<fraction*(high-low))low=(mid-fraction*high)/(1-fraction)
 else if(high-mid<fraction*(high-low))high=(mid-fraction*low)/(1-fraction)
 const qStep=qSize+3,band=rows*qStep+12,topPad=band+13
 let px=d=>L+18+(xfn(d)-low)/(high-low)*(R-L-36)
 let py=g=>B-topPad-(yfn(g)-minY)/(maxY-minY)*(B-T-2*topPad)
 let mx=px(medX),my=py(medY)
 const {lit}=evaluateRows(selected)
 const radar=vertical==='stars'
 let pts=points.map(l=>({...l,x:px(l.d),y:py(l.g)}))
 let out=''
 function text(x,y,s,sz=tick,a='start',fill='#d7dce0',weight=500){
  return `<text x="${x}" y="${y}" font-size="${sz}" text-anchor="${a}" fill="${fill}" font-weight="${weight}">${s.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`
 }
 function line(x,y,u,v,stroke,dash=''){return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${stroke}" stroke-dasharray="${dash}"/>`}
 for(let [x,y,w,h,c] of [[L,T,mx-L,my-T,'#192732'],[mx,T,R-mx,my-T,'#132e29'],[L,my,mx-L,B-my,'#24212f'],[mx,my,R-mx,B-my,'#302225']])out+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${radar?(x===mx&&y===my?'#13443c':'#1c2229'):c}"/>`
 function ticks(k,values){
  if(k==='momentum')return [-50000,-20000,-10000,-5000,-2000,-1000,-500,-200,-100,-50,-20,-10,-5,-2,-1,0,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000]
  if(k!=='g')return [0,...Array.from({length:11},(_,i)=>[1,2,5].map(m=>m*10**i)).flat()]
  if(compress)return [-100,-50,-20,-10,0,5,10,15,20,30,50,80,120,200,500,1000]
  const lo=Math.min(...values),hi=Math.max(...values)
  const step=[.1,.2,.5,1,2,5,10,20,25,50,100,200,500,1000].find(v=>v>=(hi-lo)/10)||2000
  return Array.from({length:16},(_,i)=>+(step*(Math.floor(lo/step)-2+i)).toFixed(2))
 }
 const tickLabel=(k,v)=>k==='momentum'?(v<0?'−':v>0?'+':'')+compact(Math.abs(v)):k==='g'?(v>0?'+':'')+v+'%':compact(v)
 let last=-999
 for(let v of ticks(xKey,xs)){
  const x=px(v)
  if(x<L||x>R||x-last<(small?46:65))continue
  last=x;out+=line(x,T,x,B,'#ffffff15')+text(x,B+21,tickLabel(xKey,v),tick,'middle')
 }
 last=Infinity
 for(let v of ticks(yKey,ys)){
  const y=py(v)
  if(y<T+6||y>B-6||last-y<24)continue
  last=y;out+=line(L,y,R,y,'#ffffff15')+text(L-6,y+4,tickLabel(yKey,v),tick,'end')
 }
 if(momentum&&py(0)>T&&py(0)<B)out+=line(L,py(0),R,py(0),'#ffffff88')
 out+=line(mx,T,mx,B,'#c5d5d6ac','4 5')+line(L,my,R,my,'#c5d5d6ac','4 5')
 out+=text(L,T-10,yLabel+' ↑',tick,'start','#fafafa',700)+text((L+R)/2,H-8,xLabel+' →',tick+1,'middle','#fafafa',700)
 for(const {right,up,lines,count,unit} of captions){
  const x=right?R-qPad:L+qPad,anchor=right?'end':'start'
  const y=up?T+qSize+6:B-9-(lines.length-1)*qStep
  out+='<g class="quadrant" aria-label="'+lines.join(' ')+', '+count+' points">'
  for(const [j,str] of lines.entries()){
   const total=!small&&j===lines.length-1
   out+=text(x,y+j*qStep,str,total?11:qSize,anchor,str==='Under the radar'?'#56ebce':total?'#b6c4ca':'#d9e0e4',total?400:700)
  }
  out+='</g>'
 }
 context.font=(poster?'bold ':'400 ')+labelSize+'px Arial'
 const labels=new Map(),lines=[]
 const pad=small?3:4,half=labelSize/2+2
 const boxes=pts.map(p=>[p.x-7,p.y-7,p.x+7,p.y+7])
 const crowd=p=>pts.reduce((n,q)=>n+Math.max(0,1-Math.hypot(q.x-p.x,2*(q.y-p.y))/90),0)
 const ordered=pts.map(p=>({p,w:Math.ceil(context.measureText(p.n).width)+2,score:crowd(p)+p.n.length/7})).sort((a,b)=>b.score-a.score)
 for(const {p,w} of ordered){
  let best=null
  // Find the nearest free horizontal slot on each candidate row.
  for(let dy=0;dy<B-T;dy+=3){
   if(best&&dy>best.cost)break
   for(const y of dy?[p.y-dy,p.y+dy]:[p.y]){
    if(y-half<T+band||y+half>B-band)continue
    const obstacles=boxes.filter(b=>b[1]<y+half&&b[3]>y-half).sort((a,b)=>a[0]-b[0])
    let start=L+5
    function trySlot(end){
     if(end-start<w)return
     const x=Math.max(start,Math.min(end-w,p.x-w/2))
     const edge=Math.max(x,Math.min(x+w,p.x))
     const ey=y+Math.sign(p.y-y)*Math.min(dy,half-1)
     const dx=edge-p.x
     let cost=Math.hypot(dx,dy)+dy*.12+(Math.abs(dx)<3?5:0)
     if(best&&cost>=best.cost)return
     for(const [a,b,c,d] of lines){
      if((dx*(b-p.y)-(ey-p.y)*(a-p.x))*(dx*(d-p.y)-(ey-p.y)*(c-p.x))<0&&
         ((c-a)*(p.y-b)-(d-b)*(p.x-a))*((c-a)*(ey-b)-(d-b)*(edge-a))<0)cost+=45
     }
     if(!best||cost<best.cost)best={x,y,edge,ey,cost}
    }
    for(const box of obstacles){
     trySlot(box[0]-pad)
     start=Math.max(start,box[2]+pad)
    }
    trySlot(R-5)
   }
  }
  if(!best)continue
  const {x,y,edge,ey}=best
  boxes.push([x-pad,y-half-1,x+w+pad,y+half+1])
  lines.push([p.x,p.y,edge,ey])
  out+='<g class="leader">'+line(p.x,p.y,edge,ey,color(p.i)+'ba')+'</g>'
  labels.set(p.k,text(x,y+labelSize*.34,p.n,labelSize,'start','#fff',poster?700:400))
 }
 for(let p of pts){
  let r=overview?(small?3.8:4.7):(small?4.1:5.5)
  const accent=lit.has(p.k)
  let desc=p.n+' · '+describe(byKey[p.k])
  out+=`<g class="${accent?'answerPoint':'mutedPoint'}" data-id="${p.k}" style="--point:${color(p.i)}" tabindex="0" role="button" aria-label="${desc.replaceAll('&','&amp;')}">${labels.get(p.k)||''}<g transform="translate(${p.x},${p.y})"><circle r="${r+4}" class="hitArea" fill="transparent" stroke="none"/><path d="${path(p.i,r)}" fill="${color(p.i)}" stroke="#151719" stroke-width=".8"/></g></g>`
 }
 graph.setAttribute('viewBox','0 0 '+W+' '+H)
 graph.innerHTML=out
 markSelection()
 $('foot').textContent=(momentum?'Star momentum compares new stars in November with October. Below zero means fewer additions. The vertical scale uses inverse hyperbolic sine spacing. ':'')+'Quadrants compare each point with the medians for this view. Dashed lines mark '+value(xKey,medX)+' '+xLabel+' and '+value(yKey,medY)+' '+yLabel+'. Counts use logarithmic spacing.'+(compress&&[xKey,yKey].includes('g')?' Growth uses an inverse hyperbolic sine scale.':'')+(labels.size<points.length?' Hover, tap or use Tab to identify any point.':'')
}
function tooltip(node){
 let l=byKey[node.dataset.id],tip=$('tip')
 tip.style.setProperty('--point',color(l.i))
 tip.hidden=false
 tip.innerHTML=`<strong>${l.n}</strong>${l.items?'':l.c+'<br>'}${describe(l)}`
 let p=node.querySelector('circle').getBoundingClientRect(),b=$('canvas').getBoundingClientRect()
 tip.style.left=Math.max(0,Math.min(b.width-tip.offsetWidth,p.left-b.left-tip.offsetWidth/2))+'px'
 tip.style.top=(p.top-b.top>tip.offsetHeight+15?p.top-b.top-tip.offsetHeight-7:p.bottom-b.top+6)+'px'
}
const graph=$('graph')
$('showLabels').onchange()
graph.onpointerover=graph.onfocusin=ev=>{let g=ev.target.closest('[data-id]');if(g)tooltip(g)}
graph.onpointerout=graph.onfocusout=()=>$('tip').hidden=true
function activate(ev){
 let node=ev.target.closest('[data-id]');if(!node)return
 let l=byKey[node.dataset.id]
 if(l.items)category(l.i)
 else choose(l,'point')
 if(ev.type==='keydown'){$('graph').querySelector('[data-id="'+focus.k+'"]')?.focus({preventScroll:true})}
}
graph.onclick=activate
graph.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();activate(ev)}if(ev.key==='Escape')$('tip').hidden=true}
$('csv').href=URL.createObjectURL(new Blob(['Category,Download rank,Library,PyPI package,Downloads Nov 17-Dec 16 2026,Downloads Oct 18-Nov 16 2026,Growth percent,Repository,Stars Dec {{gh_day}} 2026,Contributor accounts,Last commit UTC,New stars Oct 2026,New stars Nov 2026,Change in additions\n'+libraries.map(l=>[l.c,l.r,l.n,l.k,l.d,l.b,l.g.toFixed(2),l.url,l.stars,l.people,l.commit,l.oct??"",l.nov??"",l.momentum??""].map(x=>'"'+x+'"').join(',')).join('\n')],{type:'text/csv'}))
phone.addEventListener('change',layout)
if(location.hash==='#rankings')mode='rankings'
layout();refresh()
function openExplainable(){
 if(location.hash==='#rankings'){
  mode='rankings';$('query').value='';expanded(false);refresh()
  $('plot').scrollIntoView({block:'start'})
 }
 if(cats.includes('Explainable ML')&&location.hash==='#explainable-ml')category(cats.indexOf('Explainable ML'),true)
}
window.addEventListener('hashchange',openExplainable)
lead.addEventListener('click',event=>{if(event.target.closest('a')&&location.hash==='#explainable-ml')openExplainable()})
if(['#rankings','#explainable-ml'].includes(location.hash))requestAnimationFrame(openExplainable)
let previousWidth=0
new ResizeObserver(([entry])=>{if(previousWidth!==entry.contentRect.width){previousWidth=entry.contentRect.width;draw()}}).observe($('canvas'))
