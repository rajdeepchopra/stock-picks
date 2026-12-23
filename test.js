const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},elem=id=>elements[id]??={showModal(){},focus(){},replaceChildren(){},append(){},getContext:()=>({scale(){},beginPath(){},lineTo(){},stroke(){}})}
const context=vm.createContext({document:{getElementById:elem,querySelector:elem,createElement:elem},location:{protocol:'file:'},matchMedia:()=>({matches:true})})
vm.runInContext(['data.js','app.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n'),context)
for(let t of ['68.8','66.7','30.58%','22.66%'])assert(elem('grid').innerHTML.includes(t))
context.render(1);assert(elem('grid').innerHTML.includes('27.30%'))
context.render(2);assert(elem('grid').innerHTML.includes('Shares Δ 5Y'))
context.info();context.sources();context.details(1);context.chat(0)
assert(context.lookup('MU ROE').includes('22.66%'))
assert(!context.lookup('MU ROE').includes('NVDA'))
global.fetch=async(url,opt)=>{assert.equal(JSON.parse(opt.body).tools[0].type,'web_search');return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:'Test',annotations:[{url:'https://www.sec.gov'}]}]}]})}}
require('./server').research([{role:'user',text:'Test'}]).then(x=>{assert.deepEqual(x,{text:'Test',urls:['https://www.sec.gov']});console.log('Passed')})
assert.equal(vm.runInContext('universe.length',context),1000)
assert.equal(vm.runInContext('new Set(universe.map(x=>x.t)).size',context),1000)
assert(context.lookup('AAPL').includes('Excluded'))
assert(context.lookup('TSLA ROE').includes('19.12%'))
elem('filter').value=''
elem('search').value='Alphabet'
context.render(0)
assert(elem('grid').innerHTML.includes('GOOGL'))
elem('search').value=''
elem('filter').value='Qualified'
context.render(0)
assert(elem('grid').innerHTML.includes('TSLA'))
assert(!elem('grid').innerHTML.includes('AAPL'))
elem('filter').value=''
elem('sort').value='vti'
context.render(0,24)
assert(elem('grid').innerHTML.includes('Zillow'))
context.inspectRow(0)
assert(elem('content').innerHTML.includes('5.53%'))
console.log(vm.runInContext("['Qualified','Excluded','Incomplete'].map(count)",context))
assert.equal(context.exportRows().split('\n').length,1001)
assert.equal(vm.runInContext('universe.filter(x=>x.s).every(x=>!x.failures.length && x.values.every(Number.isFinite))',context),true)
for(let i=0;i<1000;i++)context.inspectRow(i)
elem('sort').value='score'
context.render(0)
assert(elem('grid').innerHTML.indexOf('PAYC')>elem('grid').innerHTML.indexOf('NVDA'))
assert(context.lookup('PAYC ROE').includes('28.42%'))
assert(vm.runInContext('universe.every(r=>r.values.some(Number.isFinite))',context))
console.log('Full gates',vm.runInContext('universe.filter(r=>r.values.every(Number.isFinite)).length',context))
console.log('Original listings',vm.runInContext('universe.slice(0,25).map(x=>x.t)',context))
assert.equal((elem('plot').innerHTML.match(/<polyline/g)||[]).length,16)
assert.equal((elem('plot').innerHTML.match(/<circle/g)||[]).length,80)
context.chart('Table')
assert.equal((elem('plot').innerHTML.match(/<tr>/g)||[]).length,17)
assert(vm.runInContext("annual(stocks[2],2021)===20.43 && annual(stocks[2],2026)==null && annual(stocks[0],2026)===88.26",context))
context.toggle(0)
assert.equal((elem('plot').innerHTML.match(/<tr>/g)||[]).length,16)
context.pick(0,true);context.pick(1,true);context.comparePicked()
assert(elem('content').innerHTML.includes('AAPL')&&elem('content').innerHTML.includes('MSFT'))
for(const n of [1,2]){
 elem('filter').value=String(n);context.render(0)
 assert(vm.runInContext('filtered.length>0 && filtered.every(r=>r.complete&&r.failures.length==='+n+')',context))
 console.log(n,'misses',vm.runInContext('filtered.length',context))
}
elem('filter').value='';elem('sort').value='miss';context.render(0)
assert(vm.runInContext('filtered.slice(0,16).every(r=>r.s)&&!filtered.at(-1).complete',context))
let dismissed=false
elem('dialog').close=()=>{dismissed=true}
context.inspectRow(679)
assert(elem('content').innerHTML.includes('PAYC'))
elem('close').onclick()
assert(dismissed)
elem('filter').value='top'
elem('sort').value='score'
context.render(0)
assert(vm.runInContext('filtered.length===100 && filtered.every((r,i)=>r.rank===i+1 && (!i||r.total<=filtered[i-1].total)) && filtered.some(r=>r.state==="Excluded")',context))
assert.equal((elem('grid').innerHTML.match(/class="pick"/g)||[]).length,100)
assert(elem('grid').innerHTML.includes('Partial'))
assert.equal(context.exportRows().split('\n').length,101)
elem('filter').value='strict'
context.render(0)
assert(vm.runInContext("filtered.length===16&&filtered.every(r=>r.complete&&!r.failures.length&&r.state==='Qualified')",context))
assert(elem('grid').innerHTML.includes('Forward PEG'))
assert(elem('grid').innerHTML.includes('1.062'))
assert(vm.runInContext("stocks.filter(s=>s.points[7]).map(s=>s.ticker).join()==='WRB,KNSL'",context))
assert(vm.runInContext("stocks.find(s=>s.ticker==='INTU').data[1][4]==='N/A'",context))

assert(vm.runInContext('stocks.every(s=>Number.isFinite(s.priceGrowth)&&s.points.length===max.length)&&pricePoints(-1)===0&&pricePoints(NaN)===0&&pricePoints(12)===6&&pricePoints(50)===10',context))
elem('sort').value='price'
context.render(0)
assert(vm.runInContext('filtered.every((r,i)=>!i||filtered[i-1].s.priceGrowth>=r.s.priceGrowth)',context))
assert(context.exportRows().includes('Price CAGR'))
assert.equal((elem('leaders').innerHTML.match(/class="leader"/g)||[]).length,3)
assert(elem('leaders').innerHTML.includes('MU'))
assert(context.lookup('nvda').includes('66.7/100'))
assert(context.lookup('aapl roe').includes('AAPL'))
assert(!elem('grid').innerHTML.includes('undefined'))
elem('filter').value=''
elem('sort').value='score'
context.render(0)
assert.equal(context.exportRows(),fs.readFileSync('VTI-screen.csv','utf8'))
