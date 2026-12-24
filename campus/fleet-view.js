'use strict'
/* Order and wording of the three-building lighting check. */
;(()=>{
 const {say,n}=window.Floor
 // 0: people get less light than planned. 1: nobody knows whether the zone is empty. 2: a light ignores the plan. 3: nothing to check.
 const urgency=r=>r.people&&r.failed.length&&r.level>60?0:r.people===null?1:r.failed.length?2:3
 const weight=r=>[r.level-60,r.count,Math.abs(60-r.level),0][urgency(r)]
 const order=rows=>[...rows].sort((a,b)=>urgency(a)-urgency(b)||weight(b)-weight(a)||(b.people||0)-(a.people||0)||(a.id<b.id?-1:1))
 const tags=say(['먼저','다음','나중','정상'],['First','Next','Later','Fine'],['先に','次に','後で','正常'])
 function reason(r){
  const k=r.failed.length
  return [
   say(`사람이 있는데 조명 ${k}개가 어둡습니다 · ${r.level}% 대신 60%`,`${k} light too dim for people here · 60%, not ${r.level}%`,`在室中に${k}灯が暗い · ${r.level}%のはずが60%`),
   say(`재실 신호가 없어 조명 ${r.count}개를 모두 켜 둡니다`,`No occupancy signal, so all ${r.count} lights stay on`,`在室信号がなく${r.count}灯をつけたままです`),
   r.level===60?say(`조명 ${k}개가 60%에 멈춤 · 지금은 계획과 같음`,`${k} light stuck at 60%, as planned right now`,`${k}灯が60%で停止 · 今は計画と同じ`):say(`조명 ${k}개가 계속 켜져 있습니다 · ${r.level}% 대신 60%`,`${k} light keeps burning · 60%, not ${r.level}%`,`${k}灯がついたまま · ${r.level}%のはずが60%`),
   r.people?say(`재실 ${r.people}명 · 출력 ${r.level}%`,`${r.people} people · output ${r.level}%`,`在室${r.people}人 · 出力${r.level}%`):say('빈 구역 · 꺼짐','Vacant · off','不在 · 消灯')
  ][urgency(r)]
 }
 // Percentages use the rounded values on the screen.
 const less=(part,whole)=>{const share=whole?Math.round(100*(1-Math.round(part)/Math.round(whole))):0;return (share>0?'−':share<0?'+':'')+Math.abs(share)+'%'}
 const buildings=['all','A','B','C']
 // One day per building and policy, in kW for every hour.
 function day(conditions){
  const sums={}
  for(const policy of ['smart','presence'])for(let hour=0;hour<24;hour++){
   for(const r of campus({...conditions,policy,hour}).rows)for(const key of ['all',r.b]){
    const at=((sums[policy]??={})[key]??=Array.from({length:24},()=>[0,0]))[hour]
    at[0]+=r.before/1000;at[1]+=r.after/1000
   }
  }
  return sums
 }
 const total=(hours,k)=>hours.reduce((sum,pair)=>sum+pair[k],0)
 window.Fleet={urgency,order,tags,reason,less,buildings,day,total,n}
})()
