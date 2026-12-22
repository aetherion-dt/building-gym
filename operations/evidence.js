'use strict'

// Compare complete hours within one unit. Only external conditions enter matching.
function matchHours(pair,tolerance=2){
 const bucket=s=>s.slice(-2)+'/'+([0,6].includes(new Date(s+':00Z').getUTCDay())?'we':'wd')
 const bins=new Map()
 for(const b of pair[1].hours){
  const key=bucket(b[0])
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(b)
 }
 const candidates=[]
 for(const a of pair[0].hours){
  for(const b of bins.get(bucket(a[0]))||[]){
   const t=Math.round(100*Math.abs(a[2]-b[2])), h=Math.round(100*Math.abs(a[3]-b[3]))
   if(t<=100*tolerance && h<=1000 && b[0]>a[0])candidates.push({a,b,dist:10*t+h})
  }
 }
 const used=new Set(), matches=[]
 for(const {a,b} of candidates.sort((l,r)=>l.dist-r.dist)){
  if(used.has(a)||used.has(b))continue
  used.add(a);used.add(b)
  matches.push([a,b])
 }
 return matches.sort((a,b)=>a[0][0].localeCompare(b[0][0]))
}
if(typeof module!=='undefined')module.exports={matchHours}

function renderField(){
 const root=$('fieldReview')
 if(root.dataset.ready)return
 root.dataset.ready='loading'
 if(typeof measuredUnits!=='undefined'){drawField();return}
 const s=document.createElement('script')
 s.src='units.js'
 root.textContent=tr('Loading field readings…','실측 기록 불러오는 중…','実測記録を読み込み中…')
 s.onload=()=>typeof measuredUnits!=='undefined'?drawField():s.onerror()
 s.onerror=()=>{
  delete root.dataset.ready
  root.innerHTML='<button>'+tr('Retry','다시 시도','再試行')+'</button>'
  root.firstChild.onclick=renderField
 }
 document.head.append(s)
}

