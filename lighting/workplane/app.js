'use strict'

;(() => {
  const $ = id => document.getElementById(id)
  const put = (id,text) => { if($(id).textContent !== String(text)) $(id).textContent=text }
  const label = (el,text) => { el.setAttribute('aria-label',text); el.title=text }
  const on = (el,active) => el.setAttribute('aria-pressed',String(active))
  const url = new URL(location.href), par = url.searchParams
  const modes=['height','lamp','day']
  const langs=['ko','en','ja']
  const choice=(v,values,d)=>values.includes(v)?v:d
  const integer=(name,lo,hi,d)=>{
    const v=Number(par.get(name))
    return par.has(name)&&Number.isInteger(v)&&v>=lo&&v<=hi?v:d
  }
  let lang=choice(par.get('lang'),langs,choice(navigator.language.slice(0,2),langs,'en'))
  let words=deskStrings(lang), t=words.t
  let mode=choice(par.get('study'),modes,'height'), floor=choice(par.get('floor'),['12F','14F'],'12F')
  let idx=integer('point',0,44,22), site=par.get('id')
  let ht=integer('height',1,5,5),lamp=integer('lamp',0,1,1),time=integer('time',0,2,2)
  let handle=0,step=0,desk,rows=[]
  const dark=()=>document.documentElement.dataset.theme==='dark'
  const iday=()=>mode==='day'
  const level=()=>mode==='height'?ht:lamp
  const slots=['09–10','12–13','15–16']
  const hours=['09:00–10:00','12:00–13:00','15:00–16:00']
  const sign=n=>n===0?'0':(n>0?'+':'−')+Math.abs(n)
  const lx=n=>Math.round(n)+' lx'
  const activeIndex=()=>iday()?time:mode==='lamp'?lamp:ht-1
  const colorSign=x=>x>0?'up':x<0?'down':'same'
  const round=d=>Math.round(d*10)/10
  const boundary=point=>[0,8,36,44].includes(point)
  function make(tag,attrs={},txt=''){
    const el=document.createElement(tag)
    for(const k in attrs) el.setAttribute(k,attrs[k])
    el.textContent=txt
    return el
  }
  function save(){
    const u=new URL(location.href)
    const q=u.searchParams
    q.set('lang',lang);q.set('study',mode)
    q.set('theme',dark()?'dark':'light')
    for(const k of ['floor','time','id','point','height','lamp','view'])q.delete(k)
    q.delete('delta')
    if(showing&&!iday())q.set('delta','1')
    if(iday()){
      q.set('floor',floor);q.set('id',site);q.set('time',time)
    }else{
      q.set('point',idx)
      if(mode==='lamp')q.set('lamp',lamp)
      else q.set('height',ht)
      if(desk.top()&&desk.canOrbit())q.set('view','top')
    }
    if(u.href!==location.href)try{history.replaceState(null,'',u.href)}catch{}
  }
  function selected(buttons,k) {
    Array.from(buttons.children).forEach((b,i)=>on(b,i===k))
  }
  function switchButton(){
    put('playText',handle?words.pause:words.play)
    label($('play'),handle?words.pause:words.play)
    $('play').querySelector('path').setAttribute('d',handle?'M6 5h4v14H6ZM14 5h4v14h-4Z':'M7 4v16l12-8Z')
    $('play').setAttribute('aria-pressed', String(!!handle))
  }
  function stop(){clearTimeout(handle);handle=0;switchButton()}
  function setLevel(i,animate=true) {
    if (iday())time=i
    else if(mode==='lamp')lamp=i
    else ht=i+1
    render(animate)
  }
  function tick(){
    if(document.hidden||!handle){stop();return}
    const n=$('levels').children.length
    const next=(activeIndex()+1)%n
    setLevel(next)
    if(++step===n){stop();return}
    handle=setTimeout(tick,1800)
  }
  function play(){
    if(handle){stop();return}
    step=0;handle=setTimeout(tick,1600)
    switchButton()
    setLevel((activeIndex()+1)%$('levels').children.length)
    step++
  }
  function setPoint(point){
    stop()
    idx=point;render(false)
  }
  function setStudy(v){
    stop();mode=v
    setup()
  }
  function viewChanged(top,canOrbit) {
    $('reset').hidden=$('top').hidden=!canOrbit
    $('view').toggleAttribute('data-static',top)
    $('zoomIn').parentElement.hidden=top
    put('viewText',top?words.back3:words.view)
    label($('view'),top?words.nav:words.shape)
    on($('top'),top)
    if(desk)save()
  }
  function paintTheme(value) {
    document.documentElement.dataset.theme=value
    $('theme').querySelector('path').setAttribute('d',!dark()?
      'M21 13A9 9 0 0 1 11 3 9 9 0 1 0 21 13Z':
      'M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M19 5l-1.5 1.5M5 19l1.5-1.5')
    on($('theme'),dark())
    desk?.draw()
  }
  function sources(){
    const day=iday()
    put('methodTitle',words.intro)
    put('basis',day?words.istanbul:words.ntnu)
    put('limits',day?words.dayLimit:words.limit)
    put('gesture',day?words.archive:words.interaction+' '+words.scaleText)
    const src=day?[
      ['Hande Apak & Ibrahim Erol · Mendeley Data v1','https://doi.org/10.17632/n8vyf75696.1']
    ]:[
      ['Behnam Rosti · ecoDAQ · Zenodo v1','https://doi.org/10.5281/zenodo.18770001'],
      ['Journal of Building Engineering · 116693','https://doi.org/10.1016/j.jobe.2026.116693']
    ]
    $('credit').replaceChildren(...src.map(([title,href])=>make('a',{href,target:'_blank',rel:'noopener'},title+' ↗')))
  }
  function pickers(){
    const height=mode==='height', day=iday()
    const levels=height?['80','90','100','110','120']:day?slots:words.types
    const presets=day?[words.most,words.below,words.over]:words.button
    $('levels').replaceChildren(...levels.map((txt,i)=>{
      const el=make('button',{},txt)
      label(el,day?hours[i]:txt+(height?' cm':''))
      el.onclick=()=>{stop();setLevel(i)}
      return el
    }))
    $('presets').replaceChildren(...presets.map((txt,i)=>{
      const el=make('button',{},txt)
      el.onclick=()=>{
        stop()
        if(day) {
          const d=measurements.daylight(daylightPairs,floor,time)
          site=[d.peak,...[Math.min,Math.max].map(fn=>d.rows.find(r=>r.error===fn(...d.rows.map(u=>u.error))))][i].key
          render(false)
        }else{
          const stats=measurements.stat(workplaneSamples[level()])
          setPoint([22,stats.low,stats.high][i])
        }
      }
      return el
    }))
  }
  function makeBars(){
    const node=$('bars')
    rows=(iday()?words.dayBars:words.bars).map(text=>{
      const line=make('div',{class:'compare'}),column=make('div')
      line.append(make('span',{class:'barName'},text),column)
      const lanes=(iday()?['actual']:['prev','actual']).map(name=>{
        const lane=make('div',{class:'lane '+name}),mark=make('div'),bar=make('i'),value=make('b')
        mark.append(bar);lane.append(mark,value);column.append(lane)
        return {bar,value}
      })
      return {line,lanes}
    })
    node.replaceChildren(...rows.map(d=>d.line))
  }
  function bar(i,l,value,max,text) {
    const target=rows[i].lanes[l]
    target.bar.style.width=100*Math.min(1,value/max)+'%'
    target.value.textContent=text
  }
  function selection(title,location,value,diff,explanation) {
    put('readTitle',title);put('coordinate',location)
    put('lux',Math.round(value))
    put('change',diff===null?words.same:sign(Math.round(diff))+' lx')
    $('change').dataset.sign=iday()?colorSign(diff):'same'
    put('reading',explanation)
  }
  let showing=par.get('delta')==='1'
  function difference(a,b,h,height,initial,result){
    put('delta',showing?t('장면 복귀','Back to view','元の表示'):t('차이 지도','Change map','差分マップ'))
    $('model').classList.toggle('changing',showing)
    $('view').inert=showing
    $('changes').hidden=!showing
    $('delta').setAttribute('aria-expanded',showing)
    if(!showing)return
    const {values,loss,gain,darker}=measurements.changes(a,b)
    const signed=v=>sign(+v.toFixed(1))
    put('finding',t(
      '45곳 중 '+darker+'곳이 더 어두워졌습니다. 같은 위치에서 '+(h?'조명은 그대로 두고 책상 높이만':'책상 높이를 80 cm로 고정하고 조명만')+' 바꿔 비교합니다.',
      darker+' of 45 points became dimmer. Same grid, '+(h?'same diffuser, different desk heights.':'desk fixed at 80 cm, comparing fixtures.'),
      '45点中'+darker+'点で照度が下がりました。同じ位置で'+(h?'拡散型照明の下で机の高さを比較します。':'机の高さを80 cmに固定して照明を比較します。')))
    if(a===b)put('finding',t('기준과 같은 조건입니다. 다른 설정을 선택하세요.','Same as the reference. Choose another setting.','基準と同じ条件です。別の設定を選んでください。'))
    put('condition',h?t('확산형','Diffuser','拡散型')+' · 80 → '+height+' cm':
      '80 cm · '+words.types[0]+' → '+words.types[level()])
    put('help',t('평균','Mean','平均')+' '+signed(result.average-initial.average)+' lx · '+
      t('균일도','Uniformity','均斉度')+' '+initial.uniformity.toFixed(3)+' → '+result.uniformity.toFixed(3))
    put('pair','#'+(idx+1)+' · '+a[idx].toFixed(1)+' → '+b[idx].toFixed(1)+' lx ('+signed(values[idx])+') · ↓ '+darker+'/45')
    for(const [key,i,name] of [['loss',loss,t('최대 감소','Max drop','最大減少')],['gain',gain,t('최대 증가','Max rise','最大増加')]]){
      const button=$(key)
      button.disabled=i<0
      button.textContent=name+' '+(i<0?t('없음','—','なし'):signed(values[i])+' lx')
      button.onclick=()=>setPoint(i)
    }
    values.forEach((v,i)=>{
      let cell=$('cells').children[i]
      if(!cell){
        cell=make('button')
        cell.onclick=()=>setPoint(i)
        $('cells').append(cell)
      }
      cell.textContent=Math.abs(v)<1?signed(v):sign(Math.round(v))
      cell.style.background='color-mix(in srgb, var('+(v<0?'--blue':'--hot')+') '+(v?12+30*Math.min(1,Math.abs(v)/100):0)+'%, var(--sheet))'
      label(cell,'#'+(i+1)+' · '+signed(v)+' lx')
      on(cell,idx===i)
    })
  }
  $('delta').onclick=()=>{stop();showing=!showing;render(false)}
  function workplane(animate) {
    const h=mode==='height', l=level(), ref=h?1:0
    const a=workplaneSamples[ref], b=workplaneSamples[l]
    const initial=measurements.stat(a), result=measurements.stat(b)
    const [x,y]=measurements.xy(idx)
    const code=idx===22?words.center:boundary(idx)?words.corner:words.point
    const loc='X '+sign(x)+' · Y '+sign(y)+' cm'
    const height=measurements.levels[l]
    put('lampLabel',words.types[Number(l>0)]+' · '+height+' cm')
    put('measured',words.measured+' '+(220-height)+' cm')
    const refName=h?'80 cm':words.types[0]
    const read=t(refName+' 기준 '+lx(a[idx]),refName+' reference: '+lx(a[idx]),refName+' の基準値 '+lx(a[idx]))
    selection(code,loc,b[idx],ref===l?null:b[idx]-a[idx],read)
    put('reportTitle',words.report)
    const lampName=t(['일반','확산형'],['Standard','Diffuser'],['蛍光灯','拡散型'])
    const before=make('span',{},h?refName:lampName[0])
    const after=make('span',{},h?height+' cm':lampName[l])
    $('ref').replaceChildren(before,after)
    $('ref').title=words.reference
    for(const [i,v]of [initial,result].entries()){
      bar(0,i,v.average,450,lx(v.average))
      bar(1,i,v.min,450,lx(v.min))
      bar(2,i,v.uniformity,1,v.uniformity.toFixed(3))
    }
    if(ref===l)put('finding',h?
      t('가운데에서 모서리로 옮겨 보세요. 가장 밝은 곳과 어두운 곳은 '+lx(result.spread)+' 차이입니다.',
        'Compare the center with a corner. The brightest and dimmest points are '+lx(result.spread)+' apart.',
        '中央と隅を比べてください。最も明るい点と暗い点の差は'+lx(result.spread)+'です。'):
      t('확산형 조명을 눌러 보세요. 평균 밝기와 빛이 고르게 퍼지는 정도가 함께 달라집니다.',
        'Switch to the diffuser to compare the mean level and the evenness of the light.',
        '拡散型照明に切り替えて、平均照度と光の均一さを比べてください。'))
    else if(h){
      const center=sign(Math.round(b[22]-a[22])),corner=sign(Math.round(b[44]-a[44]))
      put('finding',t('80 cm일 때보다 가운데는 '+center+' lx, 오른쪽 앞 모서리는 '+corner+' lx입니다. 높일수록 밝기가 덜 고르게 퍼집니다.',
        'From 80 cm, the center changes by '+center+' lx and the front right by '+corner+' lx. A higher average can be less even.',
        '80 cmと比べて中央は'+center+' lx、右手前は'+corner+' lx。平均が上がっても、光のむらは大きくなります。'))
    }else{
      put('finding',t('평균은 23 lx 낮아졌지만 가장 어두운 곳은 조금 밝아졌습니다. 확산형 조명이 이 책상을 더 고르게 비췄습니다.',
        'Mean illuminance fell by 23 lx, but the minimum rose slightly. The diffuser spread light more evenly on this desk.',
        '平均は23 lx下がりましたが、最低照度は少し上がりました。この机では拡散型の方が均一です。'))
    }
    selected($('presets'),[22,result.low,result.high].indexOf(idx))
    put('help',words.select)
    difference(a,b,h,height,initial,result)
    desk.update(l,idx,animate)
  }
  function pointMatrix() {
    const levels=measurements.daylight(daylightPairs,floor,time)
    $('zoneNav').replaceChildren()
    $('dayGrid').replaceChildren(...[1,2,3,4].map(z=>{
      const zone=make('div',{class:'zone'}),box=make('div',{class:'points'})
      zone.dataset.zone=z
      const name=floor==='12F'?String(1202+z)+t('호실','','号室'):t(z+'구역','Zone '+z,'区画'+z)
      zone.append(make('span',{},name),box)
      const choose=make('button',{'data-zone':z},name)
      choose.onclick=()=>{
        stop()
        const set=measurements.daylight(daylightPairs,floor,time).rows.filter(r=>r.zone===z)
        site=set.reduce((a,b)=>Math.abs(a.error)<Math.abs(b.error)?b:a).key
        render(false)
      }
      $('zoneNav').append(choose)
      levels.rows.filter(x=>x.zone===z).forEach(r=>{
        const button=make('button',{'data-id':r.key,class:'point'})
        button.onclick=()=>{stop();site=r.key;render(false)}
        box.append(button)
      })
      return zone
    }))
  }
  function daylight() {
    const data=measurements.daylight(daylightPairs,floor,time)
    const row=data.rows.find(x=>x.key===site)||data.peak
    site=row.key
    selected($('zoneNav'),row.zone-1)
    for(const zone of $('dayGrid').children)zone.dataset.local=String(+zone.dataset.zone===row.zone)
    put('localPair',row.key+'  ·  '+ words.current+' '+lx(row.actual)+'   /   '+words.forecast+' '+lx(row.model))
    selected($('floor'),floor==='12F'?0:1)
    put('dayChart',words.differences)
    put('lo',words.lower);put('hi',words.upper)
    put('dayLegend',words.dayLegend)
    const map=new Map(data.rows.map(r=>[r.key,r]))
    for(const btn of $('dayGrid').querySelectorAll('button')){
      const p=map.get(btn.dataset.id)
      if(!btn.firstElementChild){
        btn.append(make('span',{},p.key.split('-')[1]),make('b'))
      }
      btn.lastChild.textContent=sign(p.error)
      btn.dataset.a=p.error<0?'lo':p.error>0?'hi':''
      btn.style.setProperty('--depth',(22+78*Math.min(1,Math.abs(p.error)/138))+'%')
      label(btn,p.key+' · '+words.current+' '+lx(p.actual)+' · '+words.forecast+' '+lx(p.model))
      on(btn,p.key===site)
    }
    const min=Math.min(...data.rows.map(r=>r.error)), max=Math.max(...data.rows.map(r=>r.error))
    for(const [i,v]of [0,min,max].entries())$('presets').children[i].hidden=i===1&&v>=0||i===2&&v<=0
    selected($('presets'),row.key===data.peak.key?0:min===row.error?1:max===row.error?2:-1)
    const place=floor==='12F'?String(1202+row.zone)+t('호실','','号室'):words.studio
    selection(place+' · '+words.current,floor+' · '+site,row.actual,row.error,words.forecast+' '+lx(row.model)+' · '+(row.error===0?t('일치','Same','一致'):row.error>0?t('실제보다 밝게 예측','Brighter than measured','実測より明るい予測'):t('실제보다 어둡게 예측','Dimmer than measured','実測より暗い予測')))
    put('reportTitle',floor==='12F'?words.rooms:words.studio)
    $('ref').textContent=hours[time]
    for(const [i,n]of [data.actual,data.model,data.mae].entries())bar(i,0,n,250,round(n)+' lx')
    const err=round(Math.abs(data.model-data.actual)),peak=data.peak
    put('finding',t('측정한 곳의 평균은 '+err+' lx 차이지만, '+peak.key+' 지점에서는 예측이 실제보다 '+Math.abs(peak.error)+' lx '+(peak.error<0?'낮았습니다.':'높았습니다.'),
      'The two means differ by '+err+' lx. At '+peak.key+', the model was '+Math.abs(peak.error)+' lx '+(peak.error<0?'too low.':'too high.'),
      '平均値の差は'+err+' lxですが、'+peak.key+'の予測は実測より'+Math.abs(peak.error)+' lx'+(peak.error<0?'低くなりました。':'高くなりました。')))
  }
  function render(animate) {
    selected($('levels'),activeIndex())
    if(iday())daylight()
    else workplane(animate)
    save()
  }
  function setup(){
    const day=iday(), m=modes.indexOf(mode)
    const title=words.titles[m]
    document.title=title+' · Building Gym'
    put('title',title);put('site',day?words.city:words.site);put('sample',day?words.pairs:words.samples)
    put('controlTitle',words.control[m]);put('help',day?words.selectDay:words.select)
    $('model').hidden=day;$('day').hidden=!day
    selected($('modes'),m)
    $('view').setAttribute('aria-label',desk.top()?words.nav:words.shape)
    put('viewText',desk.top()?words.back3:words.view)
    put('bottom',day?words.archive:words.scaleText)
    put('nextText',words.modes[(m+1)%3])
    put('prompt',t('다음 실험','Next study','次の実験'))
    $('study').dataset.mode=mode
    label($('levels'),words.control[m])
    sources();pickers();makeBars()
    if(day)pointMatrix()
    render(false)
  }
  function setLang(){
    words=deskStrings(lang); t=words.t
    document.documentElement.lang=lang;$('lang').value=lang
    for(const key of ['brand','info'])put(key,words[key])
    put('lightScale',words.heat);put('labs',words.open+' ↗')
    $('back').href='../index.html?lang='+lang
    $('labs').href='https://labs.atrn.ai/'+(lang==='en'?'':lang+'/')+'building-gym/'
    for(const [id,key] of Object.entries({theme:'theme',source:'info',close:'close',zoomIn:'zoom',zoomOut:'out',reset:'reset'}))
      label($(id),words[key])
    label($('turnLeft'),t('왼쪽으로 돌리기','Rotate left','左に回転'))
    label($('turnRight'),t('오른쪽으로 돌리기','Rotate right','右に回転'))
    $('modes').setAttribute('aria-label',t('실측 비교','Studies','実測の比較'))
    $('floor').setAttribute('aria-label',t('층','Floor','階'))
    Array.from($('modes').children).forEach((b,i)=>b.textContent=words.modes[i])
    for(const b of $('floor').children){
      const n=b.dataset.floor.slice(0,2)
      b.textContent=t(n+'층',n+'F',n+'階')
    }
    stop();setup()
  }
  if(typeof workplaneSamples==='undefined'||typeof daylightPairs==='undefined'||!measurements.correct(workplaneSamples,daylightPairs)){
    $('study').hidden=true;$('issue').hidden=false;put('issue',words.error);return
  }
  $('swatch').style.background='linear-gradient(to right,'+measurements.ramp.map(c=>'rgb('+c+')').join(',')+')'
  paintTheme(par.get('theme')==='dark'||!par.has('theme')&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')
  desk=deskView(setPoint,viewChanged)
  if(par.get('view')==='top')desk.setTop(true)
  setLang()
  for(const b of $('modes').children)b.onclick=()=>setStudy(b.dataset.mode)
  for(const b of $('floor').children)b.onclick=()=>{
    if(floor===b.dataset.floor)return
    stop();floor=b.dataset.floor;site=null;pointMatrix();render(false)
  }
  $('lang').onchange=()=>{lang=$('lang').value;setLang()}
  $('source').onclick=()=>{stop();$('modal').showModal()}
  $('close').onclick=()=>$('modal').close()
  $('theme').onclick=()=>{paintTheme(dark()?'light':'dark');save()}
  $('next').onclick=()=>{setStudy(modes[(modes.indexOf(mode)+1)%3]);$('modes').children[modes.indexOf(mode)].focus({preventScroll:true});if($('modes').getBoundingClientRect().top<0)$('modes').scrollIntoView({block:'start'})}
  $('top').onclick=()=>desk.setTop(!desk.top())
  $('turnLeft').onclick=()=>desk.turn(-18)
  $('turnRight').onclick=()=>desk.turn(18)
  $('reset').onclick=()=>desk.reset()
  $('zoomOut').onclick=()=>desk.zoom(1.16)
  $('zoomIn').onclick=()=>desk.zoom(1/1.16)
  $('play').onclick=play
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
})()
