'use strict'
let previousRun,previousReport,previousKey='',inspectHour=null
function consumption(){
 const ref=$('baseType').value
 const h=$('heatingCOP'),c=$('coolingCOP')
 const heat=h.validity.valid?+h.value:3,cool=c.validity.valid?+c.value:3.5
 const key=[ref,heat,cool].join('/')
 if(previousRun!==run||key!==previousKey){
  previousReport=energyLedger(run,ref,heat,cool)
  previousRun=run;previousKey=key
 }
 return previousReport
}
function showEnergy(){
 const result=consumption(),{daily,hours,peakHour}=result
 const {active,reference}=daily
 const names=[tr('Lighting','조명','照明'),tr('Heating','난방','暖房'),tr('Cooling','냉방','冷房')]
 const keys=['lights','heat','cool']
 const change=n=>Math.abs(n)<.005?'0.00':(n>0?'＋':'−')+Math.abs(n).toFixed(2)
 const saved=reference.total-active.total
 const checked=i=>'<span class="dot '+keys[i]+'"></span>'+names[i]
 const heading=tr('Lighting, heating and cooling','조명·냉난방 전력량','照明・空調の消費電力量')
 const percent=Math.abs(saved)/reference.total*100
 const effect=Math.abs(saved)<.005?tr('No change','변화 없음','変化なし'):percent.toFixed(1)+'% '+(saved>0?tr('less','감소','削減'):tr('more','증가','増加'))
 const parts=keys.map((k,i)=>'<div><small>'+checked(i)+'</small><b>'+active[k].toFixed(2)+'</b><span>'+change(active[k]-reference[k])+'</span></div>').join('')
 const max=Math.max(...hours.flatMap(h=>[h.active.total,h.reference.total]),.01)
 const bars=hours.map(({active:a,reference:b},i)=>{
  const label=clock(i*60)+' · '+a.total.toFixed(2)+' kWh'
  return '<button aria-label="'+label+'" title="'+label+'"><span class="tower">'+keys.map(k=>'<i class="'+k+'" style="height:'+a[k]/max*96+'%"></i>').join('')+'<u style="bottom:'+b.total/max*96+'%"></u></span>'+clock(i*60).slice(0,2)+'</button>'
 }).join('')
 const ref=$('baseType').selectedOptions[0].textContent
 const peak=hours[peakHour]
 const comparison=tr('Change vs. baseline','기준 대비 증감','基準との差')
 $('balance').innerHTML='<div class="sums"><h2>'+heading+'</h2><small>08:00 – 19:00 · '+tr('24 rooms','24개 공간','24室')+'</small><div class="daily"><b>'+active.total.toFixed(2)+' kWh</b><span>'+effect+'</span></div><p>'+ref+' · '+reference.total.toFixed(2)+' kWh</p><div id="breakdown">'+parts+'</div><small>'+comparison+' · kWh</small></div>'+
 '<div class="load"><div class="energyHead"><b>'+tr('Hourly use','시간별 사용량','時間帯別使用量')+' · kWh</b><small>━ '+ref+'</small></div><div id="hours">'+bars+'</div><div class="energyHead"><small>'+tr('Select an hour','시간을 선택하세요','時間帯を選択')+'</small><button id="topHour">'+tr('Peak','최대 전력','最大電力')+' '+clock(peak.minute)+' · '+(peak.peak/1000).toFixed(2)+' kW</button></div><div id="period" aria-live="polite"></div></div>'
 function inspect(i){
  inspectHour=i
  activeHour(i)
  const h=hours[i],a=h.active
  const breakdown=keys.map((k,j)=>'<span>'+checked(j)+' '+a[k].toFixed(2)+'</span>').join(' ')
  $('period').innerHTML='<b>'+clock(i*60)+' – '+clock((i+1)*60)+'　'+a.total.toFixed(2)+' kWh</b><div>'+breakdown+'</div><small>'+ref+' '+h.reference.total.toFixed(2)+' kWh · '+comparison+' '+change(a.total-h.reference.total)+' kWh</small><button id="tracePeak">'+tr('Largest load at ','최대 부하 공간 보기 · ','最大負荷の部屋を見る · ')+clock(h.minute)+' · R'+h.room+' →</button>'
  $('tracePeak').onclick=()=>{
   layer=4;t=h.minute;choose(h.room);mode(0);map.focus();setText('zoom','−');render()
   $('map').scrollIntoView({block:'center'})
   $('zoom').focus({preventScroll:true})
  }
 }
 function activeHour(i){[...$('hours').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
 Array.from($('hours').children).forEach((b,i)=>b.onclick=()=>inspect(i))
 $('topHour').onclick=()=>inspect(peakHour)
 inspect(inspectHour??Math.min(10,Math.floor(t/60)))
}
function energyDesk(s){
 const {daily,heating,cooling}=consumption()
 const power=electric(s.watts,s.hvac,heating,cooling)
 const names=tr('Room electricity','선택 공간 소비전력','選択した部屋の消費電力')
 const heat=s.hvac>0?tr('Heating','난방','暖房'):s.hvac<0?tr('Cooling','냉방','冷房'):tr('HVAC','냉난방','空調')
 const split=tr('Lighting','조명','照明')+' '+Math.round(power.lights)+' W　'+heat+' '+Math.round(power.heat+power.cool)+' W'
 setText('roomElectric',names+' · '+Math.round(power.total)+' W')
 setText('wattsSplit',split)
 setText('delta',tr('24 rooms · daily electricity','24개 공간 하루 전력량','24室の1日の電力量')+'　'+daily.active.total.toFixed(2)+' kWh →')
}
