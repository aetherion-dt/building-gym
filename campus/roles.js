/* Single-task views for a visitor, an employee, an owner and a field technician. */
;(() => {
 const role=new URLSearchParams(location.search).get('role')
 const main=document.querySelector('main')
 if(!window.Lighting||!window.Floor)return
 const hint=say('합성 데이터 · 장치 연결과 외부 전송이 없습니다.','Synthetic data · Not connected to any device or service.','合成データ · 機器接続や外部送信はありません。')
 function screen(name,body){
  main.className='requests brief '+role
  main.translate=false
  main.innerHTML='<div class="titleRow"><div><h1>'+name+'</h1><p>'+hint+'</p></div><a class="button" href="index.html">'+say('운영자 화면','Operator view','管理者画面')+'</a></div>'+body
  document.title=name+' · Aetherion'
 }
 if(role==='guest'){
  screen(say('방문 공간 조명','Visitor area lighting','来訪者エリアの照明'),`<section class="box"><h2>${say('라운지 · 창가','Lounge · window side','ラウンジ · 窓側')}</h2>
  <p class="note">${say('가입 없이 이 공간의 밝기 조정을 요청해 보세요. 다른 이용자와 함께 쓰는 조명입니다.','Ask for a brightness change without signing up. Other people share these lights.','登録なしで明るさの調整を依頼できます。ほかの人と共用の照明です。')}</p>
  <div id="glow"></div>
  <div id="wish" class="segment" role="group" aria-label="${say('희망 밝기','Brightness','希望の明るさ')}"><button data-wish="75" aria-pressed="true">${say('조금 더 밝게','A little brighter','少し明るく')}</button><button data-wish="35" aria-pressed="false">${say('조금 더 어둡게','A little dimmer','少し暗く')}</button></div>
  <p id="ticket" role="status"></p><button class="primary wide" id="ask"></button></section>`)
  let wish=75,sent=false
  const lamp=(x,p,label)=>`<g transform="translate(${x},0)"><rect width="158" height="136" rx="9" fill="#234358"/><path d="M58 15H100L148 104H10Z" fill="#ffe7a1" opacity="${p/100}"/><path d="M56 15H102" stroke="#fff3bb" stroke-width="6"/><path d="M23 86H135M37 86V104M121 86V104" stroke="#162f41" stroke-width="5"/><text x="79" y="125" fill="white" font-size="15" text-anchor="middle">${label} ${p}%</text></g>`
  const paint=text=>{
   const now=say('현재','Now','現在'),next=say('요청','Request','依頼')
   $('glow').innerHTML='<svg viewBox="0 0 320 136" role="img" aria-label="'+now+' 55%, '+next+' '+wish+'%">'+lamp(0,55,now)+lamp(162,wish,next)+'</svg>'
   $('wish').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.wish===wish);b.disabled=sent})
   $('ticket').textContent=text
   $('ask').textContent=sent?say('요청 취소','Cancel request','依頼を取り消す'):say('밝기 조정 요청','Request the change','明るさの調整を依頼')
   $('ask').classList.toggle('primary',!sent)
  }
  $('wish').onclick=e=>{const b=e.target.closest('button');if(b){wish=+b.dataset.wish;paint(say('15분 동안 적용하도록 요청합니다. 개인정보는 입력하지 않습니다.','The change would last 15 minutes. No personal data is asked for.','15分間の調整を依頼します。個人情報は入力しません。'))}}
  $('ask').onclick=()=>{
   sent=!sent
   paint(sent?say(`모의 접수 · ${wish}% · 15분. 실제 조명은 바뀌지 않습니다.`,`Received (simulated) · ${wish}% for 15 minutes. No real light changes.`,`模擬受付 · ${wish}% · 15分。実際の照明は変わりません。`):say('요청을 취소했습니다.','The request was cancelled.','依頼を取り消しました。'))
  }
  $('wish').querySelector('button').click()
  return
 }
 if(role==='owner'){
  const r=sim({hourly:true,outage:true,unknown:true}),peak=Math.max(...r.hours.flat())
  const table=r.hours.map(([b,v],i)=>'<tr><td>'+String(i).padStart(2,'0')+':00</td><td>'+n(v,1)+'</td><td>'+n(b,1)+'</td></tr>').join('')
  const {schedule,smart:policy}=policies
  screen(say('조명 에너지 요약','Lighting energy summary','照明エネルギーの概要'),`<p class="note">${say('20층 · 조명 19,200개 · 모의 하루 · 읽기 전용','20 floors · 19,200 lights · one synthetic day · read only','20階 · 19,200灯 · 合成データの1日 · 閲覧専用')}</p>
  <div class="report"><section class="box"><h2>${say('하루 추정 전력량','Estimated electricity per day','1日の推定電力量')}</h2><p class="figure"><strong>${energy(r.kwh)}</strong><span>${say('시간 예약이면 ','Schedule ','時間指定なら ')}${energy(r.baselineKwh)}</span></p>
  <div class="dayKey"><span><i class="was"></i>${schedule}</span><span><i class="now"></i>${policy}</span></div>
  <div class="dayBars" role="img" aria-label="${say('24시간 평균 전력 비교. 아래 표에 시간별 수치가 있습니다.','Hourly average power over 24 hours. The table below lists each hour.','24時間の平均電力の比較。下の表に時間ごとの数値があります。')}">${r.hours.map(([b,v])=>`<i style="--h0:${100*b/peak}%;--h1:${100*v/peak}%"><s></s><u></u></i>`).join('')}</div>
  <div class="dayTicks" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span></div>
  <p class="note">${say(`시간 평균 전력 · 막대 최고 ${power(peak)}`,`Hourly average power · tallest bar ${power(peak)}`,`1時間平均の電力 · 最大の棒 ${power(peak)}`)}</p>
  <details><summary>${say('시간별 전력표 보기','Show hourly figures','時間ごとの電力表を表示')}</summary><table><thead><tr><th>${say('시각','Time','時刻')}</th><th>${policy} kW</th><th>${schedule} kW</th></tr></thead><tbody>${table}</tbody></table></details></section>
  <section class="box"><h2>${say('미해결 장애 2유형','Two open faults','未解決の障害2種類')}</h2><p class="note">${say('14시 기준 · 각 층 A1','At 14:00 · zone A1 on every floor','14時時点 · 各階A1')}</p>
  <p class="figure"><strong>${n(r.offline)}${say('개','','灯')}</strong><span>${say('통신이 끊겨 직전 출력을 유지합니다.','offline, holding the last output.','通信が切れ、直前の出力を維持しています。')}</span></p>
  <p class="figure"><strong>${n(r.unknown)}${say('개','','灯')}</strong><span>${say('재실을 알 수 없어 소등을 보류합니다.','with unknown occupancy, kept on.','在室不明のため消灯を保留しています。')}</span></p>
  <p class="note">${say('두 범위는 겹칩니다. 장애가 포함된 전력 차이는 절감 실적이 아닙니다.','The two groups overlap. A lower total that includes faults is not a saving.','2つの範囲は重なります。障害を含む電力差は削減実績ではありません。')}</p>
  <a class="button" href="fleet.html">${say('3개 동 점검 순서 보기','See the repair order for three buildings','3棟の点検順を見る')}</a></section></div>`)
  return
 }
 if(role==='field'){
  screen(say('현장 단건 점검','Field check','現場の個別点検'),`<section class="box"><div class="pair"><label>${say('층','Floor','階')}<select id="site">${range(20).map(i=>`<option value="${i+1}">${floorName(i+1)}</option>`).join('')}</select></label><label>${say('구역','Zone','区画')}<select id="area">${range(20).map(i=>`<option value="${i}">${zone(i)}</option>`).join('')}</select></label></div>
  <p class="note">${say('14시 · 재실 및 일광 자동 조절','14:00 · automatic occupancy and daylight control','14時 · 在室と昼光による自動調光')}</p><div id="reading"></div><p id="ticket" role="status"></p>
  <div class="actions"><button class="primary" id="check"></button><button id="back"></button></div></section>
  <div class="ls-note"><a href="fleet.html?view=field">${say('3개 동 장애 조회 →','Look up faults in three buildings →','3棟の障害を調べる →')}</a></div>`)
  function inspect(state){
   const id=+$('area').value,o={floor:+$('site').value,zone:id,outage:true,unknown:true,mode:'smart',hour:14,dimmable:true}
   const r=sim(o),q=r.zones[id]
   const count=r.lights.filter((l,i)=>l.offline&&Math.floor(i/240)*5+Math.floor(i%40/8)===id).length
   $('reading').innerHTML='<p class="figure"><strong>'+n(q.watts)+' W</strong><span>'+why(o,q)+'</span></p><p class="note'+(count?' fault':'')+'">'+say(`통신 끊김 ${count} / 48개 · 출력 ${q.level}%`,`Offline ${count} of 48 lights · output ${q.level}%`,`通信断 ${count} / 48灯 · 出力 ${q.level}%`)+'</p>'
   $('site').disabled=$('area').disabled=state===1
   $('ticket').textContent=[say('층과 구역을 고른 뒤 점검을 시작하세요.','Choose a floor and zone, then start the check.','階と区画を選び、点検を始めてください。'),say('점검 중입니다. 위 상태를 현장과 비교하세요.','Check in progress. Compare the status above with the site.','点検中です。上の状態を現場と比べてください。'),say('확인 기록을 남겼습니다. 장애 상태는 그대로입니다.','The check is recorded. The fault itself is unchanged.','確認を記録しました。障害の状態は変わりません。'),say('점검을 취소했습니다.','The check was cancelled.','点検を取り消しました。')][state]
   $('check').textContent=state===1?say('확인 기록 남기기','Record the check','確認を記録'):say('이 구역 점검 시작','Start this check','この区画の点検を開始')
   $('back').textContent=state===2?say('기록 되돌리기','Undo the record','記録を取り消す'):say('점검 취소','Cancel','点検を取り消す')
   $('back').disabled=state!==1&&state!==2
   $('check').onclick=()=>inspect(state===1?2:1)
  }
  $('site').onchange=$('area').onchange=()=>inspect(0)
  $('back').onclick=()=>inspect(3)
  inspect(0)
  return
 }
 if(role==='staff'){
  document.body.classList.add('staff')
  show(true)
  $('mobile').insertAdjacentHTML('afterend','<div id="keep" translate="no"><button id="favorite">'+say('이 자리와 밝기 기억하기','Remember this seat and brightness','この席と明るさを記憶')+'</button><p id="saved" class="note" role="status">'+say('이 탭에서만 기억합니다.','Kept in this tab only.','このタブだけに保存します。')+'</p></div>')
  let saved
  $('favorite').onclick=()=>{
   if(!saved){
    saved=[$('myfloor').value,z,$('level').value,$('minutes').value]
    $('favorite').textContent=say('기억한 자리와 밝기 불러오기','Load the saved seat and brightness','記憶した席と明るさを読み込む')
    $('saved').textContent=floorName(saved[0])+' '+zone(z)+' · '+saved[2]+'% · '+saved[3]+say('분 저장됨',' min saved','分を保存しました')
   }else{
    $('floor').value=$('myfloor').value=saved[0];$('level').value=saved[2];$('minutes').value=saved[3];pick(saved[1])
    $('saved').textContent=say('저장한 설정을 불러왔습니다. 요청 전에 확인하세요.','Saved setting loaded. Check it before you send.','保存した設定を読み込みました。依頼の前に確認してください。')
   }
  }
  new MutationObserver(()=>{$('favorite').disabled=$('myfloor').disabled||$('level').disabled}).observe($('level'),{attributes:true,attributeFilter:['disabled']})
 }
})()
