'use strict'
;(()=>{
 const {t,num,stat,bar,source,mount}=fieldPanel()
 const hours=n=>(n/12).toFixed(1)+' h'
 const place=t('올보르대 6개 실','Six offices in Aalborg','オールボー大学の6室')
 const name=t('조명 점검 후보','Review time','点検候補')
 mount(t('빈방의 조명이 계속 켜져 있었나요?','Did the lights stay on in empty rooms?','空室でも照明はついていた？'),
 place+' · '+t('위 손익 계산과 분리한 실측 비교입니다. 인원 기록이 0이고 조명이 연속으로 켜진 구간을 찾습니다.','Independent of the cost model above. Compare measured intervals with the switch on and zero people recorded.','上の収支計算とは別に、人数がゼロで照明が連続して点灯した実測区間を比較します。'),
 [[t('빈방 확인 시간','Vacancy delay','空室確認時間'),[5,10,15,20,30].map(m=>[String(m),m+t('분',' min','分')]),'15'],
  [t('점검 기준','Check','確認条件'),[['quiet',t('움직임 신호 꺼짐','Motion status off only','人感信号がオフのときのみ')],['all',t('모든 빈방 기록','All zero counts','人数ゼロの記録すべて')]]]],
 (delay,mode)=>{
  const rows=Object.entries(observedLights[delay])
  const sum=key=>rows.reduce((s,[,r])=>s+r[key],0)
  const eligible=r=>r.after-(mode==='quiet'?r.active:0)
  const total=rows.reduce((s,[,r])=>s+eligible(r),0)
  const max=Math.max(1,...rows.map(([,r])=>eligible(r)))
  return {body:`<div class="stats">${stat(name,hours(total))}${stat(t('대기 후 점등','On after delay','待機後の点灯'),hours(sum('after')))}${stat(t('그중 움직임 신호 켜짐','Of which active','うち人感信号オン'),hours(sum('active')))}</div>
  <h3>${t('공간별 점검 후보','Minutes to review by room','部屋別の点検候補')}</h3>
  ${rows.map(([k,r])=>bar(k+t('실',' · Office','室'),eligible(r),max,eligible(r)*5+t('분',' min','分'))).join('')}
  <p>${t('점검 후보','Review bins','点検候補')} ${num(total)} × 5${t('분',' min','分')} · ${t('전체 점등','All on','全点灯時間')} ${hours(sum('on'))} · ${t('인원 0명일 때 점등','On at zero count','人数ゼロで点灯')} ${hours(sum('quiet'))}</p>
  <p>${t('시간은 방마다 합산합니다. 움직임 신호가 늦게 꺼지거나 인원 기록이 틀릴 수 있습니다. 이 수치만으로 전력 낭비나 절감액을 판단할 수 없습니다.','Hours sum across rooms. Motion status can linger and counts can be wrong. These switch records cannot establish waste or savings.','時間は部屋ごとに合算。人感信号の遅れや人数の誤差があり、電力の無駄や節約額は判定できません。')}</p>`,
  note:source(false)+`<p>${t('재실 검증과 같은 표본을 사용합니다. 날짜가 바뀌거나 기록이 끊기면 대기를 다시 시작합니다.','Same intervals as the occupancy analysis. Midnight or a gap resets the delay.','在室検証と同じ標本を使用。日付が変わるか欠測があると待機時間をリセットします。')} ${num(sum('samples')-sum('missing'))} / ${num(sum('samples'))}</p>`}
 })
 const button=document.getElementById('toFieldStudy')
 button.textContent=t('실측 점등 기록 보기 →','Inspect recorded lighting →','点灯記録を見る →')
 button.onclick=()=>{location.hash='fieldStudy';document.getElementById('fieldStudy').focus()}
})()
