document.body.insertAdjacentHTML('beforeend','\n<div id=workspace><div id=workViz></div><div id=workBox>\n<div class=qrow><b id=qname></b><button id=ret>상세 설정</button></div>\n<div class=qrow aria-live=polite><span id=qnum></span><small id=qsub></small></div>\n<div class=qgrid id=selectors></div><div class=qbtn id=qbuttons></div><div class=qhelp id=qhelp></div></div></div>\n')
document.querySelectorAll('.ls a').forEach((el,i)=>el.onclick=e=>{e.preventDefault();parent.showView(i)})
document.querySelectorAll('.ls-note a[href="studio.html"]').forEach(el=>el.hidden=true)

;(()=>{
const el=id=>document.getElementById(id),twin=!!el('room'),visual=twin?document.querySelector('.stage'):el('floorPlan'),marker=document.createComment('view')
visual.before(marker)
let toggle=document.createElement('button');toggle.id='toggleQuick';toggle.innerText='← 한 화면에서 조작하기';document.querySelector('main').prepend(toggle)
const pairs=twin?[['room','공간'],['sky','날씨'],['presence','재실'],['season','계절']]:[['floors','규모'],['floor','층'],['mode','정책'],['weather','날씨']]
const refs=[]
for(let [id,l] of pairs){let lab=document.createElement('label'),c=document.createElement('select');c.id='q'+id;lab.textContent=l;lab.append(c);el('selectors').append(lab);let o=el(id);refs.push([c,o]);c.onchange=()=>{o.value=c.value;o.dispatchEvent(new Event('change'));refresh()}}
const time=document.createElement('input');time.type='range';time.min=0;time.max=23;time.className='qfull';time.id='qtime';time.setAttribute('aria-label','시각');el('selectors').before(time)
time.oninput=()=>{el('hour').value=time.value;el('hour').dispatchEvent(new Event(twin?'input':'change'));refresh()}
const options=o=>o.tagName==='SELECT'?o.innerHTML:Array.from(o.querySelectorAll('label'),l=>'<option value="'+l.querySelector('input').value+'">'+l.querySelector('b').textContent+'</option>').join('')
function refresh(){
 if(!document.body.classList.contains('quick'))return
 for(let [c,o] of refs){
  // The closed list has room for the name. The area stays in the full settings.
  const list=options(o).replace(/　[\d.,]+ m²/g,'');if(c.dataset.list!==list){c.innerHTML=list;c.dataset.list=list}c.value=o.value;c.disabled=!!o.disabled}
 time.value=el('hour').value;time.disabled=el('hour').disabled
 el('qname').textContent=twin?'탈린공대 · 3D':'조명 정책 비교'
 el('qnum').textContent=(+time.value)+'시  ·  '+el(twin?'total':'kw').textContent
 el('qsub').textContent=twin?el('value').textContent:el('diff').textContent
 el('qhelp').textContent=twin?'모의 조명 · 층 버튼으로 내부를 보고, 방을 선택해 출력 변화를 확인하세요.':el('zoneName').textContent+' · '+el('because').textContent
 el('qhelp').translate=twin
 if(twin){
;[...el('qbuttons').children].forEach((b,i)=>b.setAttribute('aria-pressed',[el('mapMode'),document.querySelector('[data-view=stack]'),document.querySelector('[data-view=plan]')][i].getAttribute('aria-pressed')))
el('applyPreview').disabled=el('level').disabled
el('qsub').textContent=el('detail').textContent.split(' · ').pop()
el('revertPreview').disabled=el('undo').disabled
}else [...el('qbuttons').children].forEach((b,i)=>b.setAttribute('aria-pressed',el(['unknown','outage'][i]).checked))
}
const actions=twin?[['mapMode','자연광 분포'],['[data-view=stack]','건물 전체'],['[data-view=plan]','평면도']]:[['unknown','재실 미상'],['outage','통신 장애']]
for(let [s,label] of actions){let b=document.createElement('button');b.textContent=label;el('qbuttons').append(b);let target=s[0]==='['?document.querySelector(s):el(s);b.onclick=()=>{target.click();if(!twin)b.setAttribute('aria-pressed',target.checked);refresh()}}
if(twin){
 const compare=document.createElement('button')
 compare.id='compareLights'
 compare.type='button'
 compare.translate=false
 const locale=document.documentElement.lang.split('-')[0]
 compare.textContent=locale==='en'?'Lights & HVAC':locale==='ja'?'照明と空調':'조명·냉난방'
 compare.setAttribute('aria-haspopup','dialog')
 compare.onclick=()=>{
  el('daylightOpen').click()
  if(el('daylightPanel')?.open)el('dlHVAC').click()
 }
 el('daylightPanel').addEventListener('close',()=>compare.focus({preventScroll:true}))
 el('ret').before(compare)
 const bar=document.createElement('div');bar.className='qbtn';bar.style.marginTop='6px'
 bar.innerHTML='<button id="applyPreview">집중 90% 적용</button><button id="revertPreview">되돌리기</button>'
 el('qbuttons').after(bar)
 el('applyPreview').onclick=()=>{document.querySelector('[data-power="90"]').click();el('apply').click();refresh()}
 el('revertPreview').onclick=()=>{el('undo').click();refresh()}
}
function quick(v){
 document.body.classList.toggle('quick',v)
 if(v){el('workViz').append(visual);el('workspace').scrollTop=0}
 else marker.after(visual)
 window.scrollTo(0,0);refresh();requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
}
el('ret').onclick=()=>quick(false);toggle.onclick=()=>quick(true)
new MutationObserver(refresh).observe(el(twin?'total':'kw'),{subtree:true,childList:true})
window.addEventListener('click',()=>requestAnimationFrame(refresh))
quick(true)
})()
