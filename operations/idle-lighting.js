'use strict'
let waitMinutes=10,selectedWindow=0,latestWindows=[]
let trialOn=false,reviewPair
function displayTrial(){
 if($('trialNav').hidden||!reviewPair)return
 const [a,b]=reviewPair.map(r=>r.history.get(room.id)[t])
 const explain=a.lost?tr('No count · keep on','미확인 · 점등 유지','人数不明・点灯維持'):a.watts===b.watts?tr('No change','변화 없음','変化なし'):tr('Light power','조명 전력','照明電力')
 setText('trialEffect','R'+room.id+' · '+explain+'　'+Math.round(a.watts)+' → '+Math.round(b.watts)+' W')
}

function endTrial(){
 $('trialNav').hidden=true;reviewPair=null
 if(!trialOn)return
 trialOn=false
 run=day(policy);graph()
}
const wh=n=>(Math.round(n*10+1e-7)/10).toFixed(1)+' Wh'
function setupReview(){
 const label=tr('Idle lighting','빈방 점등 점검','無人時の照明')
 setText('openReview',label+' →')
 $('openReview').onclick=()=>openReview(false)
 $('returnReview').onclick=()=>openReview(true)
}
function openReview(back){
 stop()
 if(!back)selectedWindow=0
 endTrial()
 mode(1)
 if($('idlePanel').hidden){$('profit').scrollIntoView();return}
 const target=$('idlePanel')
 target.scrollIntoView({block:'start'})
 target.focus({preventScroll:true})
}
function showReview(){
 const root=$('idlePanel')
 const report=consumption()
 const result=trialLighting(run,policy,waitMinutes,report.heating,report.cooling)
 const {events,lights,hvac,net,offline,unknownMinutes,wattHours}=result
 latestWindows=events
 selectedWindow=Math.max(0,Math.min(selectedWindow,events.length-1))
 const caption=tr('Review unoccupied lighting','사람이 없는데 불이 켜진 곳','無人時に点灯していた部屋')
 const delay=tr('Switch off after','소등 대기','消灯まで')
 const desc=tr('Choose a delay, then trace a room in 3D. The test leaves your controls unchanged.','소등 대기 시간을 바꿔 보고, 목록에서 방을 골라 3D로 확인하세요. 운영 설정은 바뀌지 않습니다.','消灯までの時間を変え、一覧で部屋を選んで3Dで確認できます。運用設定は変わりません。')
 const min=tr(' min','분','分')
 const label=tr('Simulated day · 24 rooms','하루 모의 운영 · 24개 공간','1日の試算 · 24室')
 const waiting=tr('Energy used while waiting','대기 중 조명 사용량','待機中の照明電力量')
 const possible=tr('Lighting after delay','대기 후 줄일 조명 전력량','待機後の照明削減量')
 const hvacLabel=tr('HVAC change','냉난방 증감','空調の増減')
 const netLabel=net<0?tr('Net increase','순증가 추정','純増加の試算'):tr('Net reduction','순절감 추정','純削減の試算')
 const filterLabel=tr('Intervals ranked by energy','점등량이 큰 구간부터','点灯量が多い順')
 const unknown=tr('Unknown occupancy excluded','인원 미확인 구간 제외','人数不明を除外')
 const notes=tr('For each uninterrupted lit interval with a confirmed zero count, simulate switching off only after the delay. Restore normal behavior when occupancy returns or the signal drops. Recalculate heating and cooling through 19:00. Excludes other equipment and post-closing effects.','재실 0명과 점등이 연속으로 확인된 구간에서 대기 시간 이후만 소등한다고 가정합니다. 입실하거나 신호가 끊기면 원래 제어를 따릅니다. 조명 발열 변화를 반영해 19시까지 냉난방을 다시 계산합니다. 다른 설비와 이후 시간은 제외합니다.','無人と点灯を連続確認した区間で待機時間後のみ消灯を仮定します。入室や通信断で元の制御に戻します。照明の発熱を反映して19時までの空調を再計算します。他の設備と閉館後の影響は含みません。')
 const stat=(label,value)=>'<div><small>'+label+'</small><b>'+value+'</b></div>'
 const signed=n=>(n>=.05?'+':n<=-.05?'−':'')+wh(Math.abs(n))
 root.innerHTML='<div class="yearHead"><h2>'+caption+'</h2><div class="delay"><small>'+delay+'</small><div id="delayButtons" class="tabs"></div></div></div>'+
  '<p>'+desc+'</p><div class="idleGrid"><div class="impact"><small>'+label+'</small><div class="net"><b>'+netLabel+'</b><strong>'+wh(Math.abs(net))+'</strong></div>'+
  '<div class="splitUse" aria-hidden="true"><i style="width:'+(wattHours?100*(wattHours-lights)/wattHours:0)+'%"></i><i style="width:'+(wattHours?100*lights/wattHours:0)+'%"></i></div>'+
  stat(waiting,wh(wattHours-lights))+stat(possible,wh(lights))+stat(hvacLabel,signed(hvac))+
  '<div class="excluded"><small>'+unknown+'</small><b>'+unknownMinutes+min+' · '+wh(offline)+'</b></div></div>'+
  '<div class="traceList"><div class="yearHead"><b>'+filterLabel+'</b><small>'+events.length+tr(' intervals','건','件')+' · '+wh(wattHours)+'</small></div>'+
  '<div id="idleRows"></div><div class="yearHead browseIdle"><button id="prevIdle">←</button><span id="idlePage"></span><button id="nextIdle">→</button></div></div></div>'+
  '<details><summary>'+tr('Calculation and limits','점검 기준과 계산 방법','集計条件と計算方法')+'</summary><p>'+notes+'</p></details>'
 const choices=[5,10,15,20]
 tabs('delayButtons',choices.map(n=>n+min),i=>{
  waitMinutes=choices[i];selectedWindow=0
  showReview()
  $('delayButtons').children[i].focus({preventScroll:true})
 })
 active('delayButtons',choices.indexOf(waitMinutes))
 for(const [id,msg] of [['prevIdle',tr('Previous intervals','이전 구간','前の区間')],['nextIdle',tr('Next intervals','다음 구간','次の区間')]])labelButton(id,msg)
 function labelButton(id,msg){$(id).setAttribute('aria-label',msg);$(id).title=msg}
 function paginate(first){
  const page=events.slice(first,first+3)
  $('idlePage').textContent=events.length?(first+1)+'–'+(first+page.length)+' / '+events.length:'0 / 0'
  $('prevIdle').disabled=!first
  $('nextIdle').disabled=first+3>=events.length
  $('idleRows').innerHTML=page.map((e,j)=>{
   const duration=e.end-e.start
   const why=!policy.smart?tr('Fixed output','고정 점등','固定点灯'):e.held===duration?tr('Booking held','예약 유지','予約中'):tr('Empty','빈방','無人')
   const mode=tr('Open in 3D','3D로 확인','3Dで確認')
   return '<button aria-label="'+mode+' · R'+e.room+' · '+clock(e.start)+'–'+clock(e.end)+' · '+wh(e.wh)+'"><div><b>R'+e.room+'</b><small>'+clock(e.start)+'–'+clock(e.end)+' · '+why+'</small><strong>'+wh(e.wh)+' ↗</strong></div>'+
    '<span class="interval" aria-hidden="true"><i style="left:'+100*e.start/660+'%;width:'+100*duration/660+'%"></i></span></button>'
  }).join('')||'<p class="none">'+tr('No interval reached this delay. Try a shorter wait.','이 대기 시간에 해당하는 구간이 없습니다. 시간을 줄여 보세요.','該当する区間がありません。待機時間を短くしてください。')+'</p>'
  Array.from($('idleRows').querySelectorAll('button')).forEach((button,j)=>{
   button.onclick=()=>inspectWindow(first+j)
  })
  $('prevIdle').onclick=()=>paginate(Math.max(0,first-3))
  $('nextIdle').onclick=()=>paginate(first+3)
 }
 paginate(Math.floor(selectedWindow/3)*3)
}
function inspectWindow(i){
 const e=latestWindows[i]
 selectedWindow=i
 const minute=e.start+Math.min(waitMinutes,e.end-e.start-1)
 layer=1;t=minute;choose(e.room);mode(0);map.focus();setText('zoom','−')
 reviewPair=[run,day(policy,waitMinutes)]
 $('trialNav').hidden=false
 tabs('compareDelay',[tr('As set','현재 설정','現設定'),tr('Off after '+waitMinutes+' min',waitMinutes+'분 후 끄기',waitMinutes+'分後消灯')],index=>{
  stop()
  trialOn=index===1
  run=reviewPair[index]
  graph();render()
  active('compareDelay',index)
 })
 active('compareDelay',0)
 setText('returnReview','← '+tr('Review','점검 목록','点検一覧'))
 render()
 $('trialNav').scrollIntoView({block:'start'})
 $('returnReview').focus({preventScroll:true})
}
