;(()=>{
 const by=id=>document.getElementById(id)
 const twin=!!by('harvest')
 const num=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:3})
 const scope=()=>twin?'공간 '+current.id:num(inputs().floors*960)+'등'
 const energy=()=>lastImpact[0].reduce((a,p)=>a+p[1],0)
 const info=()=>twin?[by('season'),by('facing'),by('sky'),by('presence')].map(s=>s.selectedOptions[0].text).join(' · ')+(by('harvest').checked?' · 일광 켬':' · 일광 끔'):
  ['mode','weather','hardware'].map(id=>by(id).selectedOptions[0].text).join(' · ')
 const record=()=>({scope:scope(),energy:energy(),info:info(),kw:lastImpact[2],hour:lastImpact[1]})
 let saved=null
 function compareNow(){
  const blocked=lastImpact[4]
  by('keepA').disabled=!!blocked
  by('clearA').hidden=!saved
  const out=by('ab')
  if(!saved){out.textContent='현재 설정을 저장한 뒤 조건을 바꿔 보세요. 비교값은 이 화면에서만 유지됩니다.';return}
  const b=record()
  out.textContent='A  '+saved.scope+' · '+saved.info+' · '+num(saved.energy)+' kWh/일\n'
  if(blocked||saved.scope!==b.scope){out.textContent+='같은 공간 또는 규모에서 장애와 훈련을 해제하면 비교할 수 있습니다.';return}
  const diff=b.energy-saved.energy
  out.textContent+='B  '+b.info+' · '+num(b.energy)+' kWh/일\n하루 사용량 '+(diff===0?'동일':num(Math.abs(diff))+' kWh '+(diff<0?'감소':'증가'))+
    (saved.hour===b.hour?' · '+b.hour+'시 전력 '+num(saved.kw)+' → '+num(b.kw)+' kW':' · 시각이 달라 현재 전력 비교 생략')
 }
 by('keepA').onclick=()=>{saved=record();compareNow()}
 by('clearA').onclick=()=>{saved=null;compareNow()}
 new MutationObserver(compareNow).observe(by('metrics'),{childList:true})
 compareNow()
 const steps=twin?[
  ['[data-case=morning]','‘동향 아침’을 누르세요. 창가와 안쪽의 조명 출력을 비교합니다.',()=>true,()=>by('lux').innerText.split('\n').slice(1,3).join(' / ')],
  ['#mapMode','‘자연광 분포 보기’를 눌러 햇빛이 닿는 곳을 찾으세요.',()=>sunMap,()=>'금색은 자연광이 강한 곳입니다. 창가 등은 더 낮은 출력으로 작동합니다.'],
  ['#harvest','‘자연광 연동’을 꺼 보세요. 같은 방의 전력이 어떻게 달라질까요?',()=>!by('harvest').checked,()=>powerChange()],
  ['#harvest','‘자연광 연동’을 다시 켜 보세요.',()=>by('harvest').checked,()=>powerChange()],
  ['#presence','‘선택 공간 재실’을 ‘공실’로 바꿔 보세요.',()=>by('presence').value==='off',()=>'빈 방은 최소 출력 '+by('minimum').value+'%로 유지합니다. '+powerChange()]
 ]:[
  ['#floors','규모에서 ‘48,000등’을 선택하세요.',()=>inputs().floors===50,()=>'50개 층의 하루 예상 사용량은 '+num(energy())+' kWh입니다.'],
  ['#mode','정책을 ‘시간 예약’으로 바꿔 기준을 확인하세요.',()=>inputs().mode==='schedule',()=>'예약 시간에 켜는 방식은 하루 '+num(energy())+' kWh를 사용합니다.'],
  ['#mode','‘재실 + 일광’을 선택해 사용량을 비교하세요.',()=>inputs().mode==='smart',()=>changeDay()],
  ['#weather','날씨를 ‘흐림’으로 바꾸세요. 햇빛이 줄면 어떻게 될까요?',()=>inputs().weather==='cloud',()=>changeDay()],
  ['#outage','‘통신 장애’를 켜서 제어할 수 없는 등을 확인하세요.',()=>inputs().outage,()=>by('faults').textContent.split('/')[0]+'등의 통신이 끊겨 절감 추정을 보류했습니다.'],
  ['#outage','‘통신 장애’를 해제해 정상 운영으로 돌아가세요.',()=>!inputs().outage,()=>'절감 효과와 점검 시점이 다시 표시됩니다.']
 ]
 let index=-1,target,before,done=false
 function powerChange(){return '선택 공간 전력 '+num(before.kw*1000)+' → '+num(lastImpact[2]*1000)+' W'}
 function changeDay(){return '하루 '+num(before.energy)+' → '+num(energy())+' kWh · '+num(Math.abs(before.energy-energy()))+' kWh '+(energy()>before.energy?'증가':energy()<before.energy?'감소':'변화 없음')}
 const bar=by('walk')
 // Keep the original controls and their handlers together with the live scene.
 const desk=by('tourDesk')
 let restoreScene,restoreControl,returnY
 function place(el,parent){
  const marker=document.createComment('')
  el.before(marker);parent.append(el)
  return ()=>marker.replaceWith(el)
 }
 function meter(){
  if(!desk?.open)return
  by('walkW').textContent=num(lastImpact[2]*1000)+' W'
  by('walkRoom').textContent=by('hh').textContent
 }
 if(desk){
  new MutationObserver(meter).observe(by('metrics'),{childList:true})
  const lang=document.documentElement.lang
  by('moreLighting').textContent=lang==='ko'?'다른 조명 데모 ↓':lang==='ja'?'他の照明デモ ↓':'More lighting demos ↓'
  const words=lang==='ko'?['모의 시각','공간 전력','창가','안쪽','자연광','조명 출력']:
   lang==='ja'?['模擬時刻','室内電力','窓側','奥側','昼光','照明出力']:['Local time (sim.)','Room power','Window','Interior','Daylight','Output']
  by('walkRoom').before(document.createElement('small'))
  by('walkRoom').previousElementSibling.textContent=words[0]
  by('walkW').before(document.createElement('small'))
  by('walkW').previousElementSibling.textContent=words[1]
  const report=by('lightReadout')
  report.innerHTML='<div><span></span><span>'+words[4]+'</span><span>'+words[5]+'</span></div>'+
   words.slice(2,4).map(w=>'<div><b>'+w+'</b><span></span><strong></strong><i></i></div>').join('')
  window.showWalkLight=values=>values.forEach(([lux,output],i)=>{
   const cells=report.children[i+1].children
   cells[1].textContent=lux+' lx'
   cells[2].textContent=output+'%'
   cells[3].style.setProperty('--output',output+'%')
  })
  desk.oncancel=e=>{e.preventDefault();finish(false)}
 }
 function point(){
  target.focus({preventScroll:true})
  if(desk)return
  const box=target.getBoundingClientRect()
  const available=bar.getBoundingClientRect().top-16
  if(box.top<16||box.bottom>available)
   window.scrollBy({top:box.top-Math.max(16,(available-box.height)/2),behavior:'instant'})
 }
 function show(){
  target?.classList.remove('guided')
  restoreControl?.()
  done=false
  const [selector,task]=steps[index]
  target=document.querySelector(selector)
  if(desk){
   if(index===2&&sunMap)by('mapMode').click()
   const control=target.closest('label')||target.closest('#cases')||target
   restoreControl=place(control,by('walkAction'))
   by('walkProgress').style.width=100*(index+1)/steps.length+'%'
   meter()
  }
  target.classList.add('guided')
  by('step').textContent=(index+1)+' / '+steps.length
  by('task').textContent=task
  by('advance').disabled=true
  by('advance').textContent=index===steps.length-1?'결과 보기':'다음'
  by('locate').hidden=false
  point()
 }
 function finish(end){
  index=-1;target?.classList.remove('guided');bar.hidden=true
  if(desk){
   restoreControl?.();restoreControl=null
   restoreScene();desk.close();schedule()
  }
  by('startWalk').textContent='다시 체험'
  by('tourIntro').hidden=false
  by('tourText').textContent=end?'체험 완료 · 아래에서 현재 설정을 A로 저장하고 다른 조건과 비교해 보세요.':'직접 조건을 바꿔 보세요. 가이드는 언제든 다시 시작할 수 있습니다.'
  const dest=end?by('impact'):by('startWalk')
  if(end)dest.scrollIntoView({block:'start',behavior:'instant'})
  else window.scrollTo({top:returnY,behavior:'instant'});
  (end?by('keepA'):dest).focus({preventScroll:true})
 }
 by('startWalk').onclick=()=>{
  returnY=scrollY
  if(twin){
   if(drill)by('restore').click()
   stop();choose(lookup.get(45))
   if(sunMap)by('mapMode').click()
   view='single';home();sync()
   restoreScene=place(cv.closest('.stage'),desk)
   desk.prepend(cv.closest('.stage'))
   desk.showModal()
  }else{
   if(user)by('role').click()
   by('floors').value='20';by('mode').value='smart';by('hardware').selectedIndex=0
   by('hour').value='14';by('weather').value='sun';by('outage').checked=by('unknown').checked=false
   floors();reset()
  }
  by('tourIntro').hidden=!desk;bar.hidden=false;index=0;show()
 }
 by('locate').onclick=point
 by('quit').onclick=()=>finish(false)
 by('advance').onclick=()=>{if(done){if(++index===steps.length)finish(true);else show()}}
 document.addEventListener('keydown',e=>{if(!desk&&index>=0&&e.key==='Escape')finish(false)})
 const matches=e=>index>=0&&target.contains(e.target)&&e.type===(target.tagName==='BUTTON'?'click':'change')
 for(const event of ['click','change']){
  document.addEventListener(event,e=>{if(matches(e))before=record()},true)
  document.addEventListener(event,e=>{
   if(!matches(e))return
   const [,task,ok,result]=steps[index]
   done=ok()
   const withChart=desk&&index===0&&by('lightReadout').offsetHeight
   const answer=withChart?(document.documentElement.lang==='ko'?'창가에는 햇빛이 더 많이 들어와 조명 출력이 낮아집니다.':document.documentElement.lang==='ja'?'窓側は昼光が多いため、照明の出力が下がります。':'Daylight is stronger near the window, so those lights dim further.'):null
   by('task').textContent=done?(answer||result()):task
   by('advance').disabled=!done
   by('locate').hidden=done
   if(done)by('advance').focus({preventScroll:true})
  })
 }
})()