function drawField(){
 const root=$('fieldReview')
 root.dataset.ready='yes'
 const sites=[tr('Restaurant · Milford','식당 · 밀퍼드','レストラン・ミルフォード'),tr('Distribution center · Colchester','물류센터 · 콜체스터','物流センター・コルチェスター')]
 const issues=[tr('Second-stage compressor fault','2단 압축기 장애','2段目の圧縮機の異常'),tr('Circuit B · 40% refrigerant undercharge','회로 B · 냉매 40% 부족','回路B・冷媒40%不足')]
 const fault=tr('Fault period','장애 기간','異常期間'), normal=tr('Later normal period','이후 정상 기간','その後の正常期間')
 const metric=tr('Mean power','평균 전력','平均電力'),zone=tr('Indoor temperature','실내 온도','室温')
 const outdoor=tr('Outdoor temperature & humidity','외기 온도·습도','外気温・湿度')
 const num=x=>x.toFixed(2)
 const diff=x=>(x>0?'+':'')+num(x)
 root.innerHTML=`<div class="evHead"><h2>${tr('How did the unit perform after the fault?','장애 이후 전력과 실내 온도는 어떻게 달라졌나요?','異常発生後、消費電力と室温はどう変わった？')}</h2>
 <div class="evHead"><select id="unitSite" aria-label="${tr('Site','현장','施設')}">${sites.map(t=>'<option>'+t+'</option>').join('')}</select>
 <label>${tr('Outdoor temperature','외기 온도차','外気温差')} <select id="unitBand"><option>±1 °C</option><option selected>±2 °C</option><option>±3 °C</option></select></label></div></div>
 <p id="unitIssue"></p><div id="unitSummary" class="evGrid" aria-live="polite"></div>
 <div class="evHead"><strong>${tr('Hourly profile · kW','시간대별 평균 전력 · kW','時間帯別の平均電力・kW')}</strong>
 <div class="evKey"><span>${fault}</span><span>${normal}</span></div></div>
 <div class="evChart" id="unitHours"></div>
 <div id="unitSelection"></div>
 <p class="evNotice">${tr('Same clock hour and day type (weekday or weekend), outdoor humidity within 10 percentage points. Each hour is used once. Repair time, schedules and setpoints are unconfirmed. Differences cannot establish repair savings.','평일·주말을 나눠 같은 시간대, 외기 습도 차 10%p 이내에서 한 시간씩 짝지었습니다. 정비 시각과 운영 일정, 설정 온도가 확인되지 않아 차이를 수리로 인한 절감으로 해석할 수 없습니다.','平日・週末別に同じ時間帯で外気湿度差10ポイント以内の記録を重複なく比較。修理時刻、運転予定、設定温度は未確認です。差は修理による削減量を示すものではありません。')}</p>
 <small>Connecticut · <a href="https://faultdetection.lbl.gov/dataset/rtu/">LBNL · Field RTU</a> · CC BY 4.0 · <a href="SOURCES.md#field-units">${tr('Hourly aggregation and matching','시간별 집계와 비교 기준','時間別集計と比較条件')}</a></small>`
 $('unitSite').onchange=$('unitBand').onchange=update
 function update(){
  const k=$('unitSite').selectedIndex,site=measuredUnits[k],pairs=matchHours(site,1+$('unitBand').selectedIndex)
  const dateRange=x=>{
   const groups=Object.create(null)
   for(const [stamp] of x.hours){
    const year=stamp.slice(0,4)
    if(!groups[year])groups[year]=[stamp.slice(0,10)]
    groups[year][1]=stamp.slice(0,10)
   }
   return Object.values(groups).map(r=>r.join(' – ')).join(' / ')
  }
  $('unitIssue').textContent=issues[k]+'　·　'+dateRange(site[0])+' → '+dateRange(site[1])
  const avg=(p,c,j)=>p.reduce((s,r)=>s+r[c][j],0)/p.length
  const box=(label,val,note)=>`<div><small>${label}</small><strong>${val}</strong><small>${note}</small></div>`
  const a=avg(pairs,0,1),b=avg(pairs,1,1),x=avg(pairs,0,4),y=avg(pairs,1,4)
  const target=site[0].hours.length
  $('unitSummary').innerHTML=box(tr('Matched fault hours','비교 가능한 장애 시간','比較できた異常時間'),pairs.length+' / '+target+' h',num(100*pairs.length/target)+'%')+
    box(metric,num(a)+' → '+num(b)+' kW',a?diff(100*(b/a-1))+'%':'—')+
    box(zone,num(x)+' → '+num(y)+' °C',diff(y-x)+' °C')
  const byHour=Array.from({length:24},(_,i)=>pairs.filter(([r])=>+r[0].slice(-2)===i))
  const limit=Math.max(...byHour.flatMap(p=>p.length?[avg(p,0,1),avg(p,1,1)]:[0]),.1)
  const clock=i=>String(i).padStart(2,'0')+':00'
  $('unitHours').innerHTML=byHour.map((p,i)=>`<button aria-label="${clock(i)}" ${p.length?'':'disabled'}>
   ${p.length?[0,1].map(j=>`<i style="height:${avg(p,j,1)/limit*100}%"></i>`).join(''):''}
   <small>${i%3===0?clock(i):''}</small></button>`).join('')
  function select(i){
   const p=byHour[i]
   Array.from($('unitHours').children).forEach((b,h)=>b.setAttribute('aria-pressed',h===i))
   $('unitSelection').innerHTML=`<div class="evHead"><b>${clock(i)}　·　${num(avg(p,0,1))} → ${num(avg(p,1,1))} kW</b>
    <label>${tr('Reading pair','비교 기록','比較記録')} <select id="unitPair">${p.map((_,j)=>'<option>'+(j+1)+' / '+p.length+'</option>').join('')}</select></label></div><div class="evSamples"></div>`
   function show(){
    root.querySelector('.evSamples').innerHTML=p[$('unitPair').selectedIndex].map(([s,w,t,r,z],j)=>`<div><strong>${[fault,normal][j]} · ${s.replace('T',' ')}:00</strong><br>${outdoor} ${t} °C · ${r}%<br>${zone} ${z} °C　·　${w.toFixed(2)} kW</div>`).join('')
   }
   $('unitPair').onchange=show;show()
  }
  Array.from($('unitHours').children).forEach((b,h)=>b.onclick=()=>select(h))
  select(byHour[14].length?14:byHour.findIndex(p=>p.length))
 }
 update()
}

