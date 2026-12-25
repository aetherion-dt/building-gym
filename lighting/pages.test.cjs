const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const has=(page,id)=>new RegExp('id="?'+id+'["\\s>]').test(page)

test('each lighting page has one title',()=>{
 for(const name of ['index.html','twin.html','sites.html','ble.html','studio.html','solar-replay/index.html'])assert.equal(read(name).split('<h1').length,2,name)
})
test('the receiver page says that no real hardware was measured, in three languages',()=>{
 const page=read('ble.html'),title=page.slice(page.indexOf('titleRow'),page.indexOf('class="readout"'))
 for(const line of ['신호는 모의입니다. 실제 BLE 장비로 측정하지 않았습니다.','Simulated signals. No real BLE hardware was measured.','信号は模擬です。実際のBLE機器では測定していません。'])assert(title.includes(line),line)
 assert.equal(page.split('data-en="').length,page.split('data-ja="').length)
})
test('the receiver page keeps its strict content policy',()=>{
 const page=read('ble.html')
 assert(page.includes("default-src 'none'")&&page.includes("connect-src 'none'"))
 assert(!/<script>|<style>|style="|onclick=/.test(page))
})
test('every element that a script asks for exists',()=>{
 const ble=read('ble.html'),sites=read('sites.html')
 for(const [,id] of read('ble-view.js').matchAll(/\bel\('(\w+)'\)/g))assert(has(ble,id),id)
 for(const [,id] of read('viewer.js').matchAll(/Kt\(["']#(\w+)["']\)/g))if(!['bearing','solarBearing'].includes(id))assert(has(sites,id),id)
 assert(sites.includes('class="badge"')&&sites.includes('class="tools"'))
})
test('the studio opens four views and hides their second title',()=>{
 const page=read('studio.html')
 assert.equal(page.split('<iframe').length,5)
 assert.equal(page.split('onclick="showView(').length,5)
 assert.equal(page.split('?compact=1').length,5)
 for(const css of ['ble.css','sites.css'])assert(/\.compact :is\(\.titleRow/.test(read(css)),css)
})
test('small print stays readable',()=>{
 for(const name of ['ble.css','sites.css','studio.html','focus.css','solar-replay/solar.css'])for(const [text,size] of read(name).matchAll(/font(?:-size)?:[^;}]*?(\d+(?:\.\d+)?)px/g))if(+size)assert(+size>=12,name+' '+text)
})
test('the twin tour opens its result with the room occupied again, below the totals that stay on screen',()=>{
 const source=read('guide.js'),part=source.slice(source.indexOf(' function finish(end){'),source.indexOf(" by('startWalk').onclick"))
 const nodes={},by=id=>nodes[id]??={focus(){},dispatchEvent(e){this.told=e.type},scrollIntoView(){nodes.shown=by('presence').value},offsetHeight:100,getBoundingClientRect:()=>({top:64})}
 by('presence').value='off'
 const desk={open:true,close(){this.open=false}}
 require('node:vm').runInNewContext('let index=4,target,restoreControl,returnY=0;'+part+';finish(true)',{by,desk,twin:true,bar:{},say:ko=>ko,schedule(){},restoreScene(){},window:{scrollBy(o){nodes.moved=o.top}},getComputedStyle:()=>({position:'sticky',top:'64px'}),Event:class{constructor(type){this.type=type}}})
 assert.deepEqual([nodes.shown,by('presence').told,nodes.moved],['on','change',64-100-64-10])
})
test('the English situation names get two columns on narrow phones',()=>{
 assert.match(read('ble.css'),/@media\(max-width:389px\)\{#steps:lang\(en\)\{grid-template-columns:repeat\(2,/)
})
