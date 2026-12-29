'use strict'
// Compare the same minute across floors without reordering rooms during playback.
function roomWindow(series,minute,measure){
 const samples=[]
 for(let i=minute-30;i<=minute;i++){
  const value=i<0?null:measure(series[i])
  samples.push(Number.isFinite(value)?value:null)
 }
 return samples
}
function gridPath(samples,ceiling){
 let pen=false,path=''
 samples.forEach((v,i)=>{
  if(v===null){pen=false;return}
  const y=18-16*v/Math.max(1,ceiling)
  path+=(pen?'L':'M')+(i*2)+' '+y.toFixed(1)
  pen=true
 })
 return path
}
if(typeof module!=='undefined')module.exports={roomWindow,gridPath}
if(typeof document!=='undefined'){
 const open=$('gridOpen'),board=$('roomGrid'),desk=$('desk')
 const unitPower=tr('Total W','합계 W','合計 W')
 const unitLights=tr('Lights W','조명 W','照明 W')
 const unitAir='CO₂ ppm'
 const unitPeople=tr('People','인원','人数')
 const labels=[unitPower,unitLights,unitAir,unitPeople]
 const unknown=tr('Unknown','미상','不明')
 const category=[1,1,2,0]
 const choices=$('gridUnit'),table=$('gridRows'),jump=$('gridTop')
 const gridTitle=tr('24 rooms','24개 방','全24室')
 open.title=tr('Compare all rooms at this time','같은 시각의 24개 방 비교','同時刻の全室を比較')
 choices.setAttribute('aria-label',tr('Compare rooms by','공간 비교 항목','部屋の比較項目'))
 labels.forEach((s,i)=>choices.add(new Option(s,i)))
 const cells=new Map()
 let key=0,topID
 const line=tr('30 min · same scale','최근 30분 · 공통 눈금','直近30分・共通目盛')
 const name=id=>'R'+id
 for(const f of [3,2,1,0]){
  const row=document.createElement('div')
  row.className='gridFloor'
  const level=document.createElement('b')
  level.textContent=floors[f]
  row.append(level)
  for(const r of rooms.filter(r=>r.f===f)){
   const btn=document.createElement('button')
   btn.type='button'
   btn.dataset.space=r.id
   btn.innerHTML='<small>'+name(r.id)+'</small><strong></strong><svg viewBox="0 0 60 20" preserveAspectRatio="none" aria-hidden="true"><path/><circle cx="60" r="2.1"/></svg>'
   btn.onclick=()=>visit(r.id)
   row.append(btn)
   cells.set(r.id,{btn,value:btn.querySelector('strong'),trace:btn.querySelector('path'),dot:btn.querySelector('circle')})
  }
  table.append(row)
 }
 function visit(id){
  if(id==null)return
  layer=category[key]
  choose(id)
 }
 jump.onclick=()=>visit(topID)
 choices.onchange=()=>{
  key=+choices.value
  layer=category[key]
  render()
 }
 const desc=[
  tr('Lighting + HVAC','조명 + 냉난방 전력','照明と空調の消費電力'),
  tr('Lamp input','조명 전력','照明電力'),
  tr('Modeled CO₂','모의 CO₂','推定CO₂'),
  tr('Gaps are unknown','빈 구간은 미상','空白は不明')
 ]
 const play=$('gridPlay'),scrub=$('gridTime')
 play.onclick=()=>$('play').click()
 scrub.oninput=()=>seek(+scrub.value)
 scrub.setAttribute('aria-label',tr('Simulation time','모의 시각','模擬時刻'))
 window.gridPlayback=()=>{
  if(board.hidden)return
  setText('gridPlay',handle?'Ⅱ':'▶')
  play.setAttribute('aria-pressed',String(!!handle))
  play.setAttribute('aria-label',handle?tr('Pause','일시정지','一時停止'):tr('Play','재생','再生'))
 }
 let scale=1
 const input=s=>{
  if(key===1)return s.watts
  const {heating,cooling}=consumption()
  return electric(s.watts,s.hvac,heating,cooling).total
 }
 const tones=['#c4e2e1','#72c7be','#37a7a0','#197c7c','#084f58']
 window.gridTone=s=>!board.hidden&&layer===1&&key<2?tones[Math.min(4,Math.floor(5*input(s)/scale))]:null
 window.gridBadge=s=>{
  if(board.hidden||key>1)return ''
  return fmt(input(s))+' W'
 }
 function draw(){
  if(board.hidden)return
  const {heating,cooling}=consumption()
  const measure=s=>key===0?electric(s.watts,s.hvac,heating,cooling).total:key===1?s.watts:key===2?s.co2:s.lost?null:s.people
  const data=rooms.map(r=>{
   const series=run.history.get(r.id)
   const samples=roomWindow(series,t,measure)
   return {r,samples,value:samples[30],lost:series[t].lost}
  })
  const max=Math.max(1,...data.map(d=>Math.max(...d.samples)))
  scale=max
  if(layer===1&&key<2){
   const title=key===1?tr('Lights','조명','照明'):tr('Total','합계','合計')
   $('legend').innerHTML='<span class="gridRamp">'+title+' 0 <i></i> '+fmt(scale)+' W</span>'+'<span><i class="hatch"></i>'+tr('Not modeled','계산 제외','対象外')+'</span>'
  }
  const top=data.filter(x=>x.value!==null).sort((a,b)=>b.value-a.value||a.r.id-b.r.id)[0]
  topID=top?.r.id
  jump.disabled=!top
  setText('gridTop',top?tr('Highest ','최대 ','最大 ')+name(topID)+' ›':'—')
  for(const {r,samples,value,lost} of data){
   const {btn,trace,dot,value:out}=cells.get(r.id)
   const text=value===null?'—':String(Math.round(value))
   if(out.textContent!==text)out.textContent=text
   btn.setAttribute('aria-pressed',String(room.id===r.id))
   btn.classList.toggle('signalLost',lost)
   btn.classList.toggle('upper',topID===r.id)
   btn.style.setProperty('--level',value===null?'0':String(value/max))
   const hint=floors[r.f]+' · '+name(r.id)+' · '+clock(t)+' · '+labels[key]+' '+(value===null?unknown:fmt(value))+(lost?' · '+tr('Occupancy unknown','인원 미상','人数不明'):'')
   btn.title=hint
   btn.setAttribute('aria-label',hint)
   trace.setAttribute('d',gridPath(samples,max))
   dot.style.display=value===null?'none':''
   if(value!==null)dot.setAttribute('cy',18-16*value/max)
  }
  setText('gridClock',clock(t))
  scrub.value=t
  scrub.setAttribute('aria-valuetext',clock(t))
  window.gridPlayback()
  setText('gridUnits',desc[key]+' · '+line)
  const note=data.some(x=>x.lost)
  board.classList.toggle('hasFault',note)
  setText('gridMissing',note?tr('R52 · Occupancy unknown','R52 · 재실 인원 미상','R52・人数不明'):tr('Select a room to pause and locate it in 3D','방을 눌러 재생을 멈추고 3D에서 확인하세요','部屋を選ぶと一時停止して3Dに表示'))
 }
 function place(){
  // The controls remain beside the model on wide screens and adjacent to it on phones.
  if(wide.matches)desk.querySelector('aside').prepend(board)
  else $('roomPower').after(board)
 }
 const wide=matchMedia('(min-width:1001px)')
 wide.addEventListener('change',place)
 place()
 function expand(on,update=true){
  if(on&&!$('roomPower').hidden)$('balanceOpen').click()
  desk.classList.toggle('gridMode',on)
  board.hidden=!on
  open.setAttribute('aria-expanded',String(on))
  setText('gridOpen',on?tr('Close grid','비교 접기','比較を閉じる'):gridTitle+' ›')
  if(update&&location.protocol!=='file:'&&(!url.hash||url.hash==='#rooms')){
   url.hash=on?'rooms':''
   history.replaceState(null,'',url)
  }
  if(on)layer=category[key]
  if(!desk.hidden)render()
 }
 open.onclick=()=>{
  expand(board.hidden)
  if(!board.hidden&&!wide.matches)fitGrid()
 }
 $('balanceOpen').addEventListener('click',()=>{if(!board.hidden)expand(false)},true)
 function fitGrid(){
  if(!board.hidden&&board.getBoundingClientRect().bottom>innerHeight){
   const view=desk.querySelector('.view').getBoundingClientRect()
   const overflow=board.getBoundingClientRect().bottom-innerHeight
   const header=document.querySelector('header').getBoundingClientRect()
   if(overflow>4)window.scrollBy({top:Math.max(0,Math.min(view.top-4,Math.max(header.bottom,overflow+8))),behavior:'instant'})
  }
 }
 if(location.hash==='#rooms'&&!desk.hidden&&!wide.matches)requestAnimationFrame(fitGrid)
 window.showRoomGrid=draw
 expand(location.hash==='#rooms'&&!desk.hidden,false)
}
