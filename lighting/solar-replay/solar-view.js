/* Wording and pictures for the return of the sunlight record. */
;(()=>{
 const {say,n,range}=Floor,{radiation,simulate}=Sky
 const names=[say('천천히','Slow','ゆっくり'),say('중간','Medium','中間'),say('바로','At once','すぐ')]
 const LONG=80
 const run=(g,rate)=>Sky.recovery('gap',simulate,rate,g,LONG)
 const extra=(g,rate)=>Math.abs(run(g,rate).extraWh)
 const wh=v=>n(v,v>=.05&&v<10?1:0)+' Wh'
 const watt=v=>n(v)+' W'
 const minutes=m=>say(m+'분',m+' min',m+'分')
 const points=d=>say(d+'%p',d+(d===1?' point':' points'),d+'ポイント')
 const clock=h=>say(h+'시',String(h).padStart(2,'0')+':00',h+'時')
 function answer(g){
  const slow=run(g,1),drop=points(slow.start-slow.target),long=minutes(slow.targetMinute),more=wh(extra(g,1))
  return g===radiation[15]
   ?say(`이날은 ${drop}만 낮추면 됩니다. 변화가 가장 작은 ‘천천히’도 ${long}이면 끝나고 전력은 ${more} 더 쓸 뿐입니다.`,`Only ${drop} to dim on this day. Even Slow, with the smallest steps, is done in ${long} and uses just ${more} more.`,`この日は${drop}下げるだけです。変化が最も小さい「ゆっくり」でも${long}で終わり、増える電力量は${more}です。`)
   :say(`이만큼 밝으면 ${drop} 낮춰야 합니다. ‘천천히’는 ${long} 걸려 ${more} 더 쓰고, ‘바로’는 더 쓰지 않는 대신 한 번에 ${drop} 낮아집니다.`,`With this much sun the lights drop ${drop}. Slow takes ${long} and uses ${more} more. At once uses nothing extra but drops ${drop} in one step.`,`この明るさなら${drop}下げます。「ゆっくり」は${long}かかり${more}多く使います。「すぐ」は増えない代わりに一度に${drop}下がります。`)
 }
 // Light output after the record returns. The filled part is the electricity that slower dimming adds.
 function ramp(g,rate,w,h){
  const runs=[1,2,3].map(r=>run(g,r)),{start,target,targetMinute}=runs[0]
  const span=[5,10,20,40,80].find(v=>v>targetMinute+1),left=42,right=8,top=30,bottom=24
  const zero=left+Math.round((w-left-right)*.24),x=m=>zero+(w-right-zero)*m/span
  const floor=h-bottom,y=level=>top+(floor-top-10)*(start-level)/Math.max(10,start-target)
  const stairs=(levels,from=left)=>levels.slice(0,span).reduce((path,level,i)=>path+`V${y(level).toFixed(1)}H${x(i+1).toFixed(1)}`,`M${from} ${y(start)}H${zero}`)
  const chosen=runs[rate-1],f=v=>v.toFixed(1)
  return `<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7"/></pattern></defs>`
   +`<rect class="gap" x="${left}" y="${top}" width="${zero-left}" height="${floor-top}"/>`
   +`<path class="grid" d="M${left} ${f(y(start))}H${w-right}M${left} ${f(y(target))}H${w-right}M${left} ${floor}H${w-right}"/>`
   +`<path class="more" d="${stairs(chosen.levels,zero)}V${f(y(target))}H${zero}Z"/>`
   +runs.map((r,i)=>i===rate-1?'':`<path class="other" d="${stairs(r.levels)}"/>`).join('')
   +`<path class="chosen" d="${stairs(chosen.levels)}"/>`
   +`<path class="back" d="M${zero} ${top-6}V${floor}"/>`
   +`<text x="${left-6}" y="${f(y(start)+4)}" class="end">${start}%</text><text x="${left-6}" y="${f(y(target)+4)}" class="end">${target}%</text>`
   +`<text x="${(left+zero)/2}" y="${f((top+floor)/2+16)}" class="mid">${say('기록 없음','No record','記録なし')}</text>`
   +`<text x="${zero+4}" y="${top-12}">${say('기록이 돌아옴','Record returns','記録が復帰')} · ${g} W/m²</text>`
   +[0,span/2,span].map((m,i)=>`<text x="${f(x(m))}" y="${h-6}" class="${['mid','mid','end'][i]}">${minutes(m)}</text>`).join('')
 }
 // The day: light output above, measured sunlight below. Hollow bars never reached the controller.
 function day(mode,at,w,h){
  const step=w/24,split=Math.round(h*.44),peak=80,f=v=>v.toFixed(1)
  const rows=range(24).map(hour=>Sky.replay(hour,mode,simulate))
  const y=level=>18+(split-30)*(80-level)/10
  const line=key=>rows.reduce((path,r,i)=>path+(i?'V':'M0 ')+f(y(r[key].level))+`H${f((i+1)*step)}`,'')
  return `<rect class="at" x="${f(at*step)}" width="${f(step)}" height="${h}" rx="5"/>`
   +`<path class="grid" d="M0 ${y(80)}H${w}M0 ${h-.5}H${w}"/>`
   +rows.map((r,i)=>{const tall=Math.max(1.5,(h-split-20)*radiation[i]/peak);return `<rect class="sun${r.usable?'':' missed'}" x="${f(i*step+step*.17)}" y="${f(h-tall)}" width="${f(step*.66)}" height="${f(tall)}" rx="2"/>`}).join('')
   +(mode==='normal'?'':`<path class="other" d="${line('baseline')}"/>`)+`<path class="chosen" d="${line('actual')}"/>`
   +`<text x="0" y="12">${say('조명 출력 80%','Light output 80%','照明出力 80%')}</text><text x="0" y="${split+6}">${say('햇빛 (실측)','Sunlight (measured)','日射（実測）')}</text>`
 }
 function moment(h,mode){
  const r=Sky.replay(h,mode,simulate),change=Sky.explainChange(h,mode)
  const reading=r.usable?say('기록 정상','record received','記録あり'):r.received===null?say('기록 없음','no record','記録なし'):say('1시간 전 기록이라 쓰지 않음','an hour old, not used','1時間前の記録のため不使用')
  const gap=Math.round(r.actual.watts)-Math.round(r.baseline.watts)
  const signed=v=>(v>0?'+':v<0?'−':'')+n(Math.abs(v))+' W'
  return [
   clock(h)+' · '+say('햇빛 ','sunlight ','日射 ')+radiation[h]+' W/m² · '+reading,
   say('조명 ','Lights ','照明 ')+r.actual.level+'%, '+watt(r.actual.watts)+(gap?' · '+say(`기록이 있었다면 ${r.baseline.level}%, ${watt(r.baseline.watts)} (${signed(gap)})`,`with the record ${r.baseline.level}%, ${watt(r.baseline.watts)} (${signed(gap)})`,`記録があれば ${r.baseline.level}%、${watt(r.baseline.watts)}（${signed(gap)}）`):''),
   change?say(`${clock(h-1)}보다 ${signed(Math.round(change.daylight)+Math.round(change.fault))}: 햇빛 ${signed(Math.round(change.daylight))}, 끊김 ${signed(Math.round(change.fault))}`,`Against ${clock(h-1)}: ${signed(Math.round(change.daylight)+Math.round(change.fault))}, sunlight ${signed(Math.round(change.daylight))}, gap ${signed(Math.round(change.fault))}`,`${clock(h-1)}より ${signed(Math.round(change.daylight)+Math.round(change.fault))}：日射 ${signed(Math.round(change.daylight))}、途切れ ${signed(Math.round(change.fault))}`):say('하루의 첫 기록입니다.','The first record of the day.','1日の最初の記録です。')
  ]
 }
 const turns=mode=>Sky.transitions(mode).map(({hour,state})=>({hour,text:clock(hour)+' '+({missing:say('끊김','lost','途切れ'),late:say('늦음','late','遅れ'),resumed:say('돌아옴','back','復帰')})[state]}))
 // Time above a power limit until the slowest pace is done; the last column is a limit that would fit.
 function limits(limit,allowed,g){
  const over=Sky.recoveryMinutes('gap',limit,g,LONG),needed=Sky.minimumLimits('gap',allowed,g,LONG),always=run(g,3).watts[0]>limit
  const rate=Sky.slowestFit(over,allowed)
  return {rows:over.map((m,i)=>[names[i],always?say('계속','always','ずっと'):minutes(m),watt(Math.ceil(needed[i]))]),
   fit:always?say(`다 낮춘 뒤에도 ${watt(run(g,3).watts[0])}라서 이 한도는 지킬 수 없습니다.`,`Even fully dimmed the zone draws ${watt(run(g,3).watts[0])}, so this limit cannot be kept.`,`下げきっても${watt(run(g,3).watts[0])}なので、この上限は守れません。`)
    :rate?say(`${minutes(allowed)}까지 허용하면 가장 천천히 낮추는 방법은 ‘${names[rate-1]}’입니다.`,`With ${minutes(allowed)} allowed, the slowest pace that fits is ${names[rate-1]}.`,`${minutes(allowed)}まで許すなら、最もゆっくり下げられるのは「${names[rate-1]}」です。`)
    :say(`세 속도 모두 ${minutes(allowed)}보다 오래 넘습니다.`,`Every pace stays above it for longer than ${minutes(allowed)}.`,`どの速さでも${minutes(allowed)}より長く超えます。`)}
 }
 window.SkyView={names,run,extra,wh,watt,minutes,points,clock,answer,ramp,day,moment,turns,limits}
})()
