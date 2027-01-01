'use strict'
const $=s=>document.querySelector(s)
const params=new URLSearchParams(location.search)
let stored
try{stored=localStorage.getItem('labs-language')}catch{}
const lang=[params.get('lang'),stored,navigator.language].map(x=>x?.split('-')[0]).find(x=>['ko','en','ja'].includes(x))||'en'
const t=(ko,en,ja)=>({ko,en,ja})[lang]
const d=schoolData
const pad=n=>String(n).padStart(2,'0')
const clock=i=>pad(Math.floor(i/12))+':'+pad(i%12*5)
const diff=row=>Math.max(...row)-Math.min(...row)
const peak=values=>values.indexOf(Math.max(...values))
const kwh=d.meter.slice(1).map((v,i)=>Math.round((v-d.meter[i])*100)/100)
const jumps=[peak(d.co2.map(diff)),peak(d.temp.map(r=>Math.round(diff(r)*10))),12*peak(kwh)]
const colors=['var(--a)','var(--b)','var(--c)']
const marks=['●','▲','◆']
const timeIx=Array.from({length:288},(_,i)=>clock(i)).indexOf(params.get('at'))
let current=timeIx<0?jumps[0]:timeIx,focusRoom=Math.max(0,d.rooms.indexOf(params.get('room'))),timer
const range=$('input')
const root=document.documentElement
const initial=params.get('theme')
root.dataset.theme=['light','dark'].includes(initial)?initial:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'
function sync(){
 const url=new URL(location.href)
 for(const [k,v] of Object.entries({room:d.rooms[focusRoom],at:clock(current),lang,theme:root.dataset.theme}))url.searchParams.set(k,v)
 if(location.href!==url.href)try{history.replaceState(null,'',url.href)}catch{}
}
function themeLabel(){
 $('#theme').textContent=root.dataset.theme==='dark'?t('밝게','Light','ライト'):t('어둡게','Dark','ダーク')
}
themeLabel()
$('#theme').onclick=()=>{
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
 themeLabel();sync()
}
root.lang=lang
$('#locale').value=lang
$('#locale').onchange=e=>{
 sync()
 const url=new URL(location.href)
 url.searchParams.set('lang',e.target.value)
 location.href=url.href
}
$('#back').href='../index.html?role=owner&lang='+lang+'#meteredStudy'
$('#back').textContent='← '+t('통합 운영 · 실측','Operations · Measurements','統合運用 · 実測値')
document.title=$('h1').textContent=t('공조기 한 대, 교실 세 곳','One air handler, three classrooms','1台の空調機と3つの教室')
$('#intro').textContent=d.date+' · '+t('에스토니아 학교 실측 · 교실을 눌러 같은 시간의 차이를 확인하세요.','Estonian school measurements · Select a classroom to trace differences at the same time.','エストニアの学校の実測値 · 教室を選ぶと同時刻の差を確認できます。')
$('#unit').textContent=d.unit+' · '+t('담당 22실 중 3실','3 of 22 rooms','担当22室のうち3室')
$('#note').textContent=t('교실은 5분마다 측정했습니다. 전력량은 공조기 전체의 1시간 사용량입니다.','Room readings every 5 min. Energy covers the entire air handler for the indicated hour.','教室は5分ごとの実測値です。電力量は表示した1時間の空調機全体の使用量です。')
$('summary').textContent=t('자료 출처와 해석 방법','Source and interpretation','出典と読み方')
$('#method').textContent=t(
'대응표에서 SV08에 연결된 첫 세 교실을 골랐습니다. 11월 9~11일 중 같은 시각의 CO₂ 차이가 가장 큰 날입니다. 원본 시각을 따르며 시간대는 명시되지 않았습니다. 정각 누적값의 차이를 사용하며 결측이나 감소가 있으면 추출을 중단합니다. 최댓값이 같으면 첫 시각으로 이동합니다. 선은 담당 관계만 나타냅니다. 재실 여부나 환기 성능, 안전을 판단할 수 없습니다.',
'First three SV08 classrooms in the mapping table. Of Nov 9–11 this day had the largest simultaneous CO₂ spread. Timestamps as supplied, time zone unspecified. Hourly energy is the difference between consecutive on-hour readings. Extraction rejects gaps or decreases. Ties jump to the earliest time. Links show service only. These data cannot establish occupancy, ventilation performance or safety.',
'対応表でSV08につながる最初の3教室を抽出し、11月9〜11日のうち同時刻のCO₂の差が最大の日を選びました。時刻は原資料のままで、時間帯の指定はありません。毎正時の積算値の差を使い、欠測や積算値の減少があれば抽出を中止します。同率の場合は最初の時刻に移動します。線は担当関係のみを示し、在室状況や換気性能、安全性は判断できません。')
range.setAttribute('aria-label',t('측정 시각','Reading time','測定時刻'))
const rooms=d.rooms.map((n,j)=>{
 const button=document.createElement('button')
 button.style.setProperty('--tone',colors[j])
 button.innerHTML=marks[j]+' '+n+'<b></b><small></small>'
 button.onclick=()=>{stop();focusRoom=j;render(current)}
 $('#rooms').append(button)
 return button
})
const names=[t('CO₂ 차이 최대','Widest CO₂ gap','CO₂差最大'),t('온도 차이 최대','Widest °C gap','温度差最大'),t('전력량 최대','Peak kWh','電力量最大')]
jumps.forEach((i,j)=>{
 const button=document.createElement('button')
 button.innerHTML=names[j]+'<b>'+clock(i)+(j===2?'–'+clock(i+12):'')+'</b>'
 button.onclick=()=>{stop();render(i)}
 $('#events').append(button)
})
function plot(rows,title,unit,bars=false){
 const low=bars?0:Math.floor(Math.min(...rows.flat()))
 const high=Math.max(low+1,Math.ceil(Math.max(...rows.flat())))
 const y=v=>98-96*(v-low)/(high-low)
 const shapes=bars?rows.map((v,i)=>'<rect x="'+i*12+'" y="'+y(v)+'" width="11.6" height="'+(98-y(v))+'" fill="var(--a)"/>').join(''):
 colors.map((color,j)=>'<polyline fill="none" vector-effect="non-scaling-stroke" stroke="'+color+'" stroke-dasharray="'+['none','6 2','2 2'][j]+'" points="'+rows.map((r,i)=>i+','+y(r[j])).join(' ')+'"/>').join('')
 $('#plots').insertAdjacentHTML('beforeend','<div class="scale">'+title+' · '+low+'–'+high+' '+unit+'</div><div class="plot"><svg aria-hidden="true" viewBox="0 0 288 100" preserveAspectRatio="none">'+shapes+'</svg><i></i></div>')
 if(!bars){
  const el=$('#plots').lastElementChild
  const dot=document.createElement('span')
  el.append(dot)
  markers.push(i=>{
   dot.style.left=i/288*100+'%'
   dot.style.top=y(rows[i][focusRoom])+'%'
   dot.style.background=colors[focusRoom]
  })
 }
}
const markers=[]
plot(d.co2,'CO₂','ppm')
plot(d.temp,t('온도','Temperature','温度'),'°C')
plot(kwh,d.unit,'kWh',true)
document.querySelectorAll('.plot').forEach(el=>el.onclick=e=>{
 const rect=el.getBoundingClientRect()
 stop();render(Math.min(287,Math.floor(288*(e.clientX-rect.left)/rect.width)))
})
function render(i){
 current=i
 markers.forEach(update=>update(i))
 const h=Math.floor(i/12)
 $('#energy').textContent=clock(h*12)+'–'+clock(h*12+12)+' · '+kwh[h].toFixed(2)+' kWh'
 $('time').textContent=range.ariaValueText=clock(i)
 range.value=i
 if(!timer)sync()
 rooms.forEach((button,j)=>{
  button.setAttribute('aria-pressed',j===focusRoom)
  button.querySelector('b').textContent=d.co2[i][j]+' ppm'
  button.querySelector('small').textContent=d.temp[i][j].toFixed(1)+' °C'
 })
 $('#gap').textContent=t('세 교실 차이','Room spread','3教室の差')+' · '+diff(d.co2[i])+' ppm · '+diff(d.temp[i]).toFixed(1)+' °C'
 document.querySelectorAll('.plot i').forEach(el=>el.style.left=i/288*100+'%')
 document.querySelectorAll('polyline').forEach((line,j)=>{
  line.style.strokeWidth=j%3===focusRoom?2.5:1.5
  line.style.opacity=j%3===focusRoom?1:.62
 })
}
function stop(){
 clearInterval(timer);timer=null;sync()
 $('#play').textContent='▶ '+t('재생','Play','再生')
}
range.oninput=()=>{stop();render(+range.value)}
$('#play').onclick=()=>{
 if(timer)return stop()
 $('#play').textContent='Ⅱ '+t('정지','Pause','停止')
 if(current===287)render(0)
 const step=()=>{render(current+1);if(current===287)stop()}
 timer=setInterval(step,matchMedia('(prefers-reduced-motion: reduce)').matches?1600:750)
 step()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
stop()
render(current)
