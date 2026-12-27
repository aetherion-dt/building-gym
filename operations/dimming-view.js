'use strict'
;(()=>{
 const {t,num,pct,stat,bar,sites,source,mount}=fieldPanel('lightPolicy')
 const unit=t('분',' min','分')
 const title=t('사람이 있을 때 밝기를 지킬 수 있을까요?','Can dimming avoid occupied intervals?','在室中の明るさを保てる？')
 const fixed=t('움직임만','Motion only','人感のみ')
 const combined=t('움직임 + CO₂','Motion + CO₂','人感 + CO₂')
 const adaptive=t('실별 자동 선택','Per-room selection','部屋別に自動選択')
 const schedule=t('근무 내내 점등 가정','Assume lights on all day','勤務中は常時点灯と仮定')
 const actual=t('실제 점등 구간만','Recorded switch-on only','実測の点灯時のみ')
 mount(title,t('올보르 6개 사무실의 기록을 재생합니다. 점등 기준과 대기 시간을 바꿔 빈방에서 조명을 줄일 기회와 재실 중 밝기가 낮아질 위험을 비교하세요.','Replay six Aalborg offices. Change the baseline and wait to weigh dimming opportunities against overlaps with occupied periods.','オールボーの6室を再生します。点灯条件と待機時間を変えて、空室の調光機会と在室中の減光リスクを比較します。'),
 [[t('점등 기준','Baseline','点灯条件'),[['scheduled',schedule],['observed',actual]]],
  [t('공간','Area','部屋'),sites.slice(0,-1)],
  [t('고정 대기 시간','Fixed wait','固定待機時間'),[5,10,15,20,30].map(m=>[String(m),m+unit]),'15'],
  [t('조광 후 전력 가정','Assumed power after dimming','調光後の電力仮定'),['30','50','70'].map(n=>[n,n+'%']),'50']],
 (base,site,wait,power)=>{
  const g=lightingTrials[base],rows=site==='Aalborg'?[...'ABCDEF']:[site]
  const [old,guard]=g[site][wait]
  const allowed=rows.filter(k=>g[k].delay)
  const sum=key=>allowed.reduce((n,k)=>n+g[k][g[k].delay][1][key],0)
  const active={vacant:sum('vacant'),misses:sum('misses')}
  const scale=n=>guard.on?pct(n*(1-power/100)/guard.on):'—'
  const labels=[fixed,combined,adaptive],series=[old,guard,active]
  function graph(key){
   const max=Math.max(1,...series.map(d=>d[key]))
   return series.map((d,i)=>bar(labels[i],d[key],max,num(5*d[key])+unit,key==='misses'&&d[key]?'mistake':i===2?'':'mutedBar')).join('')
  }
  const method=allowed.length?
   t('과거 기록으로 고른 대기 시간','Waits selected from previous records','過去の記録から選択した待機時間')+' · '+allowed.map(k=>k+' '+g[k].delay+unit).join(', '):
   t('적합한 대기 시간이 없어 기존 밝기를 유지합니다.','No qualifying wait. Keep the previous output.','該当する待機時間がないため明るさを維持します。')
  return {body:`<h3>${adaptive} · ${base==='scheduled'?schedule:actual}</h3>
  <div class="stats">${stat(t('모의 전력량 감소율','Modeled energy reduction','試算削減率'),scale(active.vacant))}
  ${stat(t('재실 중 조광','Dimmed while occupied','在室中の減光'),num(active.misses*5)+unit)}
  ${stat(t('선택된 방','Eligible rooms','対象の部屋'),allowed.length+' / '+rows.length)}</div>
  <p class="decisionNote">${method}</p>
  <p>${t('아래 첫 두 방식만 고정 대기를 적용합니다. 자동 선택은 과거 자료로 방마다 정한 대기를 사용합니다.','The fixed wait only applies to the first two rows. Selection uses prior records for each office.','固定待機時間は最初の2行のみ。自動選択は各部屋の過去記録を使います。')}</p>
  <h3>${t('빈방에서 조광 가능한 시간','Dimming while vacant','空室で調光できる時間')}</h3>${graph('vacant')}
  <h3>${t('사람이 있는데도 조광한 시간','Overlap with occupied time','在室中に減光した時間')}</h3>${graph('misses')}
  <p>${t('평가한 5분 표본','Scored five-minute bins','評価した5分標本')} ${num(guard.scored)} / ${num(guard.scored+guard.unscored)} · ${t('점등 기준에 포함','Baseline on','点灯時')} ${num(guard.on)}</p>
  <p>${t('방마다 같은 소비전력을 가정한 계산입니다. 실제 전기요금이나 건물의 절감 실적이 아닙니다.','Assumes equal power per room. Actual electricity use and bills are unknown.','各室の電力を同じと仮定した試算です。実際の料金や削減実績ではありません。')}</p>`,
  note:source(false)+`<p>${t('움직임이 감지되거나 15분간 CO₂가 25 ppm 이상 오르면 조광 대기를 취소합니다. 8~9월에 재실 중 조광이 없었던 후보 중 빈방 조광 시간이 가장 긴 대기를 선택합니다. 기록이 부족하면 보류합니다.','Motion or a CO₂ rise of at least 25 ppm over 15 minutes resets the combined timer. For each room, maximize vacant minutes among waits with no occupied overlaps in August–September. Hold with insufficient history.','人感信号または15分間で25 ppm以上のCO₂上昇で待機を取り消します。8～9月に在室中の減光がなく空室調光時間が最長の設定を選びます。記録不足時は保留します。')}</p>`}
 })
 const button=document.getElementById('toLightPolicy')
 button.textContent=t('재실 연동 조광 비교 →','Compare occupancy dimming →','在室連動調光を比較 →')
 button.onclick=()=>{location.hash='lightPolicy';document.getElementById('lightPolicy').focus()}
})()
