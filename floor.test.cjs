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
 // 12px beside the page on every phone, 36px on a PC, and content no wider than 1240px.
 for(const file of ['floor.css','lighting/twin.css','lighting/studio.html','lighting/focus.css']){
  const css=read(file);assert.match(css,/max-width:1312px;margin:auto;padding:\d+(px)? clamp\(12px,3vw,36px\)/,file)
 }
 assert.match(read('operations/view.css'),/header,main\{width:min\(1240px,100% - clamp\(24px,6vw,72px\)\);margin:auto\}/)
 // The operations room draws its own bar: 44px controls from 6px below the top, 56px with the line.
 assert.match(read('operations/view.css'),/header\{[^}]*min-height:56px;padding:6px 0 5px;[^}]*\}\nheader :is\(select,button\)\{min-height:44px\}/)
})

test('chosen conditions are kept in the address and only accepted when the page offers them',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'common/keep.js'),'utf8')
 const open=search=>{
  const handlers=[],location={href:'https://example.org/p?'+search,search:'?'+search}
  const field=(value,more={})=>({value,querySelectorAll:()=>[],checkValidity(){return !more.max||+this.value<=more.max},...more})
  const radios=['a','b'].map((value,i)=>({value,checked:!i})),nodes={price:field('150',{max:1000}),sky:field('sun'),fault:field('on',{type:'checkbox',checked:false}),policy:{querySelectorAll:()=>radios}}
  const context={URL,URLSearchParams,location,clearTimeout,setTimeout:run=>run(),document:{getElementById:id=>nodes[id],addEventListener:(name,run)=>handlers.push(run)},history:{state:null,replaceState(state,title,url){location.href=String(url)}}}
  let zone=3
  vm.runInNewContext(source+"\n;keepView(['price','sky','fault','policy',['zone',read,write]])",Object.assign(context,{read:()=>zone,write:v=>{zone=+v}}))
  return {nodes,radios,location,act:()=>handlers[0](),zone:()=>zone}
 }
 const first=open('lang=ko&role=desk')
 first.act();assert.equal(first.location.href,'https://example.org/p?lang=ko&role=desk')
 first.nodes.price.value='220';first.nodes.fault.checked=true;first.radios[0].checked=false;first.radios[1].checked=true;first.act()
 assert.equal(first.location.href,'https://example.org/p?lang=ko&role=desk&price=220&fault=1&policy=b')
 const again=open('lang=en&price=220&fault=1&policy=b&zone=7')
 assert.deepEqual([again.nodes.price.value,again.nodes.fault.checked,again.radios[1].checked,again.zone()],['220',true,true,7])
 again.nodes.price.value='150';again.act();assert(!again.location.href.includes('price'))
 // Out of range, or not a choice of this page.
 const wrong=open('price=5000&policy=z');assert.equal(wrong.nodes.price.value,'150');assert(wrong.radios[0].checked)
})

test('every page with conditions keeps them',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
 for(const [page,...ids] of [['index.html','day'],['campus/index.html','priceK','mode','zone'],['campus/fleet.html','building','hour','filter'],['lighting/index.html','mode','weather','zone'],['lighting/twin.html','hour','room','view'],['lighting/sites.html','hour','season']]){
  const html=read(page),call=html.slice(html.indexOf('keepView(['))
  assert(html.indexOf('common/keep.js')>0&&html.indexOf('common/keep.js')<html.indexOf('keepView(['),page)
  for(const id of ids)assert(call.slice(0,400).includes("'"+id+"'"),page+' '+id)
 }
 assert.match(read('operations/index.html'),/common\/keep\.js/);assert.match(read('operations/app.js'),/keepView\(\[\.\.\.fields/)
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

test('the weekly totals keep one value to a line where two do not fit',()=>{
 const css=fs.readFileSync(path.join(__dirname,'climate.css'),'utf8')
 assert.match(css,/#totals p\{grid-area:1\/1\/2\/-1;/)
 assert.match(css,/@media\(max-width:1240px\)\{\n #totals>div\{grid-template-columns:minmax\(0,1fr\)\}/)
})

test('the operations guide leads to the control of its first step',()=>{
 const source=fs.readFileSync(path.join(__dirname,'operations/app.js'),'utf8')
 const part=source.slice(source.indexOf(" $('guide').onclick"),source.indexOf(" $('lang').onchange"))
 const done=[],node={guide:{},desk:{hidden:true},help:{click(){done.push('close')}},play:{scrollIntoView(){done.push('show')},focus(){done.push('focus')}}}
 vm.runInNewContext(part,{$:id=>node[id],mode:i=>done.push('mode '+i)})
 node.guide.onclick({target:{id:'other'}})
 node.guide.onclick({target:{id:'toControls'}})
 assert.deepEqual(done,['mode 0','close','show','focus'])
 assert(source.includes('<button id="toControls">'))
})
