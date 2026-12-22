'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const pairedLoad = require('./paired-load.js')
const read = name => fs.readFileSync(__dirname + '/' + name, 'utf8')
const { heatStep, electric } = vm.runInNewContext(
  read('../operations/geometry.js') + '\n' + read('../operations/model.js') + '\n;({heatStep,electric})')
const browser = { window: {}, module: { exports: {} } }
vm.runInNewContext(read('paired-load.js'), browser)
assert.equal(browser.module.exports, browser.window.pairedLoad)

function scenario(temp, start = 0) {
  const hours = Array.from({ length: 24 }, (_, i) => {
    const h = (start + i) % 24
    const on = h >= 8 && h < 18
    return { h, temp, solar: on ? 0.1 : 0, people: on ? 3 : 0, on,
      base: on ? 600 : 0, active: on ? 240 : 0 }
  })
  return { area: 65, hours }
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b)
function verify(input) {
  const result = pairedLoad(input)
  assert.deepEqual(result.hours.map(x => x.h), input.hours.map(x => x.h))
  for (const key of ['base', 'active']) {
    let indoor = 22
    const sum = { lights: 0, heat: 0, cool: 0, total: 0 }
    input.hours.forEach((r, i) => {
      const expected = { ...sum }
      for (let m = 0; m < 60; m++) {
        const step = heatStep(input, indoor, r.temp, r.on ? 3 : 0.5, r.people, r[key], r.solar, r.on)
        indoor = step.next
        const power = electric(r[key], step.hvac, 3, 3.5)
        for (const k in sum) expected[k] += power[k] / 60000
      }
      for (const k in sum) {
        near(expected[k] - sum[k], result.hours[i][key][k])
        sum[k] = expected[k]
      }
      if (!r.on) near(result.hours[i][key].total, r[key] / 1000)
    })
    for (const k in sum) near(sum[k], result[key][k])
    near(sum.lights + sum.heat + sum.cool, result[key].total)
  }
  return result
}
const same = scenario(23)
for (const r of same.hours) r.active = r.base
const identical = verify(same)
assert.deepEqual(identical.base, identical.active)
for (const r of identical.hours) assert.deepEqual(r.base, r.active)
const hot = verify(scenario(32)), cold = verify(scenario(5))
near(hot.base.lights - hot.active.lights, 3.6)
assert.ok(hot.active.cool < hot.base.cool)
assert.ok(cold.active.heat > cold.base.heat)
const night = scenario(22, 23)
for (const r of night.hours) Object.assign(r, { solar: 0, people: 0, base: 0, active: 0 })
night.hours[0].base = 1000
const carry = verify(night)
assert.equal(carry.hours[0].base.total, 1)
assert.equal(carry.hours[1].h, 0)
assert.ok(carry.hours[9].base.cool > carry.hours[9].active.cool)
const mixed = scenario(20, 13)
mixed.hours.forEach((r, i) => { r.temp = i % 2 ? 35 : -5; r.solar = i % 2 ? 0 : 0.7 })
verify(mixed)
assert.deepEqual(JSON.parse(JSON.stringify(browser.window.pairedLoad(mixed))), pairedLoad(mixed))
const invalid = mutate => {
  const x = scenario(20)
  mutate(x)
  assert.throws(() => pairedLoad(x), RangeError)
}
for (const area of [0, -1, null, NaN, Infinity, '50']) invalid(x => { x.area = area })
invalid(x => x.hours.pop())
invalid(x => x.hours.push(x.hours[0]))
invalid(x => { delete x.hours[5] })
invalid(x => { [x.hours[5], x.hours[6]] = [x.hours[6], x.hours[5]] })
for (const key of Object.keys(same.hours[0])) invalid(x => { delete x.hours[4][key] })
for (const [k, v] of Object.entries({ h: 24, people: 1.5, temp: null, solar: 0.71, on: 1, base: -1, active: NaN })) {
  invalid(x => { x.hours[0][k] = v })
}
invalid(x => { x.hours[23].h = 22 })
invalid(x => { x.hours[3].solar = -0.1 })
const start = performance.now()
for (let i = 0; i < 115; i++) pairedLoad({ area: 12 + i, hours: mixed.hours })
console.log('115 simulated rooms (ms)', (performance.now() - start).toFixed(2))
console.log({ hot: hot.base.total - hot.active.total, cold: cold.base.total - cold.active.total,
  coolingSaved: hot.base.cool - hot.active.cool, heatingAdded: cold.active.heat - cold.base.heat })
