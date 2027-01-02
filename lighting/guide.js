;(()=>{
 const by=id=>document.getElementById(id)
 const twin=!!by('harvest')
 const say=(ko,en,ja)=>({en,ja})[document.documentElement.lang.slice(0,2)]||ko
 const extra=document.querySelector('.ls-note')
 if(extra){
  const locale=[new URLSearchParams(location.search).get('lang'),document.documentElement.lang].find(v=>['ko','en','ja'].includes(v))||'ko'
  const studies=[
   ['../operations/',{ko:'실측 · 0명일 때 조명 사용량 →',en:'Measured lighting use at zero occupancy count →',ja:'実測 · 0人の記録時の照明電力量 →'}[locale],'&role=owner&sample=17:10#meteredStudy'],
   ['workplane/',say('책상 높이와 조도 실측 →','Desk height and measured light →','机の高さと照度の実測 →')],
   ['../operations/office/',say('사무실 6곳의 점등 기록 →','Lighting in six offices →','6室の点灯記録 →')]
  ]
  for(const [page,title,suffix=""]of studies.reverse()){
   const link=document.createElement('a')
   link.translate=false
   const requested=new URLSearchParams(location.search).get('lang')
   const lang=[requested,document.documentElement.lang,navigator.language].map(x=>x?.slice(0,2)).find(x=>['ko','ja','en'].includes(x))
   link.href=page+'index.html?lang='+(lang||'en')+suffix
   link.textContent=title
   if(window.top!==window)link.target='_top'
   extra.prepend(link,document.createTextNode(' '))
  }
 }
 const num=n=>n.toLocaleString('en',{maximumFractionDigits:Math.abs(n)<10?2:Math.abs(n)<100?1:0})
 // Differences follow from the figures on the screen.
 const shown=n=>+num(n).replaceAll(',','')
 const count=n=>say('조명 '+num(n)+'개',num(n)+' lights',num(n)+'灯')
 const scope=()=>twin?say('공간 ','Room ','部屋 ')+current.id:count(inputs().floors*960)
 const energy=()=>lastImpact[0].reduce((a,p)=>a+p[1],0)
 const info=()=>twin?[by('season'),by('facing'),by('sky'),by('presence')].map(s=>s.selectedOptions[0].text).join(' · ')+' · '+(by('harvest').checked?say('자연광 연동 켬','daylight control on','昼光連動オン'):say('자연광 연동 끔','daylight control off','昼光連動オフ')):
  [policyName(),...['weather','hardware'].map(id=>by(id).selectedOptions[0].text)].join(' · ')
 const record=()=>({scope:scope(),energy:energy(),info:info(),kw:lastImpact[2],hour:lastImpact[1]})
 let saved=null
 function compareNow(){
  const blocked=lastImpact[4]
  by('keepA').disabled=!!blocked
  by('clearA').hidden=!saved
  const out=by('ab')
  if(!saved){out.textContent=say('현재 설정을 저장한 뒤 조건을 바꿔 보세요. 비교값은 이 화면에서만 유지됩니다.','Save the current setting, then change a condition. The comparison stays on this page only.','現在の設定を保存してから条件を変えてみましょう。比較値はこの画面だけに残ります。');return}
  const b=record(),perDay=say(' kWh/일',' kWh/day',' kWh/日')
  out.textContent='A  '+saved.scope+' · '+saved.info+' · '+num(saved.energy)+perDay+'\n'
  if(blocked||saved.scope!==b.scope){out.textContent+=say('공간이나 규모를 이전과 같게 맞추고 장애와 훈련을 해제하세요.','Return to the same room or size and turn off any failure or drill to compare.','同じ部屋または規模に戻し、障害と訓練を解除すると比較できます。');return}
  const diff=shown(b.energy)-shown(saved.energy)
  const amount=num(Math.abs(diff))+' kWh'
  out.textContent+='B  '+b.info+' · '+num(b.energy)+perDay+'\n'+
    (diff===0?say('하루 사용량이 같습니다','Same daily use','1日の使用量は同じ'):say(`하루 ${amount} ${diff<0?'감소':'증가'}`,`${amount} ${diff<0?'less':'more'} per day`,`1日${amount}${diff<0?'減少':'増加'}`))+' · '+
    (saved.hour===b.hour?say(`${b.hour}시 전력 `,`Power at ${b.hour}:00 `,`${b.hour}時の電力 `)+num(saved.kw)+' → '+num(b.kw)+' kW':say('시각이 달라 현재 전력은 비교하지 않았습니다','different hours, so power is not compared','時刻が異なるため電力は比較しません'))
 }
 by('keepA').onclick=()=>{saved=record();compareNow()}
 by('clearA').onclick=()=>{saved=null;compareNow()}
 new MutationObserver(compareNow).observe(by('metrics'),{childList:true})
 compareNow()
 const steps=twin?[
  ['[data-case=morning]',say('‘동쪽 창의 아침’을 누르세요. 창가와 안쪽의 조명 출력을 비교합니다.','Press “East-facing morning”. Compare the output near the window and inside.','「東向きの朝」を押してください。窓側と奥側の照明出力を比べます。'),()=>true,()=>by('lux').dataset.text],
  ['#mapMode',say('‘자연광 분포’를 눌러 햇빛이 닿는 곳을 찾으세요.','Press “Daylight map” to see where sunlight reaches.','「昼光の分布」を押し、日光が届く場所を確認しましょう。'),()=>sunMap,()=>say('금색은 자연광이 강한 곳입니다. 창가 조명은 더 낮은 출력으로 작동합니다.','Gold marks strong daylight. Lights near the window run at a lower output.','金色は昼光が強い場所です。窓側の照明は低い出力で動作します。')],
  ['#harvest',say('‘자연광 연동’을 꺼 보세요. 같은 방의 전력이 어떻게 달라질까요?','Turn off “Daylight control”. How does the power of the same room change?','「昼光連動」をオフにしてください。同じ部屋の電力はどう変わるでしょうか。'),()=>!by('harvest').checked,()=>powerChange()],
  ['#harvest',say('‘자연광 연동’을 다시 켜 보세요.','Turn “Daylight control” back on.','「昼光連動」をもう一度オンにしてください。'),()=>by('harvest').checked,()=>powerChange()],
  ['#presence',say('‘이 공간의 재실 상태’를 ‘공실’로 바꿔 보세요.','Change “Selected room occupancy” to “Vacant”.','「選択空間の在室状況」を「空室」に変えてください。'),()=>by('presence').value==='off',()=>say(`빈 방은 최소 출력 ${by('minimum').value}%로 유지합니다. `,`A vacant room stays at the ${by('minimum').value}% minimum. `,`空室は最低出力${by('minimum').value}%を保ちます。`)+powerChange()]
 ]:[
  ['#mode',say('정책을 ‘시간 예약’으로 바꿔 기준을 확인하세요.','Choose “Schedule” to see the baseline.','「時間指定」を選び、基準を確認してください。'),()=>inputs().mode==='schedule',()=>say(`예약 시간에 켜는 방식은 하루 ${num(energy())} kWh를 사용합니다.`,`Running on a schedule uses ${num(energy())} kWh a day.`,`時間指定の点灯では1日${num(energy())} kWhを使います。`)],
  ['#mode',say('‘재실 + 일광’을 선택해 사용량을 비교하세요.','Choose “Occupancy + daylight” and compare the daily use.','「在室＋昼光」を選び、使用量を比べてください。'),()=>inputs().mode==='smart',()=>changeDay()],
  ['#weather',say('날씨를 ‘흐림’으로 바꾸세요. 햇빛이 줄면 어떻게 될까요?','Change the weather to “Cloudy”. What happens with less sunlight?','天候を「曇り」に変えてください。日光が減るとどうなるでしょうか。'),()=>inputs().weather==='cloud',()=>changeDay()],
  ['#outage',say('‘통신 장애’를 켜서 제어할 수 없는 조명을 확인하세요.','Turn on “Communication failure” to see which lights stop responding.','「通信障害」を入れ、制御できない照明を確認してください。'),()=>inputs().outage,()=>say(`${count(inputs().floors*8)}의 통신이 끊겨 절감 추정을 보류했습니다.`,`${count(inputs().floors*8)} are offline, so the savings estimate is on hold.`,`${count(inputs().floors*8)}の通信が切れたため、削減の推定を保留しました。`)],
  ['#outage',say('‘통신 장애’를 해제해 정상 운영으로 돌아가세요.','Turn off “Communication failure” to return to normal.','「通信障害」を解除して通常運転に戻してください。'),()=>!inputs().outage,()=>say('절감 효과와 점검 시점이 다시 표시됩니다.','The savings and inspection timing are shown again.','削減効果と点検時期が再び表示されます。')]
 ]
 let index=-1,target,before,done=false
 const watt=kw=>Math.round(kw*1000).toLocaleString('en')
 function powerChange(){return say('이 공간의 전력 ','Room power ','選択空間の電力 ')+watt(before.kw)+' → '+watt(lastImpact[2])+' W'}
 function changeDay(){
  const gap=shown(energy())-shown(before.energy),amount=num(Math.abs(gap))+' kWh'
  return say('하루 ','Per day ','1日 ')+num(before.energy)+' → '+num(energy())+' kWh · '+(gap?gap>0?say(amount+' 증가',amount+' more',amount+' 増加'):say(amount+' 감소',amount+' less',amount+' 減少'):say('변화 없음','no change','変化なし'))
 }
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
  by('walkW').textContent=watt(lastImpact[2])+' W'
  by('walkRoom').textContent=by('hh').textContent
 }
 if(desk){
  new MutationObserver(meter).observe(by('metrics'),{childList:true})
  const words=[['모의 시각','Local time (sim.)','模擬時刻'],['공간 전력','Room power','室内電力'],['창가','Window','窓側'],['안쪽','Interior','奥側'],['자연광','Daylight','昼光'],['조명 출력','Output','照明出力']].map(w=>say(...w))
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
  const box=target.getBoundingClientRect(),strip=by('totals')
  const pinned=getComputedStyle(strip).position==='sticky'
  const above=16+(pinned?strip.offsetHeight+(parseFloat(getComputedStyle(strip).top)||0):0)
  const available=bar.getBoundingClientRect().top-16
  if(box.top<above||box.bottom>available)
   window.scrollBy({top:box.top-Math.max(above,(above+available-box.height)/2),behavior:'instant'})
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
  by('advance').textContent=index===steps.length-1?say('결과 보기','See the result','結果を見る'):say('다음','Next','次へ')
  by('locate').hidden=false
  point()
 }
 function finish(end){
  index=-1;target?.classList.remove('guided');bar.hidden=true
  if(desk){
   restoreControl?.();restoreControl=null
   restoreScene();desk.close();schedule()
   // The last step empties the room. Fill it again, so the result shows the saving of the steps before it.
   if(by('presence').value==='off'){by('presence').value='on';by('presence').dispatchEvent(new Event('change',{bubbles:true}))}
  }
  by('startWalk').textContent=say('다시 해보기','Repeat the tour','もう一度体験')
  by('startWalk').disabled=false
  by('tourText').textContent=end?twin?say('체험을 마쳤습니다. 선택한 공간을 다시 재실 상태로 바꿨습니다. 설정을 A로 저장해 비교해 보세요.','Tour complete · The room is occupied again. Save a setting as A and compare.','体験完了 · 選択空間を在室に戻しました。設定をAとして保存し、比べてみましょう。'):say('체험 완료 · 설정을 A로 저장해 비교해 보세요.','Tour complete · Save a setting as A and compare.','体験完了 · 設定をAとして保存し、比べてみましょう。'):say('이제 조건을 직접 바꿔 보세요.','Now change the conditions yourself.','次は自分で条件を変えてみましょう。')
  const dest=end?by('impact'):by('startWalk')
  if(end){
   dest.scrollIntoView({block:'start',behavior:'instant'})
   // On phones the totals stay at the top of the screen: stop with the heading just below them.
   const strip=by('totals')
   if(getComputedStyle(strip).position==='sticky')
    window.scrollBy({top:dest.getBoundingClientRect().top-strip.offsetHeight-(parseFloat(getComputedStyle(strip).top)||0)-10,behavior:'instant'})
  }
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
   by('startWalk').disabled=true
   by('floors').value='20';by('mode').value='smart';by('hardware').selectedIndex=0
   by('hour').value='14';by('weather').value='sun';by('outage').checked=by('unknown').checked=false
   floors();reset()
  }
  bar.hidden=false;index=0;show()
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
   const answer=withChart?say('창가에는 햇빛이 더 많이 들어와 조명 출력이 낮아집니다.','Daylight is stronger near the window, so those lights dim further.','窓側は昼光が多いため、照明の出力が下がります。'):null
   by('task').textContent=done?(answer||result()):task
   by('advance').disabled=!done
   by('locate').hidden=done
   if(done)by('advance').focus({preventScroll:true})
  })
 }
})()
