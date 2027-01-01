'use strict'

// Sequence 0 is the reference luminaire. Sequences 1–5 are recorded with the diffuser.
const measurements = (() => {
  const levels = [80, 80, 90, 100, 110, 120]
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length
  const xy = i => [(i % 9 - 4) * 20, (2 - Math.floor(i / 9)) * 20]
  const stat = field => {
    const min = Math.min(...field), max = Math.max(...field), average = mean(field)
    return {
      min, max, average, uniformity: min / average, spread: max - min,
      low: field.indexOf(min), high: field.indexOf(max)
    }
  }
  function correct(source, pairs) {
    const finite = v => Number.isFinite(v) && v >= 0
    if (source.length !== 6 || source.some(v => v.length !== 45 || !v.every(finite))) return false
    if (pairs.length !== 79 || new Set(pairs.map(r => r[0] + ':' + r[1])).size !== 79) return false
    return pairs.every(([f, n, ...intervals]) => ['12F', '14F'].includes(f) &&
      /^Z[1-4]-\d+$/.test(n) && intervals.length === 3 &&
      intervals.every(v => v.length === 2 && v.every(finite)))
  }
  // Only the surface between the 9 x 5 samples is colored. No extrapolation.
  function value(field, x, y) {
    const s = x / 20 + 4, t = 2 - y / 20
    if (!(s >= 0 && s <= 8 && t >= 0 && t <= 4)) return null
    const i = Math.min(7, Math.floor(s)), j = Math.min(3, Math.floor(t))
    const u = s - i, v = t - j, a = j * 9 + i
    return (field[a] * (1-u) + field[a+1] * u) * (1-v) +
      (field[a+9] * (1-u) + field[a+10] * u) * v
  }
  function daylight(pairs, floor, time) {
    const rows = pairs.filter(r => r[0] === floor).map(row => {
      const [actual, model] = row[time + 2]
      return { key:row[1], actual, model, error:model - actual, zone:+row[1][1] }
    })
    const peak = rows.reduce((p, r) => Math.abs(p.error) < Math.abs(r.error) ? r : p)
    return { rows, peak, actual:mean(rows.map(x => x.actual)), model:mean(rows.map(x => x.model)),
      mae:mean(rows.map(x => Math.abs(x.error))) }
  }
  // Fixed domain across every workplane comparison.
  const ramp = [[51,55,133],[28,100,168],[18,158,170],[97,200,158],[214,230,123],[255,209,85],[238,118,35]]
  function color(v) {
    const f = Math.min(1, Math.max(0,(v-150)/450)) * (ramp.length-1)
    const i = Math.min(ramp.length-2,Math.floor(f))
    return ramp[i].map((x,j) => Math.round(x + (ramp[i+1][j]-x)*(f-i)))
  }
  function changes(a,b){
    const values=b.map((v,i)=>v-a[i])
    const min=Math.min(...values),max=Math.max(...values)
    return {values,loss:min<0?values.indexOf(min):-1,gain:max>0?values.indexOf(max):-1,
      darker:values.filter(v=>v<0).length}
  }
  return {changes,levels, stat, correct, value, xy, color, ramp, daylight}
})()
