'use strict'
const metURL='https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=59.4&lon=24.67'
const storageKey='taltech-met-compact-1'
let loading=false,weatherError=false
function archiveSeed(raw){
 const source=window.taltechWeek?.[raw?.day],j=raw?.slot
 if(!Array.isArray(source)||!Number.isInteger(j)||j<0||j>95||!rooms.some(r=>r.id===raw.room))return null
 const co2=source[0][j],temperature=source[1][j]
 return Number.isFinite(co2)&&Number.isFinite(temperature)?{room:raw.room,day:raw.day,slot:j,co2,temperature}:null
}
function storedForecast(){
 try{
  const cache=JSON.parse(localStorage.getItem(storageKey))
  if(cache?.until>Date.now())return workdayForecast(cache.data,Date.now())
 }catch{}
 return null
}
async function loadWeather(){
 if(loading)return
 stop()
 if(policy.forecast){
  policy.forecast=null
  recompute()
  return
 }
 loading=true;weatherError=false
 showSky()
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),10000)
 try{
  let forecast=storedForecast()
  if(!forecast){
   const resp=await fetch(metURL,{signal:controller.signal,credentials:'omit',referrerPolicy:'origin'})
   if(resp.status!==200)throw Error('Forecast unavailable')
   const data=await resp.json()
   forecast=workdayForecast(data,Date.now())
   const until=Date.parse(resp.headers.get('expires'))||Date.now()+1800000
   try{localStorage.setItem(storageKey,JSON.stringify({data,until}))}catch{}
  }
  policy.forecast=forecast
 }catch{weatherError=true}
 finally{
  clearTimeout(timeout);loading=false; if($("openDate"))$("openDate").disabled=false
  stop();recompute()
  if(owner)investment()
 }
}
function showSky(){
 const sky=run.sky[t],f=policy.forecast
 $('met').disabled=loading
 $('met').classList.toggle('loading',loading)
 $('cloud').disabled=!!f||loading
 $('cloud').closest('label').hidden=!!f
 const simulated=tr('Example weather','예시 날씨','仮想天気')
 const archive=f?.observed
 const expiry=f&&!archive&&Date.now()-f.updated>12*3600000
 const desc=archive?tr('Record','실측','実測')+' · '+f.day:f?tr('Forecast','예보','予報')+' · '+f.day:simulated
 setText('met',loading?tr('Connecting…','수신 중…','受信中…'):f?tr('Use example','예시로 복원','仮想に戻す'):tr('Load Tallinn forecast','탈린 예보 적용','タリンの予報を適用'))
 const updated=f&&!archive?new Date(f.updated).toISOString().slice(5,16).replace('T',' ')+' UTC':''
 setText('skyName',desc)
 const summary=sky.temp.toFixed(1)+' °C · '+(archive?tr('Sunshine ','일조 ','日照 ')+Math.round(60-.6*sky.cover)+tr(' min/h','분/시','分/時'):tr('Clouds ','운량 ','雲量 ')+Math.round(sky.cover)+'%')+' · '+tr('Sun ','태양 고도 ','太陽高度 ')+Math.round(sky.altitude)+'°'
 setText('weatherValues',summary)
 setText('metStatus',archive?'Tallinn-Harku · UTC+2/+3':weatherError?tr('Forecast unavailable. Example retained.','수신 또는 검증 실패 · 예시 날씨 유지','予報取得失敗・仮想天気を維持'):f?(expiry?tr('Older forecast · ','이전 예보 · ','過去の予報 · '):tr('Issued ','발표 ','発表 '))+updated:tr('Illustrative sun path','가정한 태양 경로','仮想の太陽経路'))
 $('skyName').classList.toggle('fed',!!f&&!expiry&&!archive)
 $('metStatus').classList.toggle('error',weatherError||!!expiry)
 setText('costSky',desc+' · '+tr('One workday repeated for the year','같은 하루를 연간 운영일에 반복한 가정','同じ1日を年間稼働日数分繰り返した試算'))
 const seed=policy.seed
 $('seedInfo').hidden=!seed
 if(seed){
  const h=String(Math.floor(seed.slot/4)).padStart(2,'0')+':'+String(seed.slot%4*15).padStart(2,'0')
  setText('seedLabel','R'+seed.room+' · '+seed.day+' '+h+' → 08:00 · '+seed.temperature.toFixed(1)+' °C / '+seed.co2+' ppm')
 }
}
function climateView(){
 const series=run.history.get(room.id)
 const active=layer===4||layer===2
 $('compareTrace').hidden=!active
 if(!active)return
 const heat=layer===4
 const current=heat?'temperature':'co2',reference=heat?'freeTemp':'baseCO2'
 const fmt=v=>heat?v.toFixed(1)+' °C':ppm(v)
 const msg=heat?tr('HVAC off','냉난방 끔','空調なし'):tr('Fixed ventilation','고정 환기','固定換気')
 const a=series.map(s=>s[current]),b=series.map(s=>s[reference])
 const high=Math.max(...a,...b),low=Math.min(...a,...b)
 const y=v=>58-52*(v-low)/Math.max(.01,high-low)
 const path=rows=>rows.map((v,i)=>i%5===0?(i?'L':'M')+i+' '+y(v).toFixed(1):'').join('')
 const plot=$('climatePlot')
 if(plot.values!==series||plot.layer!==layer){
  plot.values=series;plot.layer=layer
  plot.innerHTML='<path stroke="#ccdbe4" d="M0 6H660 M0 58H660"/><path fill="none" stroke="#098775" stroke-width="3" d="'+path(a)+'"/><path fill="none" stroke="#a65a18" stroke-width="2.6" stroke-dasharray="7 6" d="'+path(b)+'"/><path id="climateLine" stroke="#1b3f50" stroke-width="2"/>'
 }
 $('climateLine').setAttribute('d','M'+t+' 0v64')
 setText('curveNow',clock(t)+' · '+fmt(a[t]))
 setText('curveBase',msg+' · '+fmt(b[t]))
}
function setupEnvironment(){
 $('met').onclick=loadWeather
 $('climatePlot').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect()
  seek(Math.max(0,Math.min(660,Math.round((e.clientX-r.left)*660/r.width))))
 }
 $('weatherNote').textContent=tr('Hourly MET Norway forecast for the next complete 08:00–19:00 period, Tallinn local time. Loading contacts MET Norway directly and shares your IP. No building sensor connection.','탈린 현지 08~19시를 모두 포함하는 가장 가까운 날의 시간별 예보입니다. 적용 시 MET Norway로 직접 요청해 IP가 전달됩니다. 실내 센서와는 연결되지 않습니다.','タリン現地8〜19時を含む直近の1日分の予報です。取得時はMET Norwayへ直接接続し、IPが送信されます。室内センサーとは接続していません。')
 setText('removeSeed',tr('Clear example','초기값 해제','初期値を解除'))
 $('removeSeed').onclick=()=>{stop();policy.seed=null;recompute()}
 $('week').addEventListener('seedRoom',e=>{
  const seed=archiveSeed({...e.detail,room:room.id})
  if(!seed)return
  stop();policy.seed=seed;t=0;layer=2;stack=false;recompute()
  $('desk').scrollIntoView({block:'start'})
 })
 setText('heatMethod',tr('A single thermal zone per room combines outdoor exchange, ventilation, 75 W per person, lighting and a solar gain proxy. The example controller aims for 22 °C. The dashed curve replays the same loads without heating or cooling. Furniture and window shadows illustrate the scenario. The compass marks north and the solar bearing.','방별로 외기·환기·인체 발열(1인 75 W)·조명·일사 취득열을 반영한 단일 열용량 모형입니다. 냉난방 목표는 22 °C입니다. 점선은 같은 조건에서 냉난방을 끈 경우입니다. 가구와 창으로 들어오는 빛은 예시입니다. 나침반에 북쪽과 태양 방향을 표시합니다.','各室の外気・換気・人体発熱（1人75 W）・照明・日射を考慮した単一熱容量モデルです。空調目標は22 °C、破線は同条件で空調を切った場合です。家具や採光は模式表現で、方位計は北と太陽の方向を示します。'))
 setInterval(()=>{if(!document.hidden)showSky()},60000)
}