function renderCalendar(){
 const root=$('calendarReview')
 const sources={btest:'BDG2 · 2017 · '+tr('validation','검증군','検証群'),ptest:'Portugal · 2014 · '+tr('validation','검증군','検証群'),bdg:'BDG2 · 2017',pt:'Portugal · 2014',bdg16:'BDG2 · 2016',pt13:'Portugal · 2013',a:'TalTech · A',b:'TalTech · B'}
 const kinds={weekend:tr('Weekends','주말','週末'),holiday:tr('Holidays','공휴일','祝日'),workday:tr('Weekdays','평일','平日'),all:tr('All days','전체','全日')}
 const base=tr('Baseline','기존 예측','従来予測'),adjusted=tr('Calendar adjustment','달력 보정','暦補正')
 const labels=[tr('Lower error','오차 감소','誤差減少'),tr('Unchanged','동일','同じ'),tr('Higher error','오차 증가','誤差増加')]
 const opts=list=>Object.entries(list).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')
 root.innerHTML=`<div class="evHead"><h2>${tr('Do weekend and holiday forecasts improve?','주말과 공휴일의 예측 오차가 줄었나요?','週末・祝日の予測誤差は減った？')}</h2>
 <select id="calDataset" aria-label="${tr('Dataset','데이터','データ')}">${opts(sources)}</select></div>
 <div class="evHead"><div id="dayType" class="tabs">${Object.values(kinds).map(k=>'<button>'+k+'</button>').join('')}</div>
 <select id="calWeight" aria-label="${tr('Weighting','집계 방식','集計方法')}">${opts({pooled:tr('Pooled WAPE','전체 사용량 기준','全使用量で集計'),average:tr('Mean meter WAPE','계량기별 오차율 평균','計器別誤差率の平均')})}</select></div>
 <div id="calScores" aria-live="polite"></div><div id="calSamples" hidden></div>
 <p class="evNotice">${tr('Lower WAPE is better. The forecast uses readings through two days earlier. Regional holidays take precedence over weekends. Opening hours are unknown. Validation meters were excluded from tuning the adjustment.','오차율(WAPE)이 낮을수록 정확합니다. 이틀 전까지의 실측을 활용하고 주말과 겹치면 공휴일로 셉니다. 지역별 공휴일과 실제 휴무일은 다를 수 있습니다. 검증군은 보정식을 정할 때 제외했습니다.','誤差率（WAPE）は低いほど良好です。前々日までの実測を使い、週末と重なる祝日は祝日に分類。地域の祝日と実際の休業日は異なる場合があります。検証群は補正式の調整に使用していません。')}</p>
 <small>BDG2 · CC BY-SA 4.0　/　UCI · SmartlivingEPC · CC BY 4.0　<a href="SOURCES.md#calendar">${tr('Scope and limitations','검증 범위와 한계','検証範囲と制約')}</a></small>`
 let index=0
 $('calDataset').onchange=$('calWeight').onchange=update
 Array.from($('dayType').children).forEach((b,i)=>b.onclick=()=>{index=i;update()})
 function update(){
  active('dayType',index)
  const id=$('calDataset').value,kind=Object.keys(kinds)[index]
  const r=calendarData[id][kind],scores=r[$('calWeight').value],delta=scores[1]-scores[0]
  const counts=[r.improved,r.series-r.improved-r.worse,r.worse]
  $('calScores').innerHTML=`<div class="evHead"><strong>WAPE　${(delta>0?'+':'')+delta.toFixed(2)}%p</strong>
   <small>${fmt(r.series)}${tr(' meters','개 계량기','台の計器')} · ${fmt(r.days)} ${tr('meter-days','일별 기록','日次記録')}</small></div>`+
   scores.map((v,i)=>`<div class="evScore"><b>${[base,adjusted][i]}</b><div><i style="width:${100*v/Math.max(...scores,.01)}%"></i></div><strong>${v.toFixed(2)}%</strong></div>`).join('')+
   `<div class="evSplit">${counts.map(n=>'<i style="width:'+n/r.series*100+'%"></i>').join('')}</div>
    <div class="evHead">${counts.map((n,i)=>'<small>'+labels[i]+' '+fmt(n)+'</small>').join('')}</div>`
  const samples=$('calSamples')
  samples.hidden=!['a','b'].includes(id)
  if(samples.hidden)return
  const rows=calendarData.records[+(id==='b')].filter(r=>r[1]===kind||kind==='all')
  samples.innerHTML=`<div class="evHead"><select id="calDate" aria-label="${tr('Date','날짜','日付')}">${rows.map(([s])=>'<option>'+s+'</option>').join('')}</select><b></b></div>`
  const date=$('calDate')
  date.onchange=()=>{
   const values=rows[date.selectedIndex].slice(2)
   samples.querySelector('b').textContent=[tr('Actual','실측','実測'),base,adjusted].map((n,i)=>n+' '+values[i].toFixed(1)).join('　')+' kWh'
  }
  date.onchange()
 }
 update()
}

function setOpsTheme(dark){
 document.documentElement.dataset.theme=dark?'dark':'light'
 const button=document.getElementById('opsTheme')
 button.textContent=dark?'☀':'☾'
 button.title=dark?tr('Light theme','밝은 화면','ライト表示'):tr('Dark theme','어두운 화면','ダーク表示')
 button.setAttribute('aria-label',button.title)
 button.onclick=()=>{
  setOpsTheme(!dark)
  try{localStorage.setItem('labs-theme',dark?'light':'dark')}catch{}
 }
}
