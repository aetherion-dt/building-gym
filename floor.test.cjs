// The sentence beside a zone must state the output the lighting model chose.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const Lighting=require('./lighting/lighting.js')
function load(lang){
 const context={location:{search:'?lang='+lang},URLSearchParams,document:{documentElement:{lang:'ko'}},matchMedia:()=>({matches:false})}
 context.window=context
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'floor.js'),'utf8'),context)
 return context.Floor
}
const last=text=>+[...text.matchAll(/(\d+)%(?!p)/g)].at(-1)[1]
test('the stated reason ends in the modelled output for every policy, hour, sky and fixture type',()=>{
 for(const lang of ['ko','en','ja']){
  const {why}=load(lang)
  for(const mode of ['schedule','smart','focus','meeting','clean'])for(const weather of ['sun','cloud'])for(const dimmable of [true,false])for(let hour=0;hour<24;hour++){
   const o={floor:3,floors:3,mode,hour,weather,dimmable}
   for(const q of Lighting.simulate(o).zones)assert.equal(last(why(o,q)),q.level,[lang,mode,weather,dimmable,hour,q.id,why(o,q)].join(' '))
  }
 }
})
test('unknown occupancy is never described as vacant',()=>{
 for(const [lang,word] of [['ko','알 수 없'],['en','unknown'],['ja','不明']]){
  const {why,people}=load(lang)
  for(const mode of ['smart','focus','meeting','clean'])for(const hour of [3,14]){
   const o={mode,hour,unknown:true,dimmable:true},q=Lighting.simulate(o).zones[0]
   assert.ok(why(o,q).includes(word),why(o,q))
   assert.ok(people(q).includes(word)||/미상|unknown|不明/.test(people(q)))
  }
 }
})
test('a temporary setting and an offline light are both named',()=>{
 const {why}=load('en'),o={mode:'smart',hour:14,outage:true,dimmable:true},q=Lighting.simulate({...o,override:true,level:90,minutes:30}).zones[0]
 assert.match(why(o,q,{level:90},true),/90%.*8 offline lights/)
})

test('drop-down lists share one style that Safari sizes like the fields beside them',()=>{
 const fs=require('node:fs'),path=require('node:path')
 const css=fs.readFileSync(path.join(__dirname,'select.css'),'utf8')
 assert.match(css,/-webkit-appearance:none;appearance:none/)
 assert.match(css,/currentColor/)
 const pages=['index.html',...['campus','lighting','lighting/solar-replay','operations'].flatMap(dir=>fs.readdirSync(path.join(__dirname,dir)).filter(name=>name.endsWith('.html')).map(name=>dir+'/'+name))]
 assert.equal(pages.length,10)
 for(const page of pages){
  const html=fs.readFileSync(path.join(__dirname,page),'utf8'),link='href="'+'../'.repeat(page.split('/').length-1)+'select.css"'
  if(html.includes('<select'))assert(html.includes(link),page)
 }
 assert(fs.readFileSync(path.join(__dirname,'operations/history-view.css'),'utf8').startsWith('@import url(../select.css);'))
 // An iPhone enlarges the page when a field below 16px gets the focus.
 assert.match(fs.readFileSync(path.join(__dirname,'operations/view.css'),'utf8'),/@media\(max-width:640px\)\{\s*select,input:not\([^)]*\)\{font-size:16px!important\}/)
})

test('every page opens with the same title size, side margins and bar height',()=>{
 const fs=require('node:fs'),read=f=>fs.readFileSync(require('node:path').join(__dirname,f),'utf8')
 for(const [file,title] of [['floor.css','#floorPage .titleRow h1'],['lighting/twin.css','#tourIntro h1'],['lighting/studio.html','#views h1'],['operations/view.css','h1']]){
  const css=read(file),sizes=[...css.matchAll(/(?:^|[}{\n])\s*([^{}\n]*h1)\{[^}]*?font-size:([^;}]+)/g)].map(m=>[m[1],m[2]])
  assert.deepEqual(sizes,[[title,'24px'],[title,'20px']],file)
  assert(css.includes('@media(max-width:759px){'+title+'{font-size:20px}}'),file)
 }
 // 12px beside the page on every phone, 3% above 400px, and no page wider than 1440px.
 for(const file of ['floor.css','lighting/twin.css','lighting/studio.html','lighting/focus.css']){
  const css=read(file);assert.match(css,/max-width:1440px;margin:auto;padding:\d+(px)? max\(12px,3%\)/,file)
 }
 assert.match(read('operations/view.css'),/header,main\{width:calc\(min\(100%,1440px\) - max\(24px,6%\)\);margin:auto\}/)
 // The operations room draws its own bar: 44px controls from 6px below the top, 56px with the line.
 assert.match(read('operations/view.css'),/header\{[^}]*min-height:56px;padding:6px 0 5px;[^}]*\}\nheader :is\(select,button\)\{min-height:44px\}/)
})

test('only Korean keeps its words whole, so Japanese can wrap',()=>{
 for(const file of ['floor.css','lighting/twin.css','operations/view.css']){
  const css=fs.readFileSync(path.join(__dirname,file),'utf8')
  assert.deepEqual([...css.matchAll(/([^{}\n]*)\{[^}]*word-break:keep-all/g)].map(m=>m[1]),['body:lang(ko)'],file)
 }
})

test('the operations room follows the system theme until one is chosen',()=>{
 const source=fs.readFileSync(path.join(__dirname,'operations/app.js'),'utf8'),part=source.slice(source.indexOf('const systemDark'),source.lastIndexOf('\ninit()'))
 for(const [saved,system,dark] of [[null,true,true],[null,false,false],['light',true,false],['dark',false,true]]){
  let shown
  vm.runInNewContext(part,{matchMedia:()=>({matches:system,addEventListener(){}}),window:{addEventListener(){}},localStorage:{getItem:()=>saved},setOpsTheme:v=>{shown=v}})
  assert.equal(shown,dark)
 }
})
