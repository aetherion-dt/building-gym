'use strict'
function startReview(){
 const host=$('portfolio')
 if(host.dataset.loaded)return
 host.dataset.loaded='yes'
 const light=tr('Lighting faults · simulation','조명 장애 · 모의','照明障害・模擬')
 const night=tr('Night use · metered','야간 전력 · 실측','夜間電力・実測')
 const loading=tr('Loading records…','기록 불러오는 중…','記録を読み込み中…')
 const list=tr('Review queue','점검 순서','確認順')
 const order=tr('Sort by','정렬 기준','並べ替え')
 const extra=tr('Excess kWh','초과 전력량','超過電力量')
 const kinds={
  night:tr('Night rise','밤에 주로 증가','夜間中心'),both:tr('Day & night','낮과 밤 모두 증가','昼夜とも上昇'),
  gap:tr('Insufficient data','자료 부족','データ不足'),watch:tr('No repeat','반복 없음','反復なし'),
  low:tr('Output low','재실 중 출력 미달','在室時出力不足'),
  lost:tr('Count lost','재실 신호 누락','在室信号なし'),high:tr('Excess output','초과 출력','出力超過')
 }
 const actions={
  night:tr('Check overnight schedules, cleaning shifts and loads left running.','야간 근무·청소 일정과 퇴근 후에도 가동된 설비를 확인하세요.','夜勤・清掃予定と終業後の設備運転を確認してください。'),
  both:tr('Daytime use also rose on at least half the flagged dates. Check shifts, cooling and meter coverage.','초과일의 절반 이상은 주간에도 사용량이 늘었습니다. 연장 운영, 냉방 부하와 계량 범위 변경부터 확인하세요.','超過日の半数以上で日中も増加しました。延長運転・冷房負荷・計測範囲の変更を確認してください。'),
  gap:tr('Check reporting gaps and historical coverage first.','아직 판단하기 어렵습니다. 계량값이 빠졌는지, 비교할 과거 기록이 있는지 확인하세요.','判定保留。欠測と過去の比較記録を確認してください。'),
  watch:tr('Fewer than two flagged nights. Check the next week for recurrence.','기준을 넘긴 밤이 2회 미만입니다. 다음 주에 반복되는지 살펴보세요.','基準超過が2夜未満です。翌週も確認してください。'),
  low:tr('Confirm brightness on site. Check the fixture link and verify output after reconnecting.','현장 밝기와 등기구 통신을 확인한 뒤, 연결을 복구하고 출력을 다시 점검하세요.','現地の明るさと器具の通信を確認し、再接続後に出力を再確認してください。'),
  lost:tr('Keep the fallback on. Restore the occupancy signal before dimming.','점등을 유지하고 재실 센서 통신부터 복구하세요. 인원이 확인될 때까지 감광을 보류합니다.','点灯を維持し、在室センサーの通信を復旧してください。人数が分かるまで調光は保留します。'),
  high:tr('Check the link to the fixture and compare its output with the schedule.','등기구 연결을 점검하고 예약 시간과 모의 출력을 비교하세요.','照明器具への接続を点検し、予約時刻と模擬出力を比較してください。')
 }
 const fmt=(x,k=1)=>x.toLocaleString(lang,{maximumFractionDigits:k})
 const mark=n=>n>0?'+'+fmt(n):fmt(n)
 const count=n=>n+tr(' nights','일','日')
 const hours=n=>n+tr(' h','시간','時間')
 const hh=n=>String(n).padStart(2,'0')+':00'
 const options=a=>a.map(([v,s])=>`<option value="${v}">${s}</option>`).join('')
 const all=tr('All','전체','すべて')
 const tabs=[night,tr('HVAC · field','냉난방 · 실측','空調・実測'),light]
 let field=url.searchParams.get('review')==='hvac'
 let sim=url.searchParams.get('review')==='faults',week=0,pct=25,sort='high',category='flag',building='all'
 if(sim)category='any'
 let rows=[],selected=0,focus=0,cache
 const checked=new Set()
 host.innerHTML=`<div class="pf-bar"><div class="tabs" id="pfTabs">${tabs.map(t=>'<button>'+t+'</button>').join('')}</div>
 <div id="pfControls"></div></div><article id="fieldReview" hidden></article><div id="pfStats"></div>
 <div id="pfGrid"><div id="pfList"><div id="pfFilter"></div><div id="pfRows"></div><div id="pfPager"></div></div>
 <div id="pfDetail" tabindex="-1"></div></div>
 <div id="pfNote"></div>`
 const filter=(id,name,choices)=>`<label>${name}<select id="${id}" aria-label="${name}">${options(choices)}</select></label>`
 function listen(id,value,fn){
  $(id).value=value
  $(id).onchange=e=>{fn(e.target.value);update()}
 }
 function setup(){
  active('pfTabs',field?1:sim?2:0)
  $('fieldReview').hidden=!field
  for(const id of ['pfControls','pfStats','pfGrid','pfNote'])$(id).hidden=field
  if(field)url.searchParams.set('review','hvac')
  else if(sim)url.searchParams.set('review','faults')
  else url.searchParams.delete('review')
  if(location.protocol!=='file:')history.replaceState(null,'',url)
  if(field){renderField();return}
  const weeks=['09.04 – 09.10','09.11 – 09.17','09.18 – 09.24','09.25 – 10.01']
  $('pfControls').innerHTML=sim?filter('pfB',tr('Building','건물','棟'),['all','A','B','C'].map(v=>[v,v==='all'?all:v])):
   filter('pfWeek','2017',weeks.map((s,i)=>[i,s]))+filter('pfLimit',tr('Rise above baseline','기준 대비 증가율','基準比の増加率'),[15,25,40].map(v=>[v,'+'+v+'%']))
  const choices=sim?['any','low','lost','high','todo','done']:['flag','night','both','gap','watch','any']
  const labels={...kinds,any:all,flag:tr('Repeated spikes','반복 초과','繰り返し超過'),todo:tr('Unchecked','미점검','未確認'),done:tr('Checked','점검 기록','確認済み')}
  $('pfFilter').innerHTML=filter('pfKind',list,choices.map(k=>[k,labels[k]]))+
   (sim?'':filter('pfSort',order,[['high',extra],['count',tr('Frequency','초과 일수','超過日数')],['ratio',tr('Rise %','증가율','増加率')]]))
  if(sim)listen('pfB',building,v=>building=v)
  else{
   listen('pfWeek',week,v=>week=+v)
   listen('pfLimit',pct,v=>pct=+v)
   listen('pfSort',sort,v=>sort=v)
  }
  listen('pfKind',category,v=>category=v)
  $('pfNote').innerHTML=sim?
   tr('A–C · 20,000 simulated lights. Occupied zones below target come first, then missing counts and excess output. Ties use affected hours, fixture count, then excess Wh. Output is electrical power, not measured illuminance. Review marks last until reload. No device commands.','A~C동 조명 2만 개 모의 운영입니다. 재실 중 출력 미달, 재실 신호 누락, 초과 출력 순으로 점검합니다. 같은 유형은 영향 시간, 조명 수, 초과 전력량 순입니다. 출력은 전력 기준이며 조도는 측정하지 않았습니다. 점검 표시는 새로고침하면 사라지며 장비에 명령을 보내지 않습니다.','A〜C棟、照明2万台の模擬運用です。在室中の出力不足、在室信号の欠落、出力超過の順に、同種では影響時間・器具数・超過電力量で並べます。電力の比較で照度は未測定です。確認状態は再読み込みで消えます。機器への送信はありません。'):
   tr('00:00–06:00 in the source clock. Each night must exceed both the chosen rise above the weekday median and three median absolute deviations. Use at least five of the preceding eight matching weekdays and five valid days per week. Review after two flags. The excess is a clue, not verified savings.','원본 시각 00~06시 사용량을 이전 8주 같은 요일의 중앙값과 비교합니다. 증가율 기준과 중앙절대편차의 3배를 모두 넘어야 초과로 표시합니다. 비교할 주가 5개 이상인 날이 한 주에 5일 이상 있어야 하며, 2회 이상 초과하면 점검을 권합니다. 초과량은 절감 실적이 아닙니다.','記録時刻の0〜6時を過去8週間の同曜日の中央値と比較します。指定した増加率と中央絶対偏差の3倍をともに上回る夜を抽出。比較可能な週が5週以上ある日が週5日以上で、2夜以上の超過を点検候補にします。超過分は削減実績ではありません。')+
   '　<a href="SOURCES.md#office-load-review">BDG2 · Miller et al. · CC BY-SA 4.0 ↗</a>'
  update()
 }
 function change(next){
  field=next===1;sim=next===2;category=sim?'any':'flag'
  setup()
 }
 ;[...$('pfTabs').children].forEach((b,i)=>b.onclick=()=>change(i))
 const both=r=>['both','night'].includes(r.type)
 const stat=(label,value)=>`<div><small>${label}</small><b>${value}</b></div>`
 function update(){
  let allRows
  if(sim){
   cache??=faultReview(campus)
   allRows=cache.filter(r=>building==='all'||r.b===building)
   rows=allRows.filter(r=>category==='any'||r.type===category||(category==='done'&&checked.has(r.id))||(category==='todo'&&!checked.has(r.id)))
   const tally=k=>allRows.filter(r=>r.type===k).length
   $('pfStats').innerHTML=stat(tr('Zones to inspect','점검 구역','点検区画'),allRows.length)+stat(kinds.low,tally('low'))+stat(kinds.lost,tally('lost'))+stat(kinds.high,tally('high'))
  }else{
   allRows=officeReview(officeArchive,week,pct)
   rows=allRows.filter(r=>category==='any'||r.type===category||(category==='flag'&&both(r)))
   rows.sort((a,b)=>Number(both(b))-Number(both(a))||Number(a.type==='gap')-Number(b.type==='gap')||b[sort]-a[sort]||b.high-a.high||a.id.localeCompare(b.id))
   const flagged=allRows.filter(both)
   $('pfStats').innerHTML=stat(tr('Office buildings','사무용 건물','オフィスビル'),allRows.length)+stat(tr('Review suggested','점검 권장','点検候補'),flagged.length)+stat(tr('Flagged nights · excess','점검 대상 야간 초과량','点検候補の超過計'),fmt(flagged.reduce((s,r)=>s+r.high,0),0)+' kWh')+stat(kinds.gap,allRows.filter(r=>r.type==='gap').length)
  }
  pick(0)
 }
 function pick(i,move=false){
  selected=i;focus=rows[i]?.focus||0
  renderList();detail()
  if(move&&matchMedia('(max-width:760px)').matches)$('pfDetail').focus()
 }
 function exportRows(){
  const id=tr('Reference ID','식별자','識別子')
  const why=tr('Review reason','점검 사유','確認理由')
  const action=tr('Suggested check','권장 점검','点検提案')
  const names=sim?[id,why,tr('Simulation · checked','모의 점검 확인','模擬点検済み'),tr('Fixtures','조명 수','照明数'),tr('Offline fixtures','통신 장애 조명 수','通信断の照明数'),tr('Unknown h','재실 미상 시간','在室不明 h'),tr('Low h','재실 중 출력 미달 시간','在室中の出力不足 h'),tr('Above target Wh','초과 출력량 Wh','超過分 Wh'),action]:
   [id,why,tr('Week starting','주 시작일','週初'),tr('Rise %','증가율 %','増加率 %'),tr('Valid days','비교 가능 일수','有効日数'),tr('Flagged nights','초과 일수','超過日数'),tr('Flagged excess kWh','초과량 kWh','超過量 kWh'),action,tr('Source and license','출처와 라이선스','出典とライセンス')]
  const data=rows.map(r=>sim?[r.id,kinds[r.type],Number(checked.has(r.id)),r.count,r.failed.length,r.unknown,r.low,r.unknown?'':r.extra.toFixed(2),actions[r.type]]:
    [r.id,kinds[r.type],'2017-'+r.days[0].date,pct,r.valid,r.count,r.type==='gap'?'':r.high.toFixed(2),actions[r.type],'Miller et al. BDG2 https://doi.org/10.1038/s41597-020-00712-x · adapted https://creativecommons.org/licenses/by-sa/4.0/'])
  const text=[names,...data].map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv;charset=utf-8'}))
  a.download=(sim?'simulated-lighting-'+building:'office-review-2017-'+rows[0].days[0].date+'-'+pct)+'.csv'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function renderList(){
  const start=selected-selected%6
  $('pfRows').innerHTML=rows.slice(start,start+6).map((r,j)=>{
   const value=sim?(r.low?hours(r.low):r.unknown?hours(r.unknown):fmt(r.extra)+' Wh'):
    r.type==='gap'?r.valid+'/7':sort==='count'?count(r.count):sort==='ratio'?fmt(100*r.ratio)+'%':fmt(r.high,0)+' kWh'
   const strip=sim?r.hours.map(h=>h.watts===null?'no':h.watts<-.01?'hot':h.watts>.01?'up':'ok'):r.days.map(d=>!d.valid?'no':d.flag?'hot':'ok')
   return `<button aria-pressed="${selected===start+j}"><span>${start+j+1}</span><div><b>${r.id} ${sim&&checked.has(r.id)?'✓':''}</b><small>${kinds[r.type]}</small></div><div class="pf-micro"><strong>${value}</strong><div>${strip.map(s=>'<i class="'+s+'"></i>').join('')}</div></div></button>`
  }).join('')
  ;[...$('pfRows').children].forEach((b,j)=>b.onclick=()=>pick(start+j,true))
  $('pfPager').innerHTML=`<button id="pfPrev" ${start?'':'disabled'}>←</button><span>${rows.length?start+1:0} – ${Math.min(start+6,rows.length)} / ${rows.length}</span><button id="pfCSV" ${rows.length?"":"disabled"}>CSV ↓</button><button id="pfNext" ${start+6<rows.length?'':'disabled'}>→</button>`
  $('pfCSV').onclick=exportRows
  label('pfCSV',tr('Download filtered list','현재 필터 목록 저장','絞り込み結果を保存'))
  label('pfPrev',tr('Previous page','이전 목록','前のページ'));label('pfNext',tr('Next page','다음 목록','次のページ'))
  $('pfPrev').onclick=()=>pick(start-6)
  $('pfNext').onclick=()=>pick(start+6)
 }
 function detail(){
  const r=rows[selected],box=$('pfDetail')
  if(!r){box.textContent=tr('No matches. Try another filter.','조건에 맞는 구역이 없습니다. 다른 유형을 선택하세요.','該当する区画がありません。条件を変更してください。');return}
  const fallback=r.type==='lost'
  const chartTitle=sim?tr('Power by hour · W','시간별 전력 · W','時刻別電力・W'):tr('Night consumption · kWh','야간 사용량 · kWh','夜間使用量・kWh')
  const series=sim?r.hours.map(h=>[h.actual,h.target,h.watts===null?'no':h.watts<-.01?'hot':h.watts>.01?'up':'ok',hh(h.hour)]):
    r.days.map(d=>[d.kwh,d.reference,!d.valid?'no':d.flag?'hot':'ok',d.date])
  const max=Math.max(1,...series.flatMap(([a,b])=>[a||0,b||0]))
  const headline=sim?(r.low?tr('Below target while occupied','재실 중 설정 출력 미달','在室中に設定出力未満')+' '+hours(r.low):
    fallback?tr('Occupancy unknown','재실 인원 미확인','在室人数不明')+' '+hours(r.unknown):tr('Above target','설정 대비 초과','設定超過')+' '+fmt(r.extra)+' Wh'):
    r.type==='gap'?tr('Valid days','비교 가능한 날','比較可能日')+' '+r.valid+'/7':
    count(r.count)+tr(' over threshold','간 기준 초과',' 基準超過')+'　+'+fmt(r.high)+' kWh'
  const key=sim?tr('Simulation / target','모의 출력 / 설정','模擬出力 / 設定'):tr('Measured / weekday median','실측 / 요일별 중앙값','実測 / 曜日別中央値')
  const name=sim?(r.meeting?tr('Meeting room','회의실','会議室'):tr('Office','업무 공간','執務室'))+' · '+r.count+tr(' lights','개 조명','台')+(r.failed.length?' · '+tr('Offline','통신 장애','通信断')+' #'+r.failed.join(', #'):''):kinds[r.type]+' · 00:00–06:00'
  const bars=series.map(([value,baseline,state,caption],j)=>{
   const valid=baseline!==undefined
   const fill=valid?`<i style="height:${value/max*100}%"></i><em style="bottom:${baseline/max*100}%"></em>`:''
   return `<button class="${state}" aria-pressed="${focus===j}" aria-label="${caption}"><span>${fill}</span><small>${sim?j%4?'':caption.slice(0,2):caption.replace('-','.')}</small></button>`
  }).join('')
  box.innerHTML=`<div class="pf-id"><div><small>${r.id}　/　${name}</small><h2>${headline}</h2></div><div>
    <button id="pfBack" ${selected?'':'disabled'}>‹</button> <button id="pfForward" ${selected<rows.length-1?'':'disabled'}>›</button></div></div>
    <div class="pf-key"><b>${chartTitle}</b><small><i></i> / ━　${key}</small></div>
    <div id="pfBars" class="${sim?'pf-hours':''}">${bars}</div>
    ${sim?'<input id="pfHour" type="range" min="0" max="23" value="'+focus+'" aria-label="'+chartTitle+'">':''}
    <div id="pfValues" aria-live="polite"></div>
    <div class="pf-action"><b>${tr('What to check','권장 조치','確認事項')}</b><span>${actions[r.type]}</span></div>
    <div id="pfFoot"></div>`
  label('pfBack',tr('Previous item','이전 대상','前の項目'));label('pfForward',tr('Next item','다음 대상','次の項目'))
  for(const [id,step] of [['pfBack',-1],['pfForward',1]])$(id).onclick=()=>{pick(selected+step);$(id).disabled?$(step>0?'pfBack':'pfForward').focus():$(id).focus()}
  if(sim){
   $('pfHour').oninput=e=>point(+e.target.value)
   $('pfFoot').innerHTML=`<small>${fallback?tr('No savings counted','절감 계산 제외','削減計算から除外'):tr('Above target over 24 h','하루 중 설정 초과분','1日の設定超過分')+' '+fmt(r.extra)+' Wh'}</small><button id="pfCheck"></button>`
   const status=()=>setText('pfCheck',checked.has(r.id)?tr('Undo check','점검 표시 취소','確認を取り消す'):tr('Mark checked','점검 확인','確認済みにする'))
   status()
   $('pfCheck').onclick=()=>{
    if(checked.has(r.id))checked.delete(r.id);else checked.add(r.id)
    if(['todo','done'].includes(category))update()
    else{status();renderList()}
   }
  }else{
   $('pfFoot').textContent=tr('Select a date to compare. Orange marks flagged nights. Stripes mean insufficient data. Excess use is not a savings estimate.','날짜를 눌러 비교하세요. 주황색은 기준 초과, 빗금은 자료 부족입니다. 초과량 전체를 절감할 수 있다는 뜻은 아닙니다.','日付を選んで比較します。オレンジは超過、斜線は比較データ不足です。超過分は削減見込みではありません。')
  }
  ;[...$('pfBars').children].forEach((b,i)=>b.onclick=()=>point(i))
  function point(i){
   focus=i;active('pfBars',focus)
   const ref=tr('Reference','기준','基準')
   const delta=tr('Difference','차이','差')
   let values,description
   if(sim){
    const h=r.hours[i]
    $('pfHour').value=i
    $('pfHour').setAttribute('aria-valuetext',hh(i))
    values=stat(hh(i),fmt(h.actual)+' W')+stat(tr('Target','설정','設定'),fmt(h.target)+' W')+stat(delta,h.watts===null?'—':mark(h.watts)+' W')
    description=(h.people===null?kinds.lost:tr('Occupants','재실 인원','在室人数')+' '+h.people)+' · '+
     (h.people===null?tr('Hold at 100%','출력 100% 유지','出力100%維持'):tr('Offline light held at 60% output','통신 장애 조명은 출력 60% 유지','通信断の照明は出力60%を維持'))
   }else{
    const d=r.days[i]
    values=stat(d.date.replace('-','.'),d.valid?fmt(d.kwh)+' kWh':'—')+stat(ref,d.valid?fmt(d.reference)+' kWh':'—')+stat(delta,d.valid?mark(d.gap)+' kWh':'—')
    description=d.valid?tr('Flag above','초과 기준','判定閾値')+' '+fmt(d.reference+d.limit,2)+' kWh · '+tr('06–24 h','06~24시','6〜24時')+' '+mark((d.day/d.dayRef-1)*100)+'%':
     d.missing?tr('Incomplete metering','당일 계량 기록 불완전','当日の記録不足'):tr('Too little history','과거 기록 부족','過去の記録不足')
    description+=' · '+d.n+tr(' weeks','주 비교','週比較')
   }
   $('pfValues').innerHTML='<div>'+values+'</div><small>'+description+'</small>'
  }
  point(focus)
 }
 function failed(){
  host.dataset.loaded=''
  host.innerHTML='<button>'+tr('Records unavailable · retry','기록을 불러오지 못했습니다 · 다시 시도','記録を取得できません・再試行')+'</button>'
  host.firstChild.onclick=startReview
 }
 if(typeof officeArchive==='undefined'){
  $('pfStats').textContent=loading
  const script=document.createElement('script')
  script.src='office-data.js'
  script.onload=()=>typeof officeArchive==='undefined'?failed():setup()
  script.onerror=failed
  document.head.append(script)
 }else setup()
}
