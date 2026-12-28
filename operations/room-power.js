'use strict'
// Both histories use the same people, weather, ventilation and thermostat.
// Compute electric input for this minute, not thermal load or daily energy.
;(()=>{
 const toggle=$('balanceOpen'),panel=$('roomPower')
 const light=tr('Lights','조명','照明'),heat=tr('Heating','난방','暖房'),cool=tr('Cooling','냉방','冷房')
 const keys=['lights','heat','cool']
 const track=(name,key)=>`<div class="powerTrack"><span>${name}</span><div aria-hidden="true">${keys.map(k=>`<i class="p-${k}"></i>`).join('')}</div><b id="${key}"></b></div>`
 panel.innerHTML=track(tr('Full light','종일 점등','終日点灯'),'fullLoad')+track(tr('Current','현재 설정','現在の設定'),'nowLoad')+
  `<div class="powerDiff">${[light,heat,cool,tr('Net','합계','合計')].map((name,i)=>`<span><i class="p-${keys[i]||'net'}"></i>${name}<b id="dPower${i}"></b></span>`).join('')}</div>
   <div class="powerNote"><span id="powerWhy"></span><button type="button" id="testDim"></button></div>`
 const rails=Array.from(panel.querySelectorAll('.powerTrack'))
 const watts=n=>fmt(n)+' W'
 const signed=n=>(n<0?'−':n>0?'+':'')+watts(Math.abs(n))
 let initial
 function show(s){
  const {heating,cooling}=consumption()
  const full=electric(s.allWatts,s.allHVAC,heating,cooling)
  const now=electric(s.watts,s.hvac,heating,cooling)
  const diff=Math.round(now.total-full.total)
  const visible=!panel.hidden
  setText('balanceOpen',(visible?tr('Close','접기','閉じる'):tr('Power Δ','전력 비교','電力比較')+' '+signed(diff))+(visible?' −':' ›'))
  toggle.setAttribute('aria-expanded',visible)
  if(!visible)return
  setText('fullLoad',watts(full.total))
  setText('nowLoad',watts(now.total))
  const scale=Math.max(1,full.total,now.total)
  ;[full,now].forEach((a,i)=>{
   const parts=rails[i].querySelectorAll('i')
   keys.forEach((k,j)=>parts[j].style.width=a[k]/scale*100+'%')
   rails[i].title=keys.map((k,j)=>[light,heat,cool][j]+' '+watts(a[k])).join(' · ')
  })
  ;[...keys,'total'].forEach((k,i)=>setText('dPower'+i,signed(Math.round(now[k]-full[k]))))
  $('dPower3').style.color=diff>0?'var(--warm)':'var(--brand)'
  const msg=s.lost?tr('Signal lost. Full light held.','신호 미수신으로 최대 밝기를 유지합니다.','信号途絶のため全点灯を維持。'):
    !policy.smart?tr('Automatic dimming is off.','자동 조광을 껐습니다.','自動調光はオフです。'):
    now.heat-full.heat>=.5?tr('Less lamp heat raises heating demand.','조명 발열이 줄어 난방 전력이 늘었습니다.','照明の発熱が減り、暖房電力が増加。'):
    now.cool-full.cool<=-.5?tr('Less lamp heat also reduces cooling.','조명 발열이 줄어 냉방 전력도 줄었습니다.','照明の発熱が減り、冷房電力も減少。'):
    tr('Change vs. full lighting all day.','하루 종일 최대 밝기일 때와 비교합니다.','終日全点灯との差を表示。')
  setText('powerWhy',clock(t)+' · '+msg)
  setText('testDim',tr('Auto · all rooms','전체 자동 조광','全室自動調光')+' '+(policy.smart?tr('On','켜짐','オン'):tr('Off','꺼짐','オフ')))
  $('testDim').setAttribute('aria-pressed',policy.smart)
 }
 function expand(on){
  panel.hidden=!on
  $('desk').classList.toggle('compareRoom',on)
  if(on){
   initial={id:room.id,layer,inside:$('zoom').getAttribute('aria-pressed')==='true',stack}
   layer=1;stack=false
   if(!initial.inside){map.focus();setText('zoom','−')}
  }else if(initial?.id===room.id&&layer===1&&$('zoom').getAttribute('aria-pressed')==='true'){
   layer=initial.layer;stack=initial.stack
   if(!initial.inside){map.reset();setText('zoom','＋')}
  }
  if(location.protocol!=='file:'&&(!url.hash||url.hash==='#balance')){
   url.hash=on?'balance':''
   history.replaceState(null,'',url)
  }
  render()
 }
 toggle.onclick=()=>expand(panel.hidden)
 $('testDim').onclick=()=>$('smart').click()
 window.showRoomPower=show
 if(location.hash==='#balance'&&!$('desk').hidden)expand(true)
 else show(run.history.get(room.id)[t])
})()
