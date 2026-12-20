(function () {
  'use strict'
  const defaults = {
    floors:20, hour:14, weather:'sun', mode:'smart', floor:1, zone:0,
    level:80, minutes:30, outage:false, unknown:false, override:false, dimmable:true
  }
  const labels = {smart:'일반', focus:'집중', meeting:'회의', clean:'청소'}
  const rated = 30
  function simulate(opts = {}) {
    const o = {...defaults, ...opts}
    for (const [key,min,max] of [['floors',1,50],['floor',1,o.floors],['zone',0,19],
      ['hour',0,23],['level',0,100],['minutes',0,1440]]) {
      if (!Number.isInteger(o[key]) || o[key]<min || o[key]>max) throw new RangeError(key)
    }
    if (!['sun','cloud'].includes(o.weather)) throw new RangeError('weather')
    if (!['schedule',...Object.keys(labels)].includes(o.mode)) throw new RangeError('mode')
    for (const key of ['outage','unknown','override','dimmable']) {
      if (typeof o[key] !== 'boolean') throw new TypeError(key)
    }
    const burn=Array(20).fill(0)
    const hours=Array.from({length:24},()=>[0,0])
    const lights = Array(960), zones = []
    let baseline=0, energy=0, current=0, offline=0, unknown=0
    const remaining = new Int32Array(20)
    const held = new Int32Array(20)
    const binary = value => o.dimmable || !value ? value : 100
    for (let f=1; f<=o.floors; f++) {
      remaining.fill(0)
      held.fill(0)
      for (let h=0; h<24; h++) {
        const scheduled = h>=7 && h<22 ? 100 : 0
        const sun = Math.max(0,Math.sin(Math.PI*(h-6)/12)) * (o.weather==='sun'?1:0.35)
        const now = h===o.hour
        for (let id=0; id<20; id++) {
          const row=Math.floor(id/5), col=id%5
          const daylight=Math.round(sun*[75,28,10,4][row])
          const hash=(f*37+id*17+h*13)%97
          const people=h>=8 && h<19 && hash<(h===12?38:72) ? 1+hash%12 : 0
          const missing=o.unknown && id===0
          const lost=o.outage && h>=o.hour && id===0 ? 8 : 0
          const timed=o.override && h>=o.hour && f===o.floor && id===o.zone
            ? Math.min(60,Math.max(0,o.minutes-60*(h-o.hour))) : 0
          let target=scheduled, reason='시간 예약'
          if (o.mode!=='schedule') {
            if (missing) {
              target=Math.max(remaining[id],60)
              reason='재실 미상 · 소등 보류'
            } else if (o.mode==='clean') {
              reason='청소 · 예약 시간'
            } else if (!people) {
              target=0
              reason='빈 구역'
            } else {
              target=Math.max(10,({smart:80,focus:100,meeting:60})[o.mode]-daylight)
              reason=labels[o.mode]+(daylight?' · 일광 보정':' · 재실')
            }
          }
          const normal=binary(target)
          const level=timed ? binary(o.level) : normal
          const connected=47-lost
          // One independently powered fixture per zone. Disconnected fixtures
          // retain the last pre-fault command, including across an override.
          const fixed=100+lost*held[id]
          const sum=fixed+connected*level
          baseline+=100+47*scheduled
          const integral=60*fixed+connected*(timed*level+(60-timed)*normal)
          energy+=integral
          hours[h][0]+=100+47*scheduled
          hours[h][1]+=integral
          if(f===o.floor) burn[id]+=((level?timed:0)+(normal?60-timed:0))/60
          if (now) {
            current+=sum
            offline+=lost
            if (missing) unknown+=48
            if (f===o.floor) {
              if (timed) reason='한시 설정'
              if (lost) reason+=' · 통신 장애 유지'
              zones.push({id,people:missing?null:people,daylight,level,reason,watts:sum*rated/100})
              for (let j=0;j<48;j++) {
                const index=(row*6+Math.floor(j/8))*40+col*8+j%8
                const excluded=j===47, disconnected=j<lost
                lights[index]={level:excluded?100:disconnected?held[id]:level,
                  offline:disconnected,excluded}
              }
            }
          }
          remaining[id]=timed===60 ? level : normal
          if (!lost) held[id]=remaining[id]
        }
      }
    }
    return {...(opts.hourly?{burn,hours:hours.map(([a,b])=>[a*rated/100000,b*rated/6000000])}:{}),baselineKwh:baseline*rated/100000,kwh:energy*rated/6000000,
      kw:current*rated/100000,offline,unknown,zones,lights}
  }
  const api={simulate}
  if (typeof window!=='undefined') window.Lighting=api
  if (typeof module!=='undefined' && module.exports) module.exports=api
})()
