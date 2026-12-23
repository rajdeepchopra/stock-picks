const $=id=>document.getElementById(id)
const limits=[10,15,18,0,15,.5,5]
const fmt=(v,j)=>v==null?'N/A':j===3?'$'+(v/1000).toFixed(3)+'B':v.toFixed(2)+(j===5?'':j===6?'×':'%')
const universe=holdings.map(([t,name,w,id,shares,fy,...values],index)=>{
const i=stocks.findIndex(s=>s.ticker===t),s=stocks[i]
if(s)values=s.values
const failures=values.flatMap((v,j)=>Number.isFinite(v)&&(j===5?v>=.5:v<=limits[j])?[j]:[])
const complete=values.length===7&&values.every(Number.isFinite)&&values[5]>=0
const state=failures.length?'Excluded':complete&&s?'Qualified':'Incomplete'
return {t,name,w,id,shares,fy,values,index,i,s,failures,state,complete}
})
function overallScore(r){
 if(r.s)return Number(score(r.s))
 // Positive cash flow and its growth share one scoring category.
 return Number((.9*r.values.reduce((sum,v,j)=>{
  if(!Number.isFinite(v)||j===3)return sum
  if(j===5)return sum+(v>=0?Math.max(0,10-10*v):0)
  if(j===4&&!(r.values[3]>0))return sum
  return sum+Math.min(10,Math.max(0,5+5*v/(2*limits[j])))
 },0)).toFixed(1))
}
for(const r of universe)r.total=overallScore(r)
universe.slice().sort((a,b)=>b.total-a.total||a.index-b.index)
 .forEach((r,i)=>r.rank=i+1)
