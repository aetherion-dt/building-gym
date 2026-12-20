'use strict'
const el=id=>document.getElementById(id)
const num=v=>v.toLocaleString('ko-KR',{maximumFractionDigits:2})
const field=new URLSearchParams(location.search).get('view')==='field'
const checked=new Set()
let data,applied=false,page=0,items
el('hour').innerHTML=Array.from({length:24},(_,i)=>'<option value="'+i+'">'+i+'시</option>').join('')
el('hour').value=14
function compare(){
 el('conditions').textContent=['kind','weather','hour','missing'].map(id=>el(id).selectedOptions[0].text).join(' · ')
 const o={building:el('building').value,kind:el('kind').value,policy:el('policy').value,cloud:!!el('weather').selectedIndex,hour:+el('hour').value,missing:!el('missing').selectedIndex}
 data=campus(o)
 const {rows,total,base,next,faults,unknown}=data
 el('scope').textContent=num(rows.length)+'구역 · '+num(total)+'등　/　통신 장애 '+faults+'등 · 재실 누락 '+unknown+'구역'
 const max=Math.max(base,next,1)
 el('bars').innerHTML=[['시간 예약',base],[applied?'모의 적용 중':'비교안',next]].map(([label,v])=>'<div class="line">'+label+'<strong>'+num(v)+' kW</strong></div><div class="track"><i style="width:'+v/max*100+'%"></i></div>').join('')
 const gap=base-next
 const pct=base?' ('+num(Math.abs(gap)*100/base)+'%)':''
 el('msg').innerHTML=o.hour+'시 · '+el('policy').selectedOptions[0].text+' · '+(applied?'모의 적용 중':'시간 예약 대비 예상 변화')+
  '<b class="'+(gap<0?'rise':'')+'">'+(gap?num(Math.abs(gap))+' kW '+(gap>0?'절감':'증가')+pct:'전력 변화 없음')+'</b>'
 el('apply').textContent=applied?'적용됨':'이 조건으로 모의 적용'
 if(!field)dailyProfile(o)
 el('apply').disabled=applied
 el('undo').textContent=applied?'적용 취소':'비교 초기화'
 document.querySelectorAll('#panel select').forEach(s=>s.disabled=applied)
 search()
}
function dailyProfile(o){
 let box=el('dayProfile')
 if(!box){
  box=document.createElement('details')
  box.id='dayProfile'
  el('scope').after(box)
 }
 const hours=Array.from({length:24},(_,hour)=>{
  const {base,next}=campus({...o,hour})
  return {base,next}
 })
 const sum=k=>hours.reduce((a,h)=>a+h[k],0)
 const delta=sum('base')-sum('next')
 const max=Math.max(1,...hours.flatMap(h=>[h.base,h.next]))
 const line=(key,color,dash)=>'<polyline stroke="'+color+'" stroke-width="3" stroke-dasharray="'+dash+'" fill="none" points="'+hours.map((h,i)=>(8+i*13)+','+(104-94*h[key]/max)).join(' ')+'"/>'
 box.innerHTML='<summary style="cursor:pointer;padding:12px 0;font-weight:bold">하루 예상 '+num(Math.abs(delta))+' kWh '+(delta>=0?'절감':'증가')+' ('+num(Math.abs(delta)*100/sum('base'))+'%)</summary>'+
  '<small>시간별 전력이 1시간 유지된다고 가정한 모의 합계입니다. 날씨 조건은 하루 동안 고정됩니다.</small>'+
  '<p>예약 '+num(sum('base'))+' → 비교안 '+num(sum('next'))+' kWh</p>'+
  '<svg viewBox="0 0 315 114" style="width:100%;display:block" aria-hidden="true"><path d="M8 10H307M8 57H307M8 104H307" stroke="#d7e2e9"/>'+line('base','#915320','5 4')+line('next','#00766d','none')+'<path id="hourLine" stroke="#203954" stroke-width="2"/></svg>'+
  '<input id="dayHour" aria-label="비교할 시각" type="range" min="0" max="23" value="'+o.hour+'" style="width:100%;height:34px"><output id="dayPoint"></output>'
 function point(){
  const i=+el('dayHour').value,x=8+i*13
  el('hourLine').setAttribute('d','M'+x+' 3V110')
  el('dayPoint').textContent=i+'시 · ┄ 예약 '+num(hours[i].base)+' / ━ 비교안 '+num(hours[i].next)+' kW'
 }
 el('dayHour').oninput=point
 point()
}
function floorSummary(r){
 let box=el('floorSummary')
 if(!box){
  box=document.createElement('div')
  box.id='floorSummary'
  box.style.cssText='background:#edf6f5;padding:12px;border-radius:10px;margin:10px 0'
  el('count').before(box)
 }
 box.hidden=!r
 if(!r)return
 const level=r.id.slice(0,4)
 const group=data.rows.filter(z=>z.b===r.b&&z.f===r.f)
 const watts=k=>group.reduce((sum,z)=>sum+z[k],0)
 box.innerHTML='<b>'+r.b+'동 '+r.f+'층 · '+group.length+'구역 · '+el('hour').value+'시</b>'+
 '<div>예약 '+num(watts('before'))+' → 비교안 '+num(watts('after'))+' W</div>'+
 '<small>선택 용도 전체 · 통신 장애 '+group.reduce((n,z)=>n+z.failed.length,0)+'등 · 재실 미상 '+group.filter(z=>z.people===null).length+'곳</small>'+
 '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;min-height:46px">'+'<a href="https://labs.atrn.ai/demo/occupancy-engine/campus/scale.html?role=desk&amp;level='+level+'" target="_blank" rel="noopener">재실 범위 ↗</a>'+'<a href="https://labs.atrn.ai/demo/room-intelligence/campus/campus.html?role=desk&amp;level='+level+'" target="_blank" rel="noopener">회의실 예약 ↗</a>'+'</div><small>같은 층 열기 · 시각과 모의 데이터는 별도입니다.</small>'
}
function search(){
 const q=el('query').value.trim().toUpperCase(),mode=el('filter').value
 items=data.rows.filter(r=>r.id.includes(q)&&(mode!=='new'||!checked.has(r.id))&&(mode==='all'||(mode!=='missing'&&r.failed.length)||(mode!=='offline'&&r.people===null)))
 page=0
 show()
}
function show(){
 const start=page*5,rows=items.slice(start,start+5)
 el('count').textContent=items.length?num(items.length)+'개 구역 · 동-층-구역 순':'일치하는 구역이 없습니다. 검색어나 점검 대상을 바꿔 주세요.'
 el('list').innerHTML=rows.map((r,i)=>'<button data-i="'+i+'">'+r.id+'<span>'+(checked.has(r.id)?'확인 · ':'')+(r.failed.length?'통신 '+r.failed.length+'등 ':'')+(r.people===null?'재실 누락':r.failed.length?'':'정상')+'</span></button>').join('')
 el('prev').disabled=!page
 el('more').disabled=start+5>=items.length
 el('page').textContent=items.length?(page+1)+' / '+Math.ceil(items.length/5):'—'
 function detail(i){
  const r=rows[i]
  floorSummary(r)
  el('detail').hidden=!r
  if(!r)return
  el('detail').innerHTML='<h2>'+r.id+' · '+(r.meeting?'회의실':'업무 공간')+'</h2><p>재실 '+(r.people===null?'미상 · 소등 보류':r.people+'명')+' / 일광 '+r.sun+'%p</p><p>명령 대상 '+(r.count-r.failed.length)+'등 · 출력 '+r.level+'%</p><small>예약 → '+(applied?'모의 적용':'비교안')+'</small><strong>'+num(r.before)+' → '+num(r.after)+' W</strong><p>'+(r.failed.length?'통신 장애 · '+r.failed.map(j=>r.id+' #'+j).join(', ')+' · 60% 유지':'통신 정상')+'</p>'
  if(r.failed.length||r.people===null){
   const btn=document.createElement('button')
   btn.textContent=checked.has(r.id)?'확인 취소':'장애 확인 기록'
   btn.onclick=()=>{
    if(checked.has(r.id))checked.delete(r.id)
    else checked.add(r.id)
    if(el('filter').value==='new'){search();el('filter').focus()}
    else{show();detail(i);el('detail').focus()}
   }
   el('detail').append(btn)
  }
  el('list').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 }
 el('list').onclick=e=>{const b=e.target.closest('button');if(b){detail(+b.dataset.i);el('detail').focus()}}
 detail(0)
}
el('more').onclick=()=>{page++;show()}
el('prev').onclick=()=>{page--;show()}
el('query').oninput=el('filter').onchange=search
el('panel').onchange=e=>{if(e.target.id!=='dayHour')compare()}
el('apply').onclick=()=>{el('extra').open=false;applied=true;compare();el('undo').focus()}
el('undo').onclick=()=>{
 if(!applied){document.querySelectorAll('#panel select').forEach(s=>s.selectedIndex=0);el('hour').value=14}
 applied=false;compare();el('apply').focus()
}
if(field){
 el('panel').hidden=true
 document.querySelector('h1').textContent='현장 장애 조회 · 14시'
 document.querySelector('a').href='index.html?role=field'
 document.querySelector('a').textContent='단건 점검'
}
const requestedLevel=new URLSearchParams(location.search).get('level')||''
const validLevel=/^[ABC]-[0-9]{2}$/.test(requestedLevel)&&+requestedLevel.slice(2)>0&&+requestedLevel.slice(2)<=({A:20,B:32,C:48})[requestedLevel[0]]
if(validLevel&&!field){
 el('query').value=requestedLevel+'-'
 el('filter').value='all'
}
try{compare()}catch{el('panel').hidden=true;el('audit').textContent='합성 모델을 읽지 못했습니다. fleet.js 파일을 확인하세요.'}
el('extra').addEventListener('toggle',()=>{
 if(!el('extra').open)return
 const panel=el('panel').getBoundingClientRect()
 if(panel.bottom>innerHeight && panel.height<=innerHeight)
   el('panel').scrollIntoView({block:'nearest'})
})

if(validLevel&&!field)requestAnimationFrame(()=>el('audit').scrollIntoView())
