const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('app.js','utf8').split('// Motion layer')[1]
const frames=new Set(),elements={},events={}
let id=0,cancelled=0
const canvasContext={setTransform(){},clearRect(){},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}},fillRect(){},beginPath(){},lineTo(){},stroke(){},arc(){},fill(){}}
const element=name=>elements[name]??={textContent:'Compounder screen',width:680,height:240,
 style:{setProperty(){}},classList:{toggle(){}},getContext:()=>canvasContext,append(){},replaceChildren(){},
 querySelectorAll:()=>[],addEventListener(k,fn){events[k]=fn},animate(){},setAttribute(){}}
const document={body:element('body'),documentElement:element('html'),querySelector:element,
 querySelectorAll:()=>[],createElement:element,addEventListener(k,fn){events[k]=fn},
 getAnimations:()=>[{cancel(){cancelled++}}]}
const preference={matches:false,addEventListener(k,fn){events[k]=fn}}
class Observer{observe(){}}
const context={document,window:{},matchMedia:()=>preference,performance,addEventListener(){},
 requestAnimationFrame:()=>{frames.add(++id);return id},cancelAnimationFrame:i=>frames.delete(i),
 ResizeObserver:Observer,IntersectionObserver:Observer,MutationObserver:Observer}
vm.runInNewContext(source.slice(source.indexOf('if(typeof window')),context)
const button=element('#motion')
assert.equal(frames.size,2)
button.onclick()
assert.equal(frames.size,0)
assert.equal(cancelled,1)
button.onclick()
assert.equal(frames.size,1)
document.hidden=true
events.visibilitychange()
assert.equal(frames.size,0)
document.hidden=false
events.visibilitychange()
assert.equal(frames.size,1)
preference.matches=true
events.change()
assert.equal(frames.size,0)
assert(button.disabled)
console.log('Motion controls passed')