const scoreLabel=r=>r.total.toFixed(1)+(r.s?'':' · Partial')
let tab=0,page=0,filtered=[],pageSize=40
const rankings=universe.filter(r=>r.state==='Qualified').sort((a,b)=>a.rank-b.rank).map(r=>r.s)
const count=k=>universe.filter(r=>r.state===k).length
// Each sparkline spans the company's five annual ROE observations.
$('leaders').innerHTML=rankings.slice(0,3).map((s,i)=>{
 const low=Math.min(...s.roe),range=Math.max(...s.roe)-low||1
 const path=s.roe.map((v,j)=>(j?'L':'M')+(j*75)+' '+(32-28*(v-low)/range)).join(' ')
 const history=s.roe.map(v=>v+'%').join(' → ')
 return `<button class="leader" onclick="inspectRow(${universe.find(r=>r.s===s).index})" title="Annual ROE · ${history}">
 <small>0${i+1} · QUALIFIED</small><span class="arrow" style="text-align:right">↗</span>
 <b>${s.ticker}</b><strong>${score(s)} <em>/ 100</em></strong>
 <svg viewBox="0 0 300 36" preserveAspectRatio="none" role="img" aria-label="Annual ROE ${history}"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.3" vector-effect="non-scaling-stroke" pathLength="1"/></svg>
 <em>5Y average ROE</em><small style="justify-self:end">${s.data[0][2]}</small></button>`
}).join('')
$('stats').innerHTML='<span><b>1,000</b> VTI holdings</span>'+['Qualified','Excluded','Incomplete'].map(k=>'<span><b class="'+(k==='Qualified'?'blue':'')+'">'+count(k).toLocaleString()+'</b> '+k.toLowerCase()+'</span>').join('')
const statusTag=r=>'<span class="pill '+(r.state==='Qualified'?'ok':r.failures.length?'bad':'pending')+'">'+r.state+'</span>'
const picked=new Set()
function pick(index,on){
 if(on)picked.add(index);else picked.delete(index)
 syncPicked()
}
function syncPicked(){
 $('compare').textContent=picked.size?'Compare ('+picked.size+')':'Compare stocks'
 $('compare').disabled=picked.size<2
 $('reset').hidden=!picked.size
}
function comparePicked(){
 const rows=[...picked].map(i=>universe[i])
 const fields=['Latest FY','Status','Score','Missed gates',...groups.flat(),'Price CAGR 2021–25']
 const cols=rows.map(r=>[r.fy||'N/A',r.state,scoreLabel(r),r.complete?r.failures.length:'N/A',...(r.s?r.s.data.flat():[...r.values.map(fmt),...Array(16).fill('N/A')]),display(r.s?.priceGrowth)])
 show('Side-by-side comparison','<p>Orange marks a missed financial gate. N/A means unverified.</p><div class="scroll"><table><thead><tr><th>Metric</th>'+rows.map(r=>'<th>'+r.t+'</th>').join('')+'</tr></thead><tbody>'+fields.map((f,k)=>'<tr><td>'+f+'</td>'+cols.map((c,i)=>'<td class="'+(rows[i].failures.includes(k-4)?'bad':'')+'">'+c[k]+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>')
 document.querySelector('dialog').className='wide'
}
function render(n=tab,p=0){
tab=n;page=p;syncPicked()
const query=($('search').value||'').trim().toLowerCase(),filter=$('filter').value??'strict',order=$('sort').value
pageSize=filter==="top"?100:40
filtered=universe.filter(r=>(!filter||(filter==='strict'&&rankings.slice(0,20).includes(r.s)||filter==='top'&&r.rank<=100)||r.state===filter||(r.complete&&String(r.failures.length)===filter))&&(r.t+' '+r.name+' '+r.id).toLowerCase().includes(query))
filtered.sort((a,b)=>order==='miss'?((a.complete?a.failures.length:99)-(b.complete?b.failures.length:99)):order==='vti'?a.index-b.index:order==='name'?a.t.localeCompare(b.t):order==='price'?(b.s?.priceGrowth??-Infinity)-(a.s?.priceGrowth??-Infinity):order==='growth'?(b.values[0]??-Infinity)-(a.values[0]??-Infinity):a.rank-b.rank)
$('tabs').innerHTML=['Financials','Reinvestment','Ownership'].map((x,i)=>`<button class="${i===n?'on':''}" onclick="render(${i})">${x}</button>`).join('')
let start=p*pageSize
$('summary').textContent=filtered.length?(start+1)+'–'+Math.min(start+pageSize,filtered.length)+' of '+filtered.length.toLocaleString():'No matches'
$('grid').innerHTML='<table><thead><tr>'+['Company','Review','Total Score','Forward PEG<br>0.75–1.50','Price CAGR<br>2021–25','FY',...(n?groups[n].filter(k=>k!=='Forward PEG'):groups[0].map((k,i)=>k+'<br>'+(i===5?'&lt; ':'&gt; ')+fmt(limits[i],i))), 'VTI weight','Thesis',''].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+filtered.slice(start,start+pageSize).map(r=>{
const {s,i,t,name,values,failures}=r,j=failures[0]
return `<tr onclick="inspectRow(${r.index})"><td><input class="pick" type="checkbox" aria-label="Compare ${t}" ${picked.has(r.index)?'checked':''} onclick="event.stopPropagation()" onchange="pick(${r.index},this.checked)"><button class="company"><span class="muted">#${filter==='strict'?rankings.indexOf(s)+1:r.rank}</span><span>${t}<em>${name}</em></span></button></td><td>${statusTag(r)}${r.complete&&failures.length?' · '+failures.length+' missed':''}<div class="why">${r.state==='Qualified'?'7/7 financial tests':j!=null?groups[0][j]+' '+fmt(values[j],j):values.every(v=>v!=null)?'Confirm source data':'Missing data'}</div></td><td><span class="score">${scoreLabel(r)}</span></td><td class="${s?.points[7]?'ok':''}">${s?.data[1][4]??'N/A'}</td><td>${display(s?.priceGrowth)}</td><td>${r.fy||'N/A'}</td>${(s?s.data[n]:n?groups[n].map(()=>'N/A'):values.map(fmt)).filter((_,k)=>n!==1||k!==4).map((x,k)=>'<td class="'+(x==='N/A'?'pending':!n&&failures.includes(k)?'bad':'')+'">'+x+'</td>').join('')}<td>${r.w}</td><td style="white-space:normal;min-width:270px;text-align:left">${s?.thesis??"N/A"}</td><td class="chev">›</td></tr>`}).join('')+'</tbody></table>'+(!filtered.length?'<p class="note">No matches. Try a ticker or change the review filter.</p>':'')
$('grid').scrollTop=0
document.querySelector('.foot').innerHTML='<button onclick="render(tab,page-1)" '+(!page?'disabled':'')+'>← Previous</button> Page '+(page+1)+' / '+Math.max(1,Math.ceil(filtered.length/pageSize))+' <button onclick="render(tab,page+1)" '+(start+pageSize>=filtered.length?'disabled':'')+'>Next →</button><span class="push">'+['Select 2+ boxes to compare · Exact misses require all seven checks · # = score rank','CapEx and R&D as % of revenue · Forward adjusted PEG','13F shares · M = millions, B = billions'][n]+'</span>'}
function inspectRow(index){
let r=universe[index],url='https://stockanalysis.com/stocks/'+r.t.toLowerCase().replace('.','-')+'/financials/'
show(r.t+' · '+r.name,statusTag(r)+'<p>Overall #'+r.rank+' · '+scoreLabel(r)+'</p><p>VTI #'+(index+1)+' · '+r.w+' · '+Number(r.shares).toLocaleString()+' shares held · '+r.id+'</p><h3>Share price CAGR · '+display(r.s?.priceGrowth)+'</h3>'+(r.s?'<a href="'+r.s.priceSource+'" target="_blank" rel="noopener">2021–25 price history ↗</a>':'')+'<h3>Forward PEG · '+(r.s?.data[1][4]??'N/A')+'</h3><p>Forward P/E '+(r.s?.data[1][2]??'N/A')+' ÷ forecast adjusted EPS growth '+(r.s?.data[1][3]??'N/A')+' · Target 0.75–1.50</p><a href="https://stockanalysis.com/stocks/'+r.t.toLowerCase()+'/forecast/" target="_blank" rel="noopener">Forecast ↗</a><h3>Financial gates · '+(r.fy||'N/A')+'</h3><table>'+groups[0].map((label,j)=>'<tr><td>'+label+'</td><td>'+(j===5?'&lt; ':'&gt; ')+fmt(limits[j],j)+'</td><td class="'+(r.values[j]==null||j===5&&r.values[j]<0?'pending':r.failures.includes(j)?'bad':'ok')+'">'+fmt(r.values[j],j)+'</td></tr>').join('')+'</table><p>'+(r.s?r.s.thesis:r.failures.length?'Failed gates: '+r.failures.map(j=>groups[0][j]).join(', ')+'.':'Some financial checks are unavailable.')+'</p>'+(r.s?'<button onclick="details('+r.i+')">Score breakdown →</button><br>':'')+(r.t==='AMZN'?'<a href="https://www.sec.gov/Archives/edgar/data/1018724/000101872421000004/amzn-20201231.htm" target="_blank" rel="noopener">FY2020 cash flow ↗</a>':'')+'<a target="_blank" rel="noopener" href="'+url+'income-statement/">Income statement ↗</a><a target="_blank" rel="noopener" href="'+url+'ratios/">Ratios ↗</a><a target="_blank" rel="noopener" href="'+url+'">Cash flow ↗</a>')}
function exportRows(){return [['Overall rank','Score coverage','VTI rank','Ticker','Name','Weight','ISIN','Shares','FY','Status','Failed gates','Score','Price CAGR 2021–25',...groups.flat(),'Thesis'],...filtered.map(r=>[r.rank,r.s?"Reviewed":"Partial",r.index+1,r.t,r.name,r.w,r.id,r.shares,r.fy,r.state,r.failures.map(j=>groups[0][j]).join(', '),r.total.toFixed(1),display(r.s?.priceGrowth),...(r.s?r.s.data.flat():[...r.values.map(fmt),...Array(16).fill('N/A')]),r.s?.thesis])].map(row=>row.map(v=>'"'+String(v??'N/A').replaceAll('"','""')+'"').join(',')).join('\n')
}
function downloadCSV(){let csv=exportRows();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='strata-screen.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
render()
const palette=['#91a6ff','#4fdcbc','#ffb579','#e588fd','#61ccff','#f8db69','#fb8299','#a3d879','#c2a3ff','#57e0d7','#ffa05b','#fc9dda','#b9cced','#9cf3ae','#e4c2a0','#87aafa']
rankings.forEach((s,i)=>s.color=palette[i])
const dot=s=>`<i class="dot" style="background:${s.color}"></i>${s.ticker}`
const years=[2021,2022,2023,2024,2025,2026]
const annual=(s,y)=>s.roe[y-(Number(universe.find(r=>r.s===s).fy.slice(-4))-4)]
let chosen=new Set(rankings),mode='Chart'
function toggle(i){const s=rankings[i];if(chosen.has(s))chosen.delete(s);else chosen.add(s);chart()}
function highlight(i){
 document.querySelectorAll?.('#plot .series').forEach(el=>el.style.opacity=i<0||Number(el.dataset.id)===i?1:.09)
}
function chart(next=mode){
 mode=next
 const shown=rankings.filter(s=>chosen.has(s))
 $('views').innerHTML=['Chart','Table','Theses'].map(v=>`<button class="${v===mode?'on':''}" onclick="chart('${v}')">${v}</button>`).join('')
 $('legend').innerHTML=rankings.map((s,i)=>`<button onmouseenter="highlight(${i})" onmouseleave="highlight(-1)" aria-pressed="${chosen.has(s)}" onclick="toggle(${i})">${dot(s)}</button>`).join('')
 $('chosen').textContent=shown.length+' of '+rankings.length+' selected'
 $('plot').className='plot '+mode
 if(!shown.length){$('plot').innerHTML='<p class="empty">Choose a ticker above to begin comparing.</p>';return}
 if(mode==='Theses'){$('plot').innerHTML=shown.map(s=>'<div class="note"><b>'+dot(s)+'</b><p>'+s.thesis+'</p></div>').join('');return}
 if(mode==='Table'){
 $('plot').innerHTML='<table><thead><tr><th>Company</th>'+years.map(y=>'<th>FY '+y+'</th>').join('')+'<th>5Y mean</th><th>Score</th></tr></thead><tbody>'+shown.map(s=>'<tr><td><button onclick="details('+stocks.indexOf(s)+')">'+dot(s)+'</button></td>'+years.map(y=>{let v=annual(s,y);return v==null?'<td class="pending">—</td>':'<td style="background:rgba('+(v<0?'235,95,101':'45,199,167')+','+Math.min(.52,.04+Math.abs(v)/140)+')">'+v.toFixed(2)+'%</td>'}).join('')+'<td>'+s.data[0][2]+'</td><td>'+score(s)+'</td></tr>').join('')+'</tbody></table>';return
 }
 const vals=shown.flatMap(s=>s.roe),lo=Math.min(0,Math.floor(Math.min(...vals)/10)*10),hi=Math.ceil(Math.max(...vals)/10)*10
 const x=i=>78+i*196,y=v=>24+415*(hi-v)/(hi-lo)
 let svg='<svg viewBox="0 0 1120 495" aria-label="Annual return on equity by fiscal year" role="img" font-size="14">'
 for(let n=lo;n<=hi;n+=hi-lo>90?20:10)svg+=`<text x="60" text-anchor="end" y="${y(n)+5}">${n}%</text><path stroke-dasharray="4 5" d="M77 ${y(n)}H1060"/>`
 svg+=years.map((v,i)=>`<text text-anchor="middle" x="${x(i)}" y="478">FY ${v}</text>`).join('')
 svg+=shown.map(s=>{
 const pts=years.map((year,i)=>({i,year,v:annual(s,year)})).filter(p=>p.v!=null),id=rankings.indexOf(s)
 return `<g class="series" data-id="${id}" onmouseenter="highlight(${id})" onmouseleave="highlight(-1)" onclick="details(${stocks.indexOf(s)})"><title>${s.ticker} · ${s.name}</title><polyline pathLength="1" points="${pts.map(p=>x(p.i)+','+y(p.v)).join(' ')}" stroke="${s.color}" stroke-width="2.6" stroke-linejoin="round" fill="none"/>${pts.map(p=>`<circle cx="${x(p.i)}" cy="${y(p.v)}" r="5" stroke-width="1.6" fill="${s.color}"><title>${s.ticker} · FY ${p.year} · ${p.v.toFixed(2)}%</title></circle>`).join('')}</g>`
 }).join('')
 $('plot').innerHTML=svg+'</svg>'
}
chart()
$('close').onclick=()=>document.querySelector('dialog').close()
function show(title,html){document.querySelector('dialog').className='';$('content').innerHTML='<h2>'+title+'</h2>'+html;let d=document.querySelector('dialog');d.showModal();d.scrollTop=0}
function details(i){let s=stocks[i];show(s.name+' · '+score(s)+' / 100','<p>'+s.thesis+'</p><h3>ROE · '+(i===2||s.fy==='FY 2025'?'FY2021–25':'FY2022–26')+'</h3>'+s.roe.join('% → ')+'%<h3>Points awarded</h3><table>'+criteria.map((c,j)=>'<tr><td>'+c+'</td><td>'+s.points[j].toFixed(2)+' / '+max[j]+'</td></tr>').join('')+'</table><p>Zero points for unverified insider activity and sector comparison.</p><button onclick="chat('+i+')">✦ Ask about '+s.ticker+' →</button>')}
function info(){show('Screen methodology',`<p>Miss counts use seven individual financial tests, including separate tests for positive FCF and FCF growth. Exact filters exclude incomplete checks and negative equity. Fewest missed gates sorts these unverified totals last. The initial screen may stop at a failed gate. N/A can mean a later check was skipped, the company lacks five years of data, or the figure could not be verified. Negative debt/equity requires manual review. The first 1,000 positions from CompaniesMarketCap include separate share classes. Unverified sector medians earn zero even when EBIT growth exceeds 15%. One failed gate marks a holding as Excluded. Missing checks without a known failure remain incomplete. All holdings rank by points earned, with ties broken by VTI position. Partial scores use available financial data only (up to 54 points). Missing checks and negative equity earn zero for that check. FCF growth scores only with positive FCF. Points are floored at zero. Other rows use available annual StockAnalysis statements, compounding five published annual growth rates where available. These rates may differ slightly from endpoint calculations due to rounding. N/A includes checks still pending.</p><h3>Share price growth · 10 points</h3><p>Five complete calendar years, 2021–25, excluding dividends. Each percentage point of positive CAGR earns 0.5 points, capped at 20% growth. All other scores below are raw points multiplied by 0.9. Price growth does not affect qualification.</p><h3>Mandatory gates · 60 raw points</h3><p>Five-year revenue CAGR above 10%, diluted EPS and free cash flow CAGR above 15%, positive latest FCF, five-year mean ROE above 18%, debt/equity below 0.50 and EBIT/interest above 5×.</p><p>FCF equals operating cash flow less CapEx. CAGR equals (ending value / starting value) raised to 1/5, minus one. Each gate earns 5 + 5 × min(1, value / twice its threshold). Debt/equity earns 10 − 10 × debt/equity.</p><h3>Additional criteria · 40 raw points</h3><p>10 for EBIT growth above 15% and the sector median. 8 for PEG of 0.75–1.50 using forward adjusted P/E divided by forecast annual adjusted EPS growth in percentage points.</p><p>Combined CapEx and R&D above 15% of revenue earns 4 + 4 × min(1, intensity / 30%). Flat or falling diluted shares earn 3 plus up to 3 more for a 10% decline.</p><p>4 for net open-market buying or minimal discretionary selling over the year to Dec 23, 2026, excluding identifiable scheduled sales and tax withholding. 4 for four sequential 13F share increases from Q3 2025 to Q3 2026. Filing populations can change.</p><p>The reviewed rows use the reported annual diluted share change series compounded over five years. Rounded ties make the increase count N/A. 13F amounts are reported common shares and may reflect splits or changes in filer coverage. PEG is unavailable for negative forecast growth. Missing data earns zero. Sector medians and discretionary insider totals remain unverified. Displayed rates are rounded.</p>`)}
function sources(){const link=(url,t)=>'<a href="'+url+'" target="_blank" rel="noopener">'+t+' ↗</a>';show('Research sources',link('https://companiesmarketcap.com/vanguard-total-stock-market-index-fund-etf-shares/holdings/','VTI holdings')+stocks.map((s,i)=>{let u='https://stockanalysis.com/stocks/'+s.ticker.toLowerCase()+'/';return '<h3>'+s.name+'</h3>'+['financials/income-statement/','financials/ratios/','forecast/','financials/cash-flow-statement/'].map((p,j)=>link(u+p,['Statements','Ratios','Forecasts','Cash flow'][j])).join('')+link('https://www.filingexplorer.com/cusips/'+(i>2?holdings.find(x=>x[0]===s.ticker)[3].slice(2,-1):i===2?'88160R101':i?'67066G104':'595112103'),'13F')+(i>2?[]:i===2?['1318605/000095017023001409/tsla-20221231.htm','1318605/000162828026003952/tsla-20251231.htm']:i?['1045810/000104581022000036/nvda-20220130.htm','1045810/000104581026000021/nvda-20260125.htm']:['723125/000072312521000060/a2021q4ex991-pressrelease.htm','723125/000072312526000018/a2026q4ex991-pressrelease.htm']).map((p,j)=>link('https://www.sec.gov/Archives/edgar/data/'+p,j?'Latest filing':'Base figures')).join('')}).join('')+'<p>Source pages may update after this December 22, 2026 snapshot.</p>')}
let online=false,busy=false,historyLog=[]
if(['http:','https:'].includes(location.protocol))fetch('/status').then(r=>r.json()).then(r=>{online=r.enabled}).catch(()=>{})
function chat(i){
show('✦ Ask Strata','<p>'+(online?'General AI · Ask about any topic. Questions and recent chat go to OpenAI.':'Offline lookup · Enter a VTI ticker. Start the local server with an API key for general AI.')+'</p><div id="log" role="log"></div><button class="prompt" onclick="askQuestion(0)">Compare scores</button><button class="prompt" onclick="askQuestion(1)">ROE history</button><button class="prompt" onclick="askQuestion(2)">13F trends</button><form><input aria-label="Question" maxlength="1600" required placeholder="'+(online?'Ask anything…':'Try AAPL or TSLA…')+'"><button class="export" aria-label="Send">↑</button></form>')
const field=document.querySelector('form input');field.value=i===undefined?'':stocks[i].ticker+' ';field.focus()
document.querySelector('form').onsubmit=e=>{e.preventDefault();submitQuestion(field.value)}
paint()}
function askQuestion(i){submitQuestion(['Compare MU and NVDA and TSLA scores','Show ROE history','Compare 13F trends'][i])}
function paint(){let log=$('log');if(!log)return
log.replaceChildren()
for(let m of [...historyLog,...(busy?[{text:'Researching…'}]:[])]){let el=document.createElement('div');el.className=m.role||'';el.textContent=m.text
for(let url of m.urls||[]){if(!/^https?:\/\//.test(url))continue;try{let a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=new URL(url).hostname+' ↗';el.append(a)}catch{}}
log.append(el)}log.scrollTop=log.scrollHeight}
function lookup(q){
if(/^(hi|hello|hey)[!. ]*$/i.test(q))return 'Hi! I can look up the saved stock screen offline. For other topics, start Strata with an OpenAI API key.'
let match=universe.find(r=>!r.s&&(r.t===q.trim().toUpperCase()||q.toUpperCase().split(/[^A-Za-z.]+/).includes(r.t)&&!stocks.some(s=>q.toUpperCase().split(/[^A-Z.]+/).includes(s.ticker))))
if(match)return match.t+' · '+match.name+' · '+match.state+' · '+(match.fy||'FY N/A')+' · VTI weight '+match.w+'\n'+groups[0].map((k,i)=>k+' '+fmt(match.values[i],i)).join(' · ')+(match.failures.length?'\nFailed: '+match.failures.map(i=>groups[0][i]).join(', '):'')

let set=stocks.filter(s=>new RegExp('\\b('+s.ticker+'|'+(s.name.split(' ')[0].replace(/[^a-zA-Z]/g,'').length>2?s.name.split(' ')[0].replace(/[^a-zA-Z]/g,''):s.ticker)+')\\b','i').test(q))
if(set.length===1&&set[0].ticker===q.trim().toUpperCase())return set[0].ticker+' · '+score(set[0])+'/100 · '+set[0].thesis
if(!set.length)set=rankings
if(/price (growth|cagr|return)/i.test(q))return set.map(s=>s.ticker+' · 2021–25 price CAGR '+display(s.priceGrowth)+' · '+s.points[12].toFixed(2)+' / 10').join('\n')
let k=/13f|ownership|institution/i.test(q)?2:/peg|reinvest|capex|research|ebit|r&d/i.test(q)?1:0
if(!/roe|13f|ownership|institution|peg|reinvest|capex|ebit|revenue|earnings|eps|debt|cash|fcf|score|rank|compare|thesis|risk|coverage|insider|shares|r&d|growth/i.test(q))return 'Offline lookup supports score, ROE, growth, PEG, debt, 13F and thesis. For general questions, restart the server with an OpenAI API key.'
return 'Snapshot · Dec 23, 2026 · '+(set.length===2?'Available companies only':'')+'\n'+set.map(s=>s.ticker+' · '+score(s)+'/100\n'+(/roe/i.test(q)?(s.ticker==='TSLA'||s.fy==='FY 2025'?'FY21–25':'FY22–26')+' ROE: '+s.roe.join('% → ')+'% · Mean '+s.data[0][2]:/score|rank/i.test(q)?'Financial gates '+s.points.slice(0,6).reduce((a,b)=>a+b).toFixed(2)+' + reinvestment '+s.points[8].toFixed(2)+' + share count '+s.points[9].toFixed(2)+' + PEG '+s.points[7]+' + institutional accumulation '+s.points[11]+' + price growth '+s.points[12].toFixed(2)+'.':/thesis|risk/i.test(q)?s.thesis:groups[/insider|shares/i.test(q)?2:k].map((x,i)=>x+' '+s.data[/insider|shares/i.test(q)?2:k][i]).join(' · '))).join('\n\n')}
async function submitQuestion(q){q=q.trim();if(!q||busy)return
document.querySelector('form input').value='';historyLog.push({role:'user',text:q});busy=true;paint()
try{let result=online?await fetch('/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(historyLog.slice(-7))}).then(r=>r.json()):{text:lookup(q)}
historyLog.push({...result,role:'assistant'})}catch{historyLog.push({role:'assistant',text:'Connection failed. '+lookup(q)})}finally{busy=false;paint()}}

// Motion layer is optional for non-browser renderers.
if(typeof window!=='undefined' && typeof ResizeObserver!=='undefined'){
;(()=>{
const one=s=>document.querySelector(s)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const toggle=one('#motion'), hero=one('.hero'), canvas=one('.hero canvas'), ctx=canvas.getContext('2d')
let paused=false,active=false,visible=true,frame=0,last=0,phase=0
try{paused=localStorage.getItem('strata-motion')==='off'}catch{}
const progress=document.createElement('div')
progress.id='progress'
document.body.append(progress)
function scrollProgress(){
 const height=document.documentElement.scrollHeight-innerHeight
 progress.style.transform='scaleX('+(height>0?Math.max(0,Math.min(1,scrollY/height)):0)+')'
}
addEventListener('scroll',scrollProgress,{passive:true})
new ResizeObserver(scrollProgress).observe(document.body)

let targetX=.65,targetY=.5,x=.65,y=.5,energy=0
hero.addEventListener('pointermove',e=>{
 const bounds=canvas.getBoundingClientRect()
 targetX=Math.max(0,Math.min(1,(e.clientX-bounds.left)/bounds.width))
 targetY=(e.clientY-bounds.top)/bounds.height
})
hero.addEventListener('pointerleave',()=>{targetX=.65;targetY=.5})
hero.addEventListener('pointerdown',()=>{if(active)energy=1})
const lines=42,steps=150
function draw(){
 if(!canvas.width||!canvas.height)return
 ctx.setTransform(canvas.width/680,0,0,canvas.height/240,0,0)
 ctx.clearRect(0,0,680,240)
 x+=(targetX-x)*.1;y+=(targetY-y)*.1;energy*=.92
 const glow=ctx.createRadialGradient(x*680,y*240,0,x*680,y*240,195)
 glow.addColorStop(0,'rgba(73,143,255,'+(.19+energy*.2)+')')
 glow.addColorStop(1,'rgba(66,76,255,0)')
 ctx.fillStyle=glow;ctx.fillRect(0,0,680,240)
 const ink=ctx.createLinearGradient(80,0,670,0)
 ink.addColorStop(0,'#4133f6');ink.addColorStop(.55,'#546bff');ink.addColorStop(.83,'#36dbc6');ink.addColorStop(1,'#7260ff')
 ctx.strokeStyle=ink
 for(let i=0;i<lines;i++){
  const f=i/lines,peak=.7+.05*Math.sin(phase*.72)+.12*(x-.65)
  const tracer=(phase*.16+i*.173)%1
  let px,py
  ctx.beginPath()
  for(let j=0;j<=steps;j++){
   const a=j/steps
   const v=157+51*f-49*Math.exp(-(((a-.29-f*.16)/.14)**2))
     -(123-47*f+32*(.5-y))*Math.exp(-(((a-peak-f*.065)/.122)**2))
     +16*Math.sin(14*a+5*f+phase)+10*Math.sin(a*20-f*3+phase*.6)
     +energy*28*Math.cos((a-x)*28+energy*5)
   ctx.lineTo(a*680,v)
   if(j===Math.round(tracer*steps)){px=a*680;py=v}
  }
  ctx.globalAlpha=.8-.55*f;ctx.lineWidth=i%9===0?1.55:.78;ctx.stroke()
  if(i%4===0){
   ctx.globalAlpha=.9;ctx.fillStyle='#bdffff';ctx.beginPath()
   ctx.arc(px,py,1.9,0,Math.PI*2);ctx.fill()
  }
 }
 ctx.globalAlpha=1
}
function loop(now){
 if(now-last>=32){phase+=Math.min(now-last,60)*.0011;last=now;draw()}
 frame=requestAnimationFrame(loop)
}
function schedule(){
 cancelAnimationFrame(frame)
 if(active&&visible&&!document.hidden)frame=requestAnimationFrame(loop)
}
new ResizeObserver(()=>{
 const ratio=Math.min(devicePixelRatio,2)
 canvas.width=Math.round(canvas.clientWidth*ratio)
 canvas.height=Math.round(canvas.clientHeight*ratio)
 draw()
}).observe(canvas)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(hero)
document.addEventListener('visibilitychange',schedule)
const numbers=all('.stats b').map(el=>[el,Number(el.textContent.replaceAll(',',''))])
let counter
function configure(){
 active=!paused&&!reduce.matches
 document.documentElement.classList.toggle('calm',!active)
 toggle.textContent=active?'Ⅱ Motion':'▶ Motion'
 toggle.setAttribute('aria-pressed',String(active))
 toggle.disabled=reduce.matches
 toggle.title=reduce.matches?'Reduced motion enabled in system settings':active?'Pause animations':'Play animations'
 if(!active){
  cancelAnimationFrame(counter)
  for(const [el,num] of numbers)el.textContent=num.toLocaleString('en-US')
  document.getAnimations().forEach(a=>a.cancel())
  all('.spark').forEach(el=>el.remove())
 }
 draw();schedule()
}
toggle.onclick=()=>{
 paused=!paused
 try{localStorage.setItem('strata-motion',paused?'off':'on')}catch{}
 configure()
}
reduce.addEventListener('change',configure)
configure()
const bounce='cubic-bezier(.17,.89,.28,1.21)'
function enter(el,delay=0,from='translateY(20px)',duration=410){
 if(active)el.animate([{opacity:0,transform:from},{opacity:1,transform:'none'}],
  {duration,delay,easing:bounce,fill:'backwards'})
}
if(active){
 all('.leader').forEach((card,i)=>enter(card,150+i*85,'translateY(16px) scale(.96)'))
 const title=one('h1'),label=title.textContent
 title.setAttribute('aria-label',label)
 title.replaceChildren()
 let lag=0
 for(const word of label.split(' ')){
  const group=document.createElement('span')
  group.style.whiteSpace='nowrap'
  for(const char of word){
   const letter=document.createElement('span')
   letter.style.setProperty('--glint',1200+lag*2+'ms')
   letter.textContent=char;letter.style.display='inline-block';group.append(letter)
   enter(letter,lag,'translateY(32px) rotate(9deg) scale(.55)',540);lag+=22
  }
  title.append(group,' ')
 }
 const start=performance.now()
 function count(now){
  const t=Math.max(0,Math.min(1,(now-start)/1050))
  for(const [el,num] of numbers)el.textContent=Math.round(num*(1-(1-t)**4)).toLocaleString('en-US')
  if(t<1)counter=requestAnimationFrame(count)
 }
 counter=requestAnimationFrame(count)
}
function onRender(selector,fn){
 const root=one(selector)
 new MutationObserver(()=>fn(root)).observe(root,{childList:true})
 fn(root)
}
onRender('#grid',root=>{
 all('tbody tr',root).forEach((row,i)=>{
  const score=row.querySelector('.score')
  if(score){
   score.style.setProperty('--level',parseFloat(score.textContent)+'%')
   score.style.setProperty('--lag',Math.min(i,12)*25+'ms')
  }
  if(i<18)enter(row,i*22,'translateX(-16px)',320)
 })
})
onRender('#plot',root=>{
 all('.series',root).forEach((line,i)=>{
  line.querySelector('polyline').style.animationDelay=i*26+'ms'
  all('circle',line).forEach((dot,j)=>dot.style.animationDelay=(i*26+j*205)+'ms')
 })
 all('tbody tr',root).forEach((row,i)=>enter(row,i*26))
})
onRender('#legend',root=>all('button',root).forEach((el,i)=>enter(el,i*17,'scale(.87)')))
onRender('#content',root=>all('h3,p,tr',root).slice(0,22).forEach((el,i)=>enter(el,i*18,'translateY(12px)')))
const reveal=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  reveal.unobserve(entry.target)
  enter(entry.target,0,'translateY(40px) scale(.98)',560)
  for(const el of all('polyline,circle',entry.target))for(const a of el.getAnimations())a.play()
 }
})
if(active){
 for(const el of all('#plot polyline,#plot circle'))for(const a of el.getAnimations())a.pause()
 reveal.observe(one('#research'))
}
document.addEventListener('pointerdown',e=>{
 if(!active||!e.target.closest('button:not(:disabled),.pick,.series,a'))return
 const dialog=e.target.closest('dialog')
 const bounds=dialog?.getBoundingClientRect()
 for(let i=0;i<9;i++){
  const dot=document.createElement('i')
  dot.className='spark'
  const angle=i*2*Math.PI/9,distance=23+Math.random()*27
  dot.style.cssText='position:fixed;pointer-events:none;z-index:50;width:5px;height:5px;border-radius:50%;background:'+['#74f7dc','#96baff','#a991ff'][i%3]+';left:'+e.clientX+'px;top:'+e.clientY+'px'
  ;(dialog||document.body).append(dot)
  if(bounds&&getComputedStyle(dialog).transform!=='none'){
   dot.style.left=e.clientX-bounds.left+'px';dot.style.top=e.clientY-bounds.top+dialog.scrollTop+'px'
  }
  const animation=dot.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translate('+Math.cos(angle)*distance+'px,'+Math.sin(angle)*distance+'px) scale(.2)'}],{duration:460,easing:'ease-out'})
  animation.onfinish=()=>dot.remove()
 }
})
})()
}
