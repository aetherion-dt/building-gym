;(()=>{
 const url='https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=59.4&lon=24.67'
 const H=3600000
 let cache,busy=false,message='',offset=2,rows=[],stamp=0,received=0
 const rad=x=>x*180/Math.PI
 const fmt=ms=>new Date(ms+offset*H).toISOString().slice(5,16).replace('T',' ')
 const active=()=>$('sky').value==='met'
 const at=h=>active()?rows[h]:null
 window.weatherHour=at
 function parse(body,now){
  const update=Date.parse(body.properties.meta.updated_at)
  if(!Number.isFinite(update)||now-update>12*H||update>now+600000)throw Error()
  const start=Math.floor(now/H)*H
  const zone=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hourCycle:'h23',hour:'2-digit'}).format(now))
  const shift=(zone-new Date(now).getUTCHours()+24)%24
  if(![2,3].includes(shift))throw Error()
  const data=[]
  for(let i=0;i<24;i++){
   const time=start+i*H
   const v=body.properties.timeseries.find(r=>Date.parse(r.time)===time)?.data.instant.details
   const cloud=v?.cloud_area_fraction,temp=v?.air_temperature
   if(!Number.isFinite(cloud)||cloud<0||cloud>100||!Number.isFinite(temp)||Math.abs(temp)>85)throw Error()
   const d=new Date(time),day=1+Math.floor((time-Date.UTC(d.getUTCFullYear(),0,1))/86400000)
   const b=deg((day-81)*360/364)
   const noonCorrection=(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b))/60
   data[(d.getUTCHours()+shift)%24]={time,day,solar:d.getUTCHours()+24.67/15+noonCorrection,cloud,temp}
  }
  return {data,shift,zone,update}
 }
 const bearing=a=>(Math.round(a)%360+360)%360
 const point=(b,r)=>[112+r*Math.sin(deg(b)),112-r*Math.cos(deg(b))]
 function draw(h){
  const r=at(h),{altitude,az,clouds}=sun(h),a=rad(altitude),b=bearing(rad(az))
  const ray=current.rays.flat().sort((x,y)=>x[0]-y[0])[0]
  const f=$('facing').value==='ifc'?ray?.[1]:+$('facing').value
  const angle=f==null?null:bearing(f)
  $('season').disabled=drill||!!r
  $('fetchWeather').disabled=drill||busy
  const old=r&&(Date.now()-received>H||Date.now()-stamp>12*H)
  $('dataState').textContent=drill?'훈련 중 · 출력 고정':busy?'MET Norway 연결 중…':r?(old?'이전 예보 · 갱신 필요':'외부 예보 적용 중'):$('sky').value==='custom'?'CSV 적용 중':'예시 날씨 · 외부 예보 미적용'
  $('dataState').style.color=r&&!old?'#00634e':'#6d5021'
  $('timeStamp').textContent=message+(r?' 발표 '+fmt(stamp)+' · 수신 '+fmt(received)+' · UTC+'+offset+' 고정 · '+(new Date(stamp).getUTCFullYear())+'년':'')
  $('skyInfo').textContent=(r?fmt(r.time)+' · '+r.temp+' °C':'태양시 '+h+'시')+' · 운량 '+Math.round(clouds*100)+'%'
  $('sunInfo').textContent=(a>0?'고도 '+Math.round(a)+'° · 방위 '+b+'°':'해가 떠 있지 않음')+' · '+(angle==null?'창 미확인':'창 '+angle+'°')
  const irradiance=i=>{const s=sun(i);return Math.round(1000*Math.max(0,Math.sin(s.altitude))*(1-.75*s.clouds**3.4))}
  $('radiance').textContent='추정 일사량 '+irradiance(h)+' W/m²'
  const line=(x,y,col)=>'<path d="M112 112 L'+x+' '+y+'" stroke="'+col+'" stroke-width="4" stroke-linecap="round"/>'
  const [x,y]=point(b,80*(1-a/90))
  let svg=''
  for(let i=0;i<24;i++){
   const s=sun(i)
   if(s.altitude>0){
    const [u,v]=point(rad(s.az),80*(1-rad(s.altitude)/90))
    svg+='<circle cx="'+u+'" cy="'+v+'" r="2.6" fill="#cb800f"/>'
   }
  }
  if(angle!=null)svg+=line(...point(angle,75),'#137069')
  if(a>0)svg+=line(x,y,'#df8716')+'<circle cx="'+x+'" cy="'+y+'" r="8" fill="#ffbb38" stroke="#9c5a00"/>'
  $('solarDial').innerHTML=svg
  const first=r?(Math.min(...rows.map(x=>x.time))/H+offset)%24:0
  const peak=Math.max(1,...range24.map(irradiance))
  const watts=enabled=>frac(current)*avg(outputAt(current,h,enabled,false))*10
  $('sunWatts').textContent=drill?'훈련 중 비교 보류':'선택 공간 자동 제어 · 자연광 연동 전 '+watts(false).toFixed(1)+' W → 연동 후 '+watts(true).toFixed(1)+' W'
  const order=range24.map(i=>(first+i)%24)
  $('solarHours').innerHTML=order.map(i=>'<button type="button" '+(drill?'disabled':'')+' data-time-index="'+i+'" aria-pressed="'+(i===h)+'" aria-label="'+i+'시 '+irradiance(i)+' W/m²"><i style="height:'+Math.max(3,irradiance(i)*100/peak)+'%"></i></button>').join('')
  $('rangeText').textContent=(r?fmt(rows[first].time)+' → '+fmt(rows[(first+23)%24].time):'00시 → 23시')+' · 막대를 눌러 시각 선택 · 구간 최고 '+Math.max(...range24.map(irradiance))+' W/m²'
  if(r)$('weatherText').textContent='외부 운량 적용 · 불러온 시각부터 24시간 예보를 시각별로 표시합니다. 계절은 예보 날짜로 계산합니다.'
 }
 window.drawWeather=draw
 $('solarHours').onclick=e=>{
  const button=e.target.closest('button')
  if(!button||drill)return
  stop();$('hour').value=button.dataset.timeIndex;renew()
  $('solarHours').querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 $('fetchWeather').onclick=async()=>{
  if(busy||drill)return
  busy=true;message='';draw(hr())
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
  const startSky=$('sky').value
  try{
   const reuse=cache&&cache.until>Date.now()
   if(!reuse){
    const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
    if(!response.ok)throw Error()
    const body=await response.json()
    parse(body,Date.now())
    cache={body,received:Date.now(),until:Date.parse(response.headers.get('expires'))||Date.now()+900000}
   }
   if(drill||$('sky').value!==startSky){message='설정 변경으로 적용을 보류했습니다.';return}
   const result=parse(cache.body,Date.now())
   rows=result.data;stamp=result.update;offset=result.shift;received=cache.received
   if(!$('sky').querySelector('[value=met]'))$('sky').add(new Option('탈린 외부 예보','met'))
   $('sky').value='met';$('hour').value=result.zone
   message=reuse?'저장된 유효 예보 사용. ':''
   stop();renew()
  }catch{message='예보 수신 또는 검증 실패 · 기존 조건 유지. '}
  finally{clearTimeout(timer);busy=false;draw(hr())}
 }
 function refreshLabel(){
  if(active()&&!busy&&!drill&&(Date.now()-received>H||Date.now()-stamp>12*H)){
   $('dataState').textContent='이전 예보 · 갱신 필요'
   $('dataState').style.color='#6d5021'
  }
 }
 setInterval(refreshLabel,60000)
 document.addEventListener('visibilitychange',refreshLabel)
 draw(hr())
})()
