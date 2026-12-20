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
 el('msg').textContent=(applied?'모의 적용 완료':'미리보기')+' · 예약 대비 '+(next>base?'+':'')+num(next-base)+' kW'
 el('apply').disabled=applied
 el('undo').textContent=applied?'적용 취소':'비교 초기화'
 document.querySelectorAll('#panel select').forEach(s=>s.disabled=applied)
 search()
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
el('panel').onchange=()=>{compare()}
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
try{compare()}catch{el('panel').hidden=true;el('audit').textContent='합성 모델을 읽지 못했습니다. fleet.js 파일을 확인하세요.'}
el('extra').addEventListener('toggle',()=>{
 if(!el('extra').open)return
 const panel=el('panel').getBoundingClientRect()
 if(panel.bottom>innerHeight && panel.height<=innerHeight)
   el('panel').scrollIntoView({block:'nearest'})
})
